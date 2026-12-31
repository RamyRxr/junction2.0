import { DAY, HOUR } from "./simulation";

const NICE_FACTORS = [1, 2, 2.5, 5, 10];

/** Evenly spaced round values that enclose [low, high]. */
export function valueTicks(low: number, high: number, target = 5): number[] {
  const rough = (high - low || 1) / (target - 1);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = power * (NICE_FACTORS.find((factor) => factor * power >= rough * 0.999) ?? 10);
  const first = Math.floor(low / step + 1e-9);
  const last = Math.max(first + 1, Math.ceil(high / step - 1e-9));
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

/** Round local times inside [from, to]: every 4 h over a day, whole days beyond. */
export function timeTicks(from: number, to: number): number[] {
  const span = to - from;
  const step = span <= DAY * 1.1 ? 4 * HOUR : Math.ceil(span / DAY / 7) * DAY;
  const midnight = new Date(from).setHours(0, 0, 0, 0);
  const count = Math.ceil((to - midnight) / step) + 1;
  return Array.from({ length: count }, (_, i) => midnight + i * step).filter((at) => at >= from && at <= to);
}
