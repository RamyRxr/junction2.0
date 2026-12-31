import {
  PARAMETERS,
  type Level,
  type Parameter,
  type Threshold,
  type Thresholds,
  type Values,
  type WaterType,
} from "./types";

export const DEFAULT_THRESHOLDS: Thresholds = {
  temperature: { limitMin: 18, optimalMin: 20, optimalMax: 28, limitMax: 30 },
  ph: { limitMin: 6.5, optimalMin: 6.8, optimalMax: 8.3, limitMax: 8.5 },
  oxygen: { limitMin: 5, optimalMin: 6, optimalMax: null, limitMax: null },
  turbidity: { limitMin: null, optimalMin: null, optimalMax: 25, limitMax: 50 },
  ammonia: { limitMin: null, optimalMin: null, optimalMax: 0.15, limitMax: 0.25 },
  nitrite: { limitMin: null, optimalMin: null, optimalMax: 0.3, limitMax: 0.5 },
  nitrate: { limitMin: null, optimalMin: null, optimalMax: 30, limitMax: 40 },
  waterLevel: { limitMin: 1, optimalMin: 1.3, optimalMax: 4.5, limitMax: 5 },
};

/** Salinity only makes sense against the kind of water in the basin. */
const SALINITY_THRESHOLDS: Record<WaterType, Threshold> = {
  freshwater: { limitMin: null, optimalMin: null, optimalMax: 3, limitMax: 6 },
  brackish: { limitMin: 4, optimalMin: 8, optimalMax: 22, limitMax: 28 },
  saltwater: { limitMin: 28, optimalMin: 32, optimalMax: 39, limitMax: 42 },
};

interface ParameterMeta {
  unit: string;
  decimals: number;
  /** Display scale used by gauges and charts. */
  scale: [number, number];
  /** Accepted range for a manual entry; anything outside is a typo. */
  plausible: [number, number];
}

export const PARAMETER_META: Record<Parameter, ParameterMeta> = {
  temperature: { unit: "°C", decimals: 1, scale: [12, 36], plausible: [0, 45] },
  ph: { unit: "", decimals: 2, scale: [5.5, 9.5], plausible: [0, 14] },
  oxygen: { unit: "mg/L", decimals: 1, scale: [0, 12], plausible: [0, 25] },
  salinity: { unit: "g/L", decimals: 1, scale: [0, 45], plausible: [0, 80] },
  turbidity: { unit: "NTU", decimals: 0, scale: [0, 70], plausible: [0, 1000] },
  ammonia: { unit: "mg/L", decimals: 2, scale: [0, 0.4], plausible: [0, 20] },
  nitrite: { unit: "mg/L", decimals: 2, scale: [0, 0.8], plausible: [0, 20] },
  nitrate: { unit: "mg/L", decimals: 0, scale: [0, 60], plausible: [0, 500] },
  waterLevel: { unit: "m", decimals: 2, scale: [0, 5.5], plausible: [0, 20] },
};

export function thresholdFor(
  parameter: Parameter,
  waterType: WaterType,
  thresholds: Thresholds
): Threshold {
  return parameter === "salinity"
    ? SALINITY_THRESHOLDS[waterType]
    : thresholds[parameter];
}

const isOutside = (value: number, min: number | null, max: number | null) =>
  (min !== null && value < min) || (max !== null && value > max);

export function levelOf(value: number, threshold: Threshold): Level {
  if (isOutside(value, threshold.limitMin, threshold.limitMax)) return "critical";
  if (isOutside(value, threshold.optimalMin, threshold.optimalMax)) return "warning";
  return "normal";
}

const RANK: Record<Level, number> = { normal: 0, warning: 1, critical: 2 };

export function worstLevel(levels: readonly Level[]): Level {
  return levels.reduce<Level>(
    (worst, level) => (RANK[level] > RANK[worst] ? level : worst),
    "normal"
  );
}

export function levelsOf(
  values: Values,
  waterType: WaterType,
  thresholds: Thresholds
): Record<Parameter, Level> {
  return Object.fromEntries(
    PARAMETERS.map((parameter) => [
      parameter,
      levelOf(values[parameter], thresholdFor(parameter, waterType, thresholds)),
    ])
  ) as Record<Parameter, Level>;
}

/** Direction of a deviation: used to pick the right advice. */
export function deviationOf(
  value: number,
  threshold: Threshold
): "low" | "high" | null {
  if (threshold.optimalMin !== null && value < threshold.optimalMin) return "low";
  if (threshold.optimalMax !== null && value > threshold.optimalMax) return "high";
  return null;
}

/** A threshold is usable only if limitMin <= optimalMin < optimalMax <= limitMax. */
export function isValidThreshold(threshold: Threshold): boolean {
  const bounds = [
    threshold.limitMin,
    threshold.optimalMin,
    threshold.optimalMax,
    threshold.limitMax,
  ].filter((bound): bound is number => bound !== null);
  return (
    bounds.every(Number.isFinite) &&
    bounds.every((bound, i) => i === 0 || bounds[i - 1] <= bound) &&
    (threshold.optimalMin === null ||
      threshold.optimalMax === null ||
      threshold.optimalMin < threshold.optimalMax)
  );
}
