export const PARAMETERS = [
  "temperature",
  "ph",
  "oxygen",
  "salinity",
  "turbidity",
  "ammonia",
  "nitrite",
  "nitrate",
  "waterLevel",
] as const;

export type Parameter = (typeof PARAMETERS)[number];
export type Values = Record<Parameter, number>;

/** Quality of one value, or of a whole basin. "offline" only applies to basins. */
export type Level = "normal" | "warning" | "critical";
export type BasinStatus = Level | "offline";

export type WaterType = "freshwater" | "brackish" | "saltwater";
export type Role = "ADMIN" | "TECHNICIAN" | "FARMER" | "VIEWER";

/**
 * `optimal` is the comfort band: leaving it raises a warning.
 * `limit` is the survival band: leaving it is critical.
 * `null` means the side is unbounded.
 */
export interface Threshold {
  limitMin: number | null;
  optimalMin: number | null;
  optimalMax: number | null;
  limitMax: number | null;
}

export type Thresholds = Record<Exclude<Parameter, "salinity">, Threshold>;

export interface Basin {
  id: string;
  baseId: string;
  name: string;
  type: WaterType;
  species: string;
  volume: number;
  depth: number;
}

export interface Base {
  id: string;
  centreId: string;
  name: string;
  location: string;
}

export type CentreStatus = "active" | "maintenance" | "construction";

export interface Centre {
  id: string;
  name: string;
  region: string;
  description: string;
  manager: string;
  email: string;
  phone: string;
  status: CentreStatus;
}

/** A deviation injected in the simulation. Hours are relative to the anchor. */
export interface Incident {
  basinId: string;
  parameter: Parameter;
  delta: number;
  fromHour: number;
  toHour: number | null;
}

export interface ManualReading {
  id: string;
  basinId: string;
  at: number;
  values: Partial<Values>;
  notes: string;
  author: string;
}

export interface Sample {
  at: number;
  values: Values;
  /** Parameters typed by a person at that time, if any. */
  manual?: readonly Parameter[];
}

export interface Alert {
  id: string;
  basinId: string;
  parameter: Parameter;
  level: Exclude<Level, "normal">;
  /** Most extreme value reached during the episode. */
  peak: number;
  openedAt: number;
  closedAt: number | null;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  /** Bases the user may see. `null` means every base. */
  baseIds: string[] | null;
}
