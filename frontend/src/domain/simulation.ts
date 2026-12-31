import {
  PARAMETERS,
  type Basin,
  type Incident,
  type ManualReading,
  type Parameter,
  type Sample,
  type Values,
  type WaterType,
} from "./types";

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
/** Spacing of historical samples. */
export const SAMPLE_STEP = HOUR / 2;
/** How fast a manual correction fades back into the simulated signal. */
const CORRECTION_DECAY = 12 * HOUR;
const INCIDENT_RAMP = 1.5 * HOUR;

interface Signal {
  base: number;
  /** Day/night swing, peaking mid-afternoon. */
  swing: number;
  noise: number;
}

const FRESH: Record<Parameter, Signal> = {
  temperature: { base: 24.6, swing: 1.1, noise: 0.5 },
  ph: { base: 7.4, swing: 0.12, noise: 0.08 },
  oxygen: { base: 7.6, swing: 0.6, noise: 0.25 },
  salinity: { base: 1.1, swing: 0, noise: 0.15 },
  turbidity: { base: 11, swing: 1, noise: 3 },
  ammonia: { base: 0.07, swing: 0.01, noise: 0.015 },
  nitrite: { base: 0.11, swing: 0, noise: 0.03 },
  nitrate: { base: 13, swing: 0, noise: 2 },
  waterLevel: { base: 1.9, swing: 0.02, noise: 0.04 },
};

const SIGNALS: Record<WaterType, Record<Parameter, Signal>> = {
  freshwater: FRESH,
  brackish: {
    ...FRESH,
    ph: { base: 7.7, swing: 0.1, noise: 0.07 },
    salinity: { base: 15, swing: 0, noise: 0.8 },
    waterLevel: { base: 1.75, swing: 0.02, noise: 0.03 },
  },
  saltwater: {
    ...FRESH,
    temperature: { base: 22.4, swing: 0.6, noise: 0.35 },
    ph: { base: 8.02, swing: 0.05, noise: 0.05 },
    oxygen: { base: 7.3, swing: 0.4, noise: 0.2 },
    salinity: { base: 36.4, swing: 0, noise: 0.5 },
    turbidity: { base: 8, swing: 1, noise: 2 },
    waterLevel: { base: 2.7, swing: 0.05, noise: 0.05 },
  },
};

/** FNV-1a, mapped to [0, 1). */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  }
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 12)) >>> 0) / 2 ** 32;
}

/** Smooth noise in [-1, 1]: the same key and time always give the same value. */
function smoothNoise(key: string, at: number, period: number): number {
  const position = at / period;
  const cell = Math.floor(position);
  const fraction = position - cell;
  const eased = fraction * fraction * (3 - 2 * fraction);
  const from = hash(`${key}:${cell}`);
  const to = hash(`${key}:${cell + 1}`);
  return (from + (to - from) * eased) * 2 - 1;
}

function incidentDelta(
  incidents: readonly Incident[],
  parameter: Parameter,
  at: number,
  anchor: number
): number {
  return incidents
    .filter((incident) => incident.parameter === parameter)
    .reduce((total, { delta, fromHour, toHour }) => {
      const start = anchor + fromHour * HOUR;
      const end = toHour === null ? Infinity : anchor + toHour * HOUR;
      if (at <= start || at >= end) return total;
      const ramp = Math.min(1, (at - start) / INCIDENT_RAMP, (end - at) / INCIDENT_RAMP);
      return total + delta * ramp;
    }, 0);
}

export interface SimulationContext {
  /** Reference time for incidents: start of the current day. */
  anchor: number;
  incidents: readonly Incident[];
  manual: readonly ManualReading[];
}

function rawValue(
  basin: Basin,
  parameter: Parameter,
  at: number,
  incidents: readonly Incident[],
  anchor: number
): number {
  const signal = SIGNALS[basin.type][parameter];
  const key = `${basin.id}:${parameter}`;
  const character = (hash(key) - 0.5) * signal.noise * 1.5;
  const hourOfDay = (at % DAY) / HOUR;
  const swing = signal.swing * Math.cos(((hourOfDay - 14) / 24) * 2 * Math.PI);
  const noise =
    signal.noise * (0.7 * smoothNoise(key, at, 5 * HOUR) + 0.3 * smoothNoise(`${key}~`, at, HOUR / 2));
  return signal.base + character + swing + noise + incidentDelta(incidents, parameter, at, anchor);
}

/** Returns a sampler bound to one basin, so filtering happens once. */
export function createSampler(
  basin: Basin,
  { anchor, incidents, manual }: SimulationContext
): (at: number) => Values {
  const ownIncidents = incidents.filter((incident) => incident.basinId === basin.id);
  const ownManual = manual
    .filter((reading) => reading.basinId === basin.id)
    .toSorted((a, b) => b.at - a.at);

  return (at) =>
    Object.fromEntries(
      PARAMETERS.map((parameter) => {
        const raw = rawValue(basin, parameter, at, ownIncidents, anchor);
        const correction = ownManual.find(
          (reading) => reading.at <= at && reading.values[parameter] !== undefined
        );
        if (!correction) return [parameter, Math.max(0, raw)];
        const offset =
          (correction.values[parameter] as number) -
          rawValue(basin, parameter, correction.at, ownIncidents, anchor);
        const fade = Math.exp(-(at - correction.at) / CORRECTION_DECAY);
        return [parameter, Math.max(0, raw + offset * fade)];
      })
    ) as Values;
}

/** Evenly spaced samples aligned on a fixed grid, always ending exactly at `to`. */
export function sampleRange(
  sampler: (at: number) => Values,
  from: number,
  to: number,
  step: number = SAMPLE_STEP
): Sample[] {
  const first = Math.ceil(from / step) * step;
  const count = Math.max(0, Math.ceil((to - first) / step));
  const grid = Array.from({ length: count }, (_, i) => first + i * step);
  return [...grid, to].map((at) => ({ at, values: sampler(at) }));
}

export const startOfUtcDay = (at: number) => Math.floor(at / DAY) * DAY;
