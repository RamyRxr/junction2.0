import { expect, test } from "vitest";
import { DAY, HOUR } from "./simulation";
import { timeTicks, valueTicks } from "./ticks";

test("value ticks are round, even and enclose the data", () => {
  expect(valueTicks(3.3, 6)).toEqual([3, 4, 5, 6]);
  expect(valueTicks(0.05, 0.2)).toEqual([0.05, 0.1, 0.15, 0.2]);
});

test("value ticks survive a flat series", () => {
  const ticks = valueTicks(7, 7);
  expect(ticks.length).toBeGreaterThan(1);
  expect(ticks[0]).toBeLessThanOrEqual(7);
});

test("time ticks fall on round local hours inside the range", () => {
  const from = new Date(2025, 6, 10, 9, 17).getTime();
  const ticks = timeTicks(from, from + DAY);
  expect(ticks).toHaveLength(6);
  expect(ticks.every((at) => new Date(at).getHours() % 4 === 0 && at % HOUR === ticks[0] % HOUR)).toBe(true);
});

test("a month of data gets a readable number of day ticks", () => {
  const from = new Date(2025, 6, 10, 9, 17).getTime();
  expect(timeTicks(from, from + 30 * DAY).length).toBeLessThanOrEqual(7);
});
