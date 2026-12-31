"use client";

import { DAY, HOUR } from "@/domain/simulation";
import { usePreferences } from "@/providers/preferences";
import { Segmented } from "./segmented";

/** Longer periods use wider steps so charts and reports stay light. */
export const PERIODS = {
  "24h": { duration: DAY, step: HOUR / 2 },
  "7d": { duration: 7 * DAY, step: HOUR },
  "30d": { duration: 30 * DAY, step: 3 * HOUR },
} as const;

export type Period = keyof typeof PERIODS;
const KEYS = Object.keys(PERIODS) as Period[];

export function PeriodPicker({ value, onChange }: { value: Period; onChange: (period: Period) => void }) {
  const { t } = usePreferences();
  return (
    <Segmented
      label={t("period.label")} value={value} onChange={onChange}
      options={KEYS.map((key) => ({ value: key, label: t(`period.${key}`) }))}
    />
  );
}
