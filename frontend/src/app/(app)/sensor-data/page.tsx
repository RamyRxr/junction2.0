"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Select } from "@/components/common/field";
import { EmptyState, PageHeader, Panel } from "@/components/common/page";
import { PERIODS, PeriodPicker, type Period } from "@/components/common/period-picker";
import { STATUS_STYLE } from "@/components/common/status";
import { Button } from "@/components/ui/button";
import { downloadCsv, toCsv } from "@/domain/csv";
import { PARAMETER_META, levelsOf } from "@/domain/quality";
import { HOUR } from "@/domain/simulation";
import { PARAMETERS } from "@/domain/types";
import { cn } from "@/lib/utils";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

export default function SensorDataPage() {
  const { t, format } = usePreferences();
  const { basins, bases, history, thresholds } = useFarmData();
  const [basinId, setBasinId] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>("24h");

  const basin = basins.find(({ id }) => id === basinId) ?? basins[0];
  if (!basin) {
    return (
      <>
        <PageHeader title={t("nav.sensors")} />
        <EmptyState>{t("basins.empty")}</EmptyState>
      </>
    );
  }
  const samples = history(basin, PERIODS[period].duration, Math.max(HOUR, PERIODS[period].step)).toReversed();

  const handleExport = () => {
    const header = [
      t("sensors.time"),
      ...PARAMETERS.map((parameter) => {
        const { unit } = PARAMETER_META[parameter];
        return unit ? `${t(`param.${parameter}`)} (${unit})` : t(`param.${parameter}`);
      }),
    ];
    const rows = samples.map(({ at, values }) => [
      new Date(at).toISOString(),
      ...PARAMETERS.map((parameter) => Number(values[parameter].toFixed(PARAMETER_META[parameter].decimals))),
    ]);
    downloadCsv(`aqua-farm-${basin.id}-${period}.csv`, toCsv(header, rows));
  };

  return (
    <>
      <PageHeader
        title={t("nav.sensors")}
        lede={t("sensors.lede")}
        actions={
          <Button variant="outline" onClick={handleExport} disabled={samples.length === 0}>
            <Download /> {t("common.exportCsv")}
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <Select
          aria-label={t("common.basin")} className="w-auto"
          value={basin.id} onChange={(event) => setBasinId(event.target.value)}
        >
          {bases.map((base) => (
            <optgroup key={base.id} label={base.name}>
              {basins.filter((item) => item.baseId === base.id).map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </optgroup>
          ))}
        </Select>
        <PeriodPicker value={period} onChange={setPeriod} />
      </div>
      {samples.length === 0 ? <EmptyState>{t("common.noReadings")}</EmptyState> : <Panel className="p-0 sm:p-0">
        <div className="max-h-[70dvh] overflow-auto rounded-xl" tabIndex={0} role="region" aria-label={t("nav.sensors")}>
          <table className="tabular w-full border-separate border-spacing-0 text-sm">
            <thead className="sticky top-0 z-10 bg-muted">
              <tr>
                <th scope="col" className="sticky start-0 z-10 bg-muted px-4 py-3 text-start font-medium">{t("sensors.time")}</th>
                {PARAMETERS.map((parameter) => (
                  <th key={parameter} scope="col" className="px-4 py-3 text-end font-medium whitespace-nowrap">
                    {t(`param.${parameter}`)}
                    <span className="block font-normal text-muted-foreground"><bdi>{PARAMETER_META[parameter].unit || "\u00a0"}</bdi></span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="[&_tr:not(:first-child)>*]:border-t">
              {samples.map(({ at, values }) => {
                const levels = levelsOf(values, basin.type, thresholds);
                return (
                  <tr key={at}>
                    <th scope="row" className="sticky start-0 bg-card px-4 py-2.5 text-start font-normal whitespace-nowrap">
                      {format.dateTime(at)}
                    </th>
                    {PARAMETERS.map((parameter) => {
                      const level = levels[parameter];
                      const { icon: Icon, text } = STATUS_STYLE[level];
                      return (
                        <td key={parameter} className={cn("px-4 py-2.5 text-end whitespace-nowrap", level !== "normal" && cn(text, "font-semibold"))}>
                          {level !== "normal" && (
                            <Icon className="me-1.5 inline size-3.5" aria-label={t(`status.${level}`)} />
                          )}
                          {format.number(values[parameter], PARAMETER_META[parameter].decimals)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>}
    </>
  );
}
