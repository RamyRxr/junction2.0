"use client";

import { useState } from "react";
import { Panel } from "@/components/common/page";
import { PERIODS, PeriodPicker, type Period } from "@/components/common/period-picker";
import { Button } from "@/components/ui/button";
import type { Basin, Parameter } from "@/domain/types";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";
import { HistoryChart } from "./history-chart";
import { ParameterSelect } from "./parameter-select";

interface HistoryPanelProps {
  basin: Basin;
  parameter: Parameter;
  onParameterChange: (parameter: Parameter) => void;
  className?: string;
}

export function HistoryPanel({ basin, parameter, onParameterChange, className }: HistoryPanelProps) {
  const { t, format } = usePreferences();
  const { history } = useFarmData();
  const [period, setPeriod] = useState<Period>("24h");
  const [isTableVisible, setIsTableVisible] = useState(false);
  const { duration, step } = PERIODS[period];
  const samples = history(basin, duration, step);

  return (
    <Panel
      title={t("basin.history")}
      className={className}
      action={
        <div className="flex max-w-full flex-wrap gap-2">
          <ParameterSelect label={t("basin.history")} value={parameter} onChange={onParameterChange} />
          <PeriodPicker value={period} onChange={setPeriod} />
        </div>
      }
    >
      <HistoryChart samples={samples} parameter={parameter} waterType={basin.type} />
      {samples.length > 0 && <Button
        variant="outline" size="sm" className="mt-3" aria-expanded={isTableVisible}
        onClick={() => setIsTableVisible(!isTableVisible)}
      >
        {t(isTableVisible ? "basin.hideTable" : "basin.showTable")}
      </Button>}
      {isTableVisible && samples.length > 0 && (
        <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border" tabIndex={0} role="region" aria-label={t("basin.history")}>
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted text-start">
              <tr>
                <th scope="col" className="px-3 py-2 text-start font-medium">{t("sensors.time")}</th>
                <th scope="col" className="px-3 py-2 text-end font-medium">{t(`param.${parameter}`)}</th>
              </tr>
            </thead>
            <tbody className="tabular divide-y">
              {samples.toReversed().map(({ at, values }) => (
                <tr key={at}>
                  <td className="px-3 py-2">{format.dateTime(at)}</td>
                  <td className="px-3 py-2 text-end">{format.value(parameter, values[parameter])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
