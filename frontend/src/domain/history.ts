import { HOUR, createSampler, sampleRange, type SimulationContext } from "./simulation";
import { PARAMETERS, type Basin, type Sample } from "./types";

interface HistoryContext extends SimulationContext {
  /** When the probe went silent, in hours relative to the anchor. */
  offlineHour?: number;
}

const overlaps = (sample: Sample, manual: readonly Sample[]) => manual.some(({ at }) => at === sample.at);

/**
 * Every known sample of a basin, from `from` to `now`. It can be empty: a silent probe
 * has nothing to show. Manual readings are samples of their own, marked as such.
 */
export function historyOf(
  basin: Basin,
  from: number,
  now: number,
  context: HistoryContext,
  step?: number
): Sample[] {
  const sampler = createSampler(basin, context);
  const cut = cutOf(now, context);
  const readings = context.manual
    .filter((reading) => reading.basinId === basin.id && reading.at <= now)
    .toSorted((a, b) => a.at - b.at);

  const live = readings
    .filter(({ at }) => at <= cut)
    .map(({ at, values }): Sample => ({ at, values: sampler(at), manual: keysOf(values) }));
  // Once the probe is silent, what was not typed keeps its last known value.
  const typed = readings
    .filter(({ at }) => at > cut)
    .reduce<Sample[]>((samples, { at, values }) => {
      const known = samples.at(-1)?.values ?? sampler(cut);
      return [...samples, { at, values: { ...known, ...values }, manual: keysOf(values) }];
    }, []);

  const grid = from <= cut ? sampleRange(sampler, from, cut, step) : [];
  return [...grid.filter((sample) => !overlaps(sample, live)), ...live, ...typed]
    .filter(({ at }) => at >= from)
    .toSorted((a, b) => a.at - b.at);
}

/** The last known sample, however old it is. */
export function latestOf(basin: Basin, now: number, context: HistoryContext): Sample {
  const cut = cutOf(now, context);
  return historyOf(basin, cut, now, context).at(-1) as Sample;
}

const cutOf = (now: number, { anchor, offlineHour }: HistoryContext) =>
  offlineHour === undefined ? now : Math.min(now, anchor + offlineHour * HOUR);

const keysOf = (values: object) => PARAMETERS.filter((parameter) => parameter in values);
