import { describe, expect, test } from "vitest";
import { toCsv } from "./csv";
import { detectAlerts, reportFor, snapshotOf, sortAlerts } from "./monitoring";
import { DEFAULT_THRESHOLDS, isValidThreshold, levelOf, levelsOf, thresholdFor } from "./quality";
import { BASES, BASINS, CENTRES, DEMO_ACCOUNTS, INCIDENTS, OFFLINE_SINCE } from "./seed";
import { DAY, HOUR, createSampler, sampleRange, startOfUtcDay } from "./simulation";
import type { Basin, ManualReading, Sample, Values } from "./types";

const ANCHOR = startOfUtcDay(Date.UTC(2025, 6, 18));
const NOW = ANCHOR + 10 * HOUR;
const quiet = { anchor: ANCHOR, incidents: [], manual: [] };
const live = { anchor: ANCHOR, incidents: INCIDENTS, manual: [] };
const find = (id: string) => BASINS.find((b) => b.id === id) as Basin;

const HEALTHY: Values = {
  temperature: 24, ph: 7.4, oxygen: 7.5, salinity: 1, turbidity: 10,
  ammonia: 0.05, nitrite: 0.1, nitrate: 12, waterLevel: 1.9,
};
const series = (oxygen: number[]): Sample[] =>
  oxygen.map((value, i) => ({ at: i * HOUR, values: { ...HEALTHY, oxygen: value } }));

describe("levelOf", () => {
  const { oxygen, temperature } = DEFAULT_THRESHOLDS;
  test("treats the bounds themselves as acceptable", () => {
    expect(levelOf(20, temperature)).toBe("normal");
    expect(levelOf(18, temperature)).toBe("warning");
    expect(levelOf(17.9, temperature)).toBe("critical");
    expect(levelOf(30.1, temperature)).toBe("critical");
  });
  test("ignores unbounded sides", () => {
    expect(levelOf(20, oxygen)).toBe("normal");
    expect(levelOf(5.5, oxygen)).toBe("warning");
    expect(levelOf(4, oxygen)).toBe("critical");
  });
  test("judges salinity by water type", () => {
    const at = (type: Basin["type"]) => levelOf(36, thresholdFor("salinity", type, DEFAULT_THRESHOLDS));
    expect(at("saltwater")).toBe("normal");
    expect(at("freshwater")).toBe("critical");
  });
});

test("isValidThreshold rejects crossed or empty bounds", () => {
  const base = DEFAULT_THRESHOLDS.temperature;
  expect(isValidThreshold(base)).toBe(true);
  expect(isValidThreshold({ ...base, limitMin: 25 })).toBe(false);
  expect(isValidThreshold({ ...base, optimalMax: 20 })).toBe(false);
  expect(isValidThreshold({ ...base, limitMax: NaN })).toBe(false);
});

describe("simulation", () => {
  test("is deterministic", () => {
    const a = createSampler(BASINS[0], live)(NOW);
    expect(createSampler(BASINS[0], live)(NOW)).toEqual(a);
  });
  test("keeps every basin healthy for a month without incidents", () => {
    for (const basin of BASINS) {
      const samples = sampleRange(createSampler(basin, quiet), NOW - 30 * DAY, NOW);
      expect({ id: basin.id, alerts: detectAlerts(basin, samples, DEFAULT_THRESHOLDS) })
        .toEqual({ id: basin.id, alerts: [] });
    }
  });
  test("ongoing incidents are visible at any hour of the day", () => {
    for (let hour = 0; hour < 24; hour++) {
      const at = ANCHOR + hour * HOUR;
      const status = (id: string) =>
        snapshotOf(find(id), { at, values: createSampler(find(id), live)(at) }, DEFAULT_THRESHOLDS, false).status;
      expect(status("guemar-g2")).toBe("critical");
      expect(status("falcon-f3")).toBe("warning");
      expect(status("falcon-f2")).toBe("normal");
    }
  });
  test("samples end exactly at the requested time", () => {
    const samples = sampleRange(createSampler(BASINS[0], quiet), NOW - DAY, NOW + 1234);
    expect(samples.at(-1)?.at).toBe(NOW + 1234);
    expect(new Set(samples.map((s) => s.at)).size).toBe(samples.length);
  });
  test("a manual reading becomes the current value, then fades", () => {
    const basin = find("guemar-g2");
    const reading: ManualReading = {
      id: "m1", basinId: basin.id, at: NOW, values: { oxygen: 7.2 }, notes: "", author: "",
    };
    const sampler = createSampler(basin, { ...live, manual: [reading] });
    expect(sampler(NOW).oxygen).toBeCloseTo(7.2);
    expect(sampler(NOW - HOUR)).toEqual(createSampler(basin, live)(NOW - HOUR));
    expect(sampler(NOW + 5 * DAY).oxygen).toBeLessThan(5);
  });
});

