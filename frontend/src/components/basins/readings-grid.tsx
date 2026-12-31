"use client";

import { STATUS_STYLE } from "@/components/common/status";
import type { BasinSnapshot } from "@/domain/monitoring";
import { thresholdFor } from "@/domain/quality";
import { PARAMETERS, type Parameter } from "@/domain/types";
import { cn } from "@/lib/utils";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";
import { RangeGauge } from "./range-gauge";

interface ReadingsGridProps {
  snapshot: BasinSnapshot;
  selected: Parameter;
  onSelect: (parameter: Parameter) => void;
}

/** Every reading against its band. Selecting one drives the history chart. */
export function ReadingsGrid({ snapshot, selected, onSelect }: ReadingsGridProps) {
  const { t, format } = usePreferences();
  const { thresholds } = useFarmData();
  const { basin, values, levels } = snapshot;
  return (
    <ul className="-m-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
      {PARAMETERS.map((parameter) => {
        const level = levels[parameter];
        const { icon: Icon, text } = STATUS_STYLE[level];
        return (
          <li key={parameter}>
            <button
              type="button"
              aria-pressed={parameter === selected}
              onClick={() => onSelect(parameter)}
              className={cn(
                "w-full rounded-lg p-3 text-start transition-colors hover:bg-muted/60",
                parameter === selected && "bg-muted"
              )}
            >
              <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                {t(`param.${parameter}`)}
                {level !== "normal" && (
                  <Icon className={cn("size-4", text)} aria-label={t(`status.${level}`)} />
                )}
              </span>
              <span className={cn("tabular mt-0.5 mb-3 block text-xl font-semibold", level !== "normal" && text)}>
                {format.value(parameter, values[parameter])}
              </span>
              <RangeGauge
                parameter={parameter} value={values[parameter]} level={level}
                threshold={thresholdFor(parameter, basin.type, thresholds)}
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
