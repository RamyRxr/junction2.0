"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { historyOf, latestOf } from "@/domain/history";
import {
  canSeeBase,
  detectAlerts,
  snapshotOf,
  sortAlerts,
  type BasinSnapshot,
} from "@/domain/monitoring";
import { DEFAULT_THRESHOLDS, isValidThreshold } from "@/domain/quality";
import { BASES, BASINS, CENTRES, INCIDENTS, OFFLINE_SINCE } from "@/domain/seed";
import { DAY, HOUR, startOfUtcDay } from "@/domain/simulation";
import type {
  Alert,
  Base,
  Basin,
  Centre,
  ManualReading,
  Sample,
  Thresholds,
} from "@/domain/types";
import { usePersistentState } from "@/lib/use-persistent-state";
import { useCurrentUser } from "./auth";

const REFRESH_INTERVAL = 10_000;
const ALERT_WINDOW = 7 * DAY;
const MAX_ANCHOR_AGE = 6 * DAY;
/** Without any reading for this long, a basin is shown as offline. */
const OFFLINE_AFTER = 2 * HOUR;

interface Site {
  centres: Centre[];
  bases: Base[];
  basins: Basin[];
}

const SEED_SITE: Site = { centres: CENTRES, bases: BASES, basins: BASINS };
const NO_READINGS: ManualReading[] = [];
const NO_ACKS: string[] = [];

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const hasStrings = (value: Record<string, unknown>, keys: readonly string[]) =>
  keys.every((key) => typeof value[key] === "string");
const isListOf = (value: unknown, isItem: (item: Record<string, unknown>) => boolean): boolean =>
  Array.isArray(value) && value.every((item) => isObject(item) && isItem(item));

const isCentre = (item: Record<string, unknown>) =>
  hasStrings(item, ["id", "name", "region", "description", "manager", "email", "phone"]) &&
  ["active", "maintenance", "construction"].includes(item.status as string);
const isBase = (item: Record<string, unknown>) =>
  hasStrings(item, ["id", "centreId", "name", "location"]);
const isBasin = (item: Record<string, unknown>) =>
  hasStrings(item, ["id", "baseId", "name", "species"]) &&
  ["freshwater", "brackish", "saltwater"].includes(item.type as string) &&
  Number.isFinite(item.volume) &&
  Number.isFinite(item.depth);
const isSite = (value: unknown): value is Site =>
  isObject(value) &&
  isListOf(value.centres, isCentre) &&
  isListOf(value.bases, isBase) &&
  isListOf(value.basins, isBasin);
const isReadings = (value: unknown): value is ManualReading[] =>
  isListOf(
    value,
    (item) =>
      hasStrings(item, ["id", "basinId", "notes", "author"]) &&
      Number.isFinite(item.at) &&
      isObject(item.values) &&
      Object.values(item.values).every(Number.isFinite)
  );
/** Older than this, the simulated incidents would leave the alert window: start a new demo. */
const isRecentAnchor = (value: unknown): value is number =>
  typeof value === "number" && value <= Date.now() && Date.now() - value < MAX_ANCHOR_AGE;
const isAcks = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");
const isThresholds = (value: unknown): value is Thresholds =>
  isObject(value) &&
  Object.keys(DEFAULT_THRESHOLDS).every(
    (key) => isObject(value[key]) && isValidThreshold(value[key] as never)
  );

interface FarmData {
  now: number;
  centres: Centre[];
  /** Bases, basins, readings and alerts are limited to what the user may see. */
  bases: Base[];
  basins: Basin[];
  snapshots: BasinSnapshot[];
  alerts: Alert[];
  acknowledged: ReadonlySet<string>;
  thresholds: Thresholds;
  readings: ManualReading[];
  /** Known samples of the period; empty when the probe was silent. */
  history: (basin: Basin, duration: number, step?: number) => Sample[];
  acknowledge: (alertId: string) => void;
  recordReading: (reading: Omit<ManualReading, "id" | "at">) => void;
  saveBasin: (basin: Basin) => void;
  deleteBasin: (basinId: string) => void;
  saveCentre: (centre: Centre) => void;
  deleteCentre: (centreId: string) => void;
  saveBase: (base: Base) => void;
  deleteBase: (baseId: string) => void;
  setThresholds: (thresholds: Thresholds) => void;
  resetDemo: () => void;
}

const FarmDataContext = createContext<FarmData | null>(null);

function upsert<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some(({ id }) => id === item.id)
    ? items.map((current) => (current.id === item.id ? item : current))
    : [...items, item];
}

