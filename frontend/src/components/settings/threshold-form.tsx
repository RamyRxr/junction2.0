"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Panel } from "@/components/common/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_THRESHOLDS, PARAMETER_META, isValidThreshold } from "@/domain/quality";
import type { Threshold, Thresholds } from "@/domain/types";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

const FIELDS = ["limitMin", "optimalMin", "optimalMax", "limitMax"] as const;
type Editable = keyof Thresholds;
const EDITABLE = Object.keys(DEFAULT_THRESHOLDS) as Editable[];

export function ThresholdForm({ isReadOnly }: { isReadOnly: boolean }) {
  const { t } = usePreferences();
  const { thresholds, setThresholds } = useFarmData();
  const [draft, setDraft] = useState(thresholds);
  const invalid = EDITABLE.filter((parameter) => !isValidThreshold(draft[parameter]));

  const update = (parameter: Editable, field: keyof Threshold, value: number) =>
    setDraft((current) => ({ ...current, [parameter]: { ...current[parameter], [field]: value } }));

  const save = (next: Thresholds) => {
    setDraft(next);
    setThresholds(next);
    toast.success(t("settings.saved"));
  };

  return (
    <Panel title={t("settings.thresholds")} hint={t("settings.thresholdsHint")}>
      {isReadOnly && <p className="mb-4 text-sm font-medium">{t("common.readOnly")}</p>}
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (invalid.length === 0) save(draft);
        }}
      >
        <div className="grid gap-5">
          {EDITABLE.map((parameter) => {
            const { unit } = PARAMETER_META[parameter];
            const isInvalid = invalid.includes(parameter);
            return (
              <fieldset key={parameter} disabled={isReadOnly}>
                <legend className="mb-2 text-sm font-medium">
                  {t(`param.${parameter}`)} {unit && <bdi className="font-normal text-muted-foreground">{unit}</bdi>}
                </legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {FIELDS.filter((field) => DEFAULT_THRESHOLDS[parameter][field] !== null).map((field) => {
                    const value = draft[parameter][field];
                    return (
                      <label key={field} className="grid gap-1 text-sm text-muted-foreground">
                        {t(`settings.${field}`)}
                        <Input
                          type="number" step="any" inputMode="decimal" className="tabular text-foreground"
                          aria-invalid={isInvalid || undefined}
                          value={value === null || Number.isNaN(value) ? "" : value}
                          onChange={(event) => update(parameter, field, event.target.valueAsNumber)}
                        />
                      </label>
                    );
                  })}
                </div>
                {isInvalid && <p role="alert" className="mt-1.5 text-sm text-critical">{t("settings.invalid")}</p>}
              </fieldset>
            );
          })}
        </div>
        {!isReadOnly && (
          <div className="mt-6 flex flex-wrap gap-2">
            <Button type="submit" disabled={invalid.length > 0}>{t("common.save")}</Button>
            <Button type="button" variant="outline" onClick={() => save(DEFAULT_THRESHOLDS)}>{t("settings.reset")}</Button>
          </div>
        )}
      </form>
    </Panel>
  );
}