describe("detectAlerts", () => {
  const detect = (values: number[]) => detectAlerts(BASINS[0], series(values), DEFAULT_THRESHOLDS);
  test("ignores a single-sample blip", () => {
    expect(detect([7, 5.5, 7, 7])).toEqual([]);
  });
  test("groups an episode, keeps its worst level and closes it", () => {
    const [alert, ...rest] = detect([7, 5.5, 4.2, 5.5, 7]);
    expect(rest).toEqual([]);
    expect(alert).toMatchObject({
      parameter: "oxygen", level: "critical", peak: 4.2, openedAt: HOUR, closedAt: 4 * HOUR,
    });
  });
  test("leaves an ongoing episode open", () => {
    expect(detect([7, 5.5, 5.4])[0].closedAt).toBeNull();
  });
  test("sorts open and critical first", () => {
    const [base] = detect([7, 5.5, 5.4]);
    const closed = { ...base, id: "closed", level: "critical" as const, closedAt: 9 };
    const critical = { ...base, id: "critical", level: "critical" as const };
    expect(sortAlerts([closed, base, critical]).map((a) => a.id)).toEqual(["critical", base.id, "closed"]);
  });
});

test("reportFor computes compliance and averages", () => {
  const report = reportFor(BASINS[0], series([7, 5.5, 5.5, 7]), DEFAULT_THRESHOLDS);
  expect(report).toMatchObject({ compliance: 50, alerts: 1, criticalAlerts: 0 });
  expect(report?.averages.oxygen).toBeCloseTo(6.25);
  expect(reportFor(BASINS[0], [], DEFAULT_THRESHOLDS)).toBeNull();
});

test("levelsOf covers a healthy basin", () => {
  expect(new Set(Object.values(levelsOf(HEALTHY, "freshwater", DEFAULT_THRESHOLDS)))).toEqual(new Set(["normal"]));
});

test("toCsv quotes separators and neutralises formulas", () => {
  expect(toCsv(["a", "b"], [["x,\"y\"", -3], ["=SUM(A1)", "ok"]])).toBe(
    'a,b\r\n"x,""y""",-3\r\n\'=SUM(A1),ok'
  );
});

test("seed references are consistent", () => {
  const baseIds = new Set(BASES.map((b) => b.id));
  const basinIds = new Set(BASINS.map((b) => b.id));
  expect(BASES.every((b) => CENTRES.some((c) => c.id === b.centreId))).toBe(true);
  expect(BASINS.every((b) => baseIds.has(b.baseId))).toBe(true);
  expect(INCIDENTS.every((i) => basinIds.has(i.basinId))).toBe(true);
  expect(Object.keys(OFFLINE_SINCE).every((id) => basinIds.has(id))).toBe(true);
  expect(DEMO_ACCOUNTS.every((u) => u.baseIds?.every((id) => baseIds.has(id)) ?? true)).toBe(true);
});