export function FarmDataProvider({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const [now, setNow] = useState(() => Date.now());
  const [site, setSite, resetSite] = usePersistentState("site", SEED_SITE, isSite);
  const [readings, setReadings, resetReadings] = usePersistentState("readings", NO_READINGS, isReadings);
  const [acks, setAcks, resetAcks] = usePersistentState("acknowledged", NO_ACKS, isAcks);
  const [thresholds, setThresholds, resetThresholds] = usePersistentState(
    "thresholds",
    DEFAULT_THRESHOLDS,
    isThresholds
  );
  // Kept between visits, so that past readings and alerts do not move at midnight.
  const [today] = useState(() => startOfUtcDay(Date.now()));
  const [anchor, setAnchor] = usePersistentState("anchor", today, isRecentAnchor);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), REFRESH_INTERVAL);
    return () => clearInterval(id);
  }, []);

  const bases = useMemo(
    () => site.bases.filter((base) => canSeeBase(user, base.id)),
    [site.bases, user]
  );
  const basins = useMemo(() => {
    const visible = new Set(bases.map((base) => base.id));
    return site.basins.filter((basin) => visible.has(basin.baseId));
  }, [site.basins, bases]);

  const contextOf = useCallback(
    (basin: Basin) => ({
      anchor,
      incidents: INCIDENTS,
      manual: readings,
      offlineHour: OFFLINE_SINCE[basin.id],
    }),
    [anchor, readings]
  );
  const history = useCallback(
    (basin: Basin, duration: number, step?: number) =>
      historyOf(basin, now - duration, now, contextOf(basin), step),
    [now, contextOf]
  );

  // One pass over the last 7 days feeds both the live status and the alerts.
  const { snapshots, alerts } = useMemo(() => {
    const perBasin = basins.map((basin) => {
      const latest = latestOf(basin, now, contextOf(basin));
      const isOffline = now - latest.at > OFFLINE_AFTER;
      return {
        snapshot: snapshotOf(basin, latest, thresholds, isOffline),
        alerts: detectAlerts(basin, history(basin, ALERT_WINDOW), thresholds),
      };
    });
    return {
      snapshots: perBasin.map(({ snapshot }) => snapshot),
      alerts: sortAlerts(perBasin.flatMap((entry) => entry.alerts)),
    };
  }, [basins, contextOf, history, thresholds, now]);

  const actions = useMemo(
    () => ({
      acknowledge: (alertId: string) => setAcks((current) => [...new Set([...current, alertId])]),
      recordReading: (reading: Omit<ManualReading, "id" | "at">) => {
        const at = Date.now();
        setReadings((current) => [{ ...reading, id: crypto.randomUUID(), at }, ...current]);
        setNow(at);
      },
      saveBasin: (basin: Basin) =>
        setSite((current) => ({ ...current, basins: upsert(current.basins, basin) })),
      deleteBasin: (basinId: string) => {
        setSite((current) => ({
          ...current,
          basins: current.basins.filter(({ id }) => id !== basinId),
        }));
        setReadings((current) => current.filter((reading) => reading.basinId !== basinId));
      },
      saveCentre: (centre: Centre) =>
        setSite((current) => ({ ...current, centres: upsert(current.centres, centre) })),
      deleteCentre: (centreId: string) =>
        setSite((current) => {
          const kept = current.bases.filter((base) => base.centreId !== centreId);
          const keptIds = new Set(kept.map(({ id }) => id));
          return {
            centres: current.centres.filter(({ id }) => id !== centreId),
            bases: kept,
            basins: current.basins.filter((basin) => keptIds.has(basin.baseId)),
          };
        }),
      saveBase: (base: Base) =>
        setSite((current) => ({ ...current, bases: upsert(current.bases, base) })),
      deleteBase: (baseId: string) =>
        setSite((current) => ({
          ...current,
          bases: current.bases.filter(({ id }) => id !== baseId),
          basins: current.basins.filter((basin) => basin.baseId !== baseId),
        })),
      setThresholds,
      resetDemo: () => {
        resetSite();
        resetReadings();
        resetAcks();
        resetThresholds();
        setAnchor(startOfUtcDay(Date.now()));
      },
    }),
    [setSite, setReadings, setAcks, setThresholds, resetSite, resetReadings, resetAcks, resetThresholds, setAnchor]
  );

  const value = useMemo<FarmData>(
    () => ({
      now,
      centres: site.centres,
      bases,
      basins,
      snapshots,
      alerts,
      acknowledged: new Set(acks),
      thresholds,
      readings,
      history,
      ...actions,
    }),
    [now, site.centres, bases, basins, snapshots, alerts, acks, thresholds, readings, history, actions]
  );

  return <FarmDataContext value={value}>{children}</FarmDataContext>;
}

export function useFarmData(): FarmData {
  const context = useContext(FarmDataContext);
  if (!context) throw new Error("useFarmData must be used within FarmDataProvider");
  return context;
}
