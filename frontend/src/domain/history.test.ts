import { expect, test } from "vitest";
import { historyOf, latestOf } from "./history";
import { detectAlerts } from "./monitoring";
import { DEFAULT_THRESHOLDS } from "./quality";
import { BASINS, INCIDENTS } from "./seed";
import { DAY, HOUR, startOfUtcDay } from "./simulation";
import type { Basin, ManualReading, Values } from "./types";

const ANCHOR = startOfUtcDay(Date.UTC(2025, 6, 18));
const NOW = ANCHOR + 10 * HOUR + 60_000;
const find = (id: string) => BASINS.find((b) => b.id === id) as Basin;
const typed = (basinId: string, at: number, values: Partial<Values>): ManualReading => ({
  id: `${at}`, basinId, at, values, notes: "", author: "",
});
const context = (manual: ManualReading[] = [], offlineHour?: number) => ({
  anchor: ANCHOR, incidents: INCIDENTS, manual, offlineHour,
});
const alertsAt = (id: string, now: number, ctx = context(), thresholds = DEFAULT_THRESHOLDS) =>
  detectAlerts(find(id), historyOf(find(id), now - 7 * DAY, now, ctx), thresholds);

test("one critical manual reading raises an alert at once", () => {
  const ctx = context([typed("falcon-f2", NOW, { oxygen: 2 })]);
  expect(alertsAt("falcon-f2", NOW, ctx)).toMatchObject([
    { parameter: "oxygen", level: "critical", peak: 2, openedAt: NOW, closedAt: null },
  ]);
});

test("one critical manual reading also counts when the probe is silent", () => {
  const ctx = context([typed("arzew-a1", NOW, { oxygen: 2 })], -6);
  expect(alertsAt("arzew-a1", NOW, ctx)).toMatchObject([{ parameter: "oxygen", closedAt: null }]);
});

test("an open alert keeps its id and start across midnight", () => {
  const open = (now: number) => alertsAt("guemar-g2", now).filter((a) => a.closedAt === null);
  expect(open(ANCHOR + DAY - 60_000)).toHaveLength(2);
  expect(open(ANCHOR + DAY + 60_000).map((a) => [a.id, a.openedAt]))
    .toEqual(open(ANCHOR + DAY - 60_000).map((a) => [a.id, a.openedAt]));
});

test("an alert older than the window keeps a stable id", () => {
  const { temperature } = DEFAULT_THRESHOLDS;
  const strict = { ...DEFAULT_THRESHOLDS, temperature: { ...temperature, optimalMax: 21 } };
  const id = (now: number) => alertsAt("reghaia-r1", now, context(), strict)[0].id;
  expect(id(NOW + 31 * 60_000)).toBe(id(NOW));
});

test("a partial reading on a silent probe does not invent the other values", () => {
  const before = latestOf(find("arzew-a1"), NOW, context([], -6));
  const after = latestOf(find("arzew-a1"), NOW, context([typed("arzew-a1", NOW, { temperature: 23 })], -6));
  expect(after).toMatchObject({ at: NOW, manual: ["temperature"] });
  expect(after.values).toEqual({ ...before.values, temperature: 23 });
});

test("a period after the probe went silent is empty, but the last value stays known", () => {
  const late = ANCHOR + 23 * HOUR;
  expect(historyOf(find("arzew-a1"), late - DAY, late, context([], -6))).toEqual([]);
  expect(latestOf(find("arzew-a1"), late, context([], -6)).at).toBe(ANCHOR - 6 * HOUR);
});
