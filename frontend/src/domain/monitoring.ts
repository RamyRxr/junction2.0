import { levelOf, levelsOf, thresholdFor, worstLevel } from "./quality";
import {
  PARAMETERS,
  type Alert,
  type Basin,
  type BasinStatus,
  type Level,
  type Parameter,
  type Sample,
  type Thresholds,
  type User,
  type Values,
} from "./types";

/** A probe deviation must hold for this many samples, which filters blips. A typed one counts at once. */
const MIN_EPISODE_SAMPLES = 2;

export interface BasinSnapshot {
  basin: Basin;
  status: BasinStatus;
  /** Last known values; for an offline basin, the ones before the cut. */
  values: Values;
  levels: Record<Parameter, Level>;
  readAt: number;
}

export function snapshotOf(
  basin: Basin,
  sample: Sample,
  thresholds: Thresholds,
  isOffline: boolean
): BasinSnapshot {
  const levels = levelsOf(sample.values, basin.type, thresholds);
  return {
    basin,
    status: isOffline ? "offline" : worstLevel(Object.values(levels)),
    values: sample.values,
    levels,
    readAt: sample.at,
  };
}

function episodesFor(
  basin: Basin,
  parameter: Parameter,
  samples: readonly Sample[],
  thresholds: Thresholds
): Alert[] {
  const threshold = thresholdFor(parameter, basin.type, thresholds);
  const episodes: Alert[] = [];
  let start = -1;

  const close = (end: number, closedAt: number | null) => {
    const episode = samples.slice(start, end);
    const isOlderThanWindow = start === 0;
    start = -1;
    const isTyped = episode.some((sample) => sample.manual?.includes(parameter));
    if (episode.length < MIN_EPISODE_SAMPLES && !isTyped) return;
    const run = episode.map((sample) => sample.values[parameter]);
    const openedAt = episode[0].at;
    const levels = run.map((value) => levelOf(value, threshold));
    const level = worstLevel(levels);
    if (level === "normal") return;
    const isLow = threshold.optimalMin !== null && run[run.length - 1] < threshold.optimalMin;
    episodes.push({
      // The window slides, so its first sample cannot identify an alert that began earlier.
      id: `${basin.id}:${parameter}:${isOlderThanWindow ? "earlier" : openedAt}`,
      basinId: basin.id,
      parameter,
      level,
      peak: isLow ? Math.min(...run) : Math.max(...run),
      openedAt,
      closedAt,
    });
  };

  samples.forEach((sample, i) => {
    const isNormal = levelOf(sample.values[parameter], threshold) === "normal";
    if (!isNormal && start === -1) start = i;
    if (isNormal && start !== -1) close(i, sample.at);
  });
  if (start !== -1) close(samples.length, null);
  return episodes;
}

/** Alerts are derived from readings: they close themselves once values recover. */
export function detectAlerts(
  basin: Basin,
  samples: readonly Sample[],
  thresholds: Thresholds
): Alert[] {
  return PARAMETERS.flatMap((parameter) =>
    episodesFor(basin, parameter, samples, thresholds)
  );
}

const LEVEL_ORDER = { critical: 0, warning: 1 } as const;

/** Open first, then critical, then most recent. */
export function sortAlerts(alerts: readonly Alert[]): Alert[] {
  return alerts.toSorted(
    (a, b) =>
      Number(a.closedAt !== null) - Number(b.closedAt !== null) ||
      LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] ||
      b.openedAt - a.openedAt
  );
}

const STATUS_ORDER: Record<BasinStatus, number> = {
  critical: 0,
  offline: 1,
  warning: 2,
  normal: 3,
};

export function sortByUrgency(snapshots: readonly BasinSnapshot[]): BasinSnapshot[] {
  return snapshots.toSorted(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      a.basin.id.localeCompare(b.basin.id)
  );
}

export function countByStatus(
  snapshots: readonly BasinSnapshot[]
): Record<BasinStatus, number> {
  const count = (status: BasinStatus) =>
    snapshots.filter((snapshot) => snapshot.status === status).length;
  return {
    critical: count("critical"),
    warning: count("warning"),
    offline: count("offline"),
    normal: count("normal"),
  };
}

export interface BasinReport {
  basin: Basin;
  averages: Values;
  /** Share of samples, in percent, with every parameter in its optimal band. */
  compliance: number;
  alerts: number;
  criticalAlerts: number;
}

export function reportFor(
  basin: Basin,
  samples: readonly Sample[],
  thresholds: Thresholds
): BasinReport | null {
  if (samples.length === 0) return null;
  const alerts = detectAlerts(basin, samples, thresholds);
  const averages = Object.fromEntries(
    PARAMETERS.map((parameter) => [
      parameter,
      samples.reduce((sum, sample) => sum + sample.values[parameter], 0) / samples.length,
    ])
  ) as Values;
  const compliant = samples.filter(
    (sample) =>
      worstLevel(Object.values(levelsOf(sample.values, basin.type, thresholds))) === "normal"
  ).length;
  return {
    basin,
    averages,
    compliance: (compliant / samples.length) * 100,
    alerts: alerts.length,
    criticalAlerts: alerts.filter((alert) => alert.level === "critical").length,
  };
}

export const canSeeBase = (user: User, baseId: string) =>
  user.baseIds === null || user.baseIds.includes(baseId);

export const canRecordReadings = (user: User) => user.role !== "VIEWER";
export const canManageBasins = (user: User) =>
  user.role === "ADMIN" || user.role === "FARMER";
export const canManageCentres = (user: User) => user.role === "ADMIN";
export const canEditThresholds = (user: User) =>
  user.role === "ADMIN" || user.role === "TECHNICIAN";
