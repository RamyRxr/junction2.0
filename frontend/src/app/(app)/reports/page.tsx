"use client";

import { Download, Printer } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { EmptyState, PageHeader, Panel } from "@/components/common/page";
import { PERIODS, PeriodPicker, type Period } from "@/components/common/period-picker";
import { Button } from "@/components/ui/button";
import { downloadCsv, toCsv } from "@/domain/csv";
import { reportFor } from "@/domain/monitoring";
import { PARAMETER_META } from "@/domain/quality";
import { HOUR } from "@/domain/simulation";
import { PARAMETERS, type Parameter } from "@/domain/types";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

const SHOWN: readonly Parameter[] = ["temperature", "ph", "oxygen", "ammonia"];

export default function ReportsPage() {
  const { t, format } = usePreferences();
  const { now, basins, bases, history, thresholds } = useFarmData();
  const [period, setPeriod] = useState<Period>("7d");
  const { duration } = PERIODS[period];

  // Same resolution as the alerts page up to 7 days, so both show the same counts.
  const groups = useMemo(() => {
    const step = period === "30d" ? HOUR : HOUR / 2;
    return bases
      .map((base) => {
        const reports = basins
          .filter((basin) => basin.baseId === base.id)
          .map((basin) => reportFor(basin, history(basin, duration, step), thresholds))
          .filter((report) => report !== null);
        const compliance = reports.reduce((sum, report) => sum + report.compliance, 0) / reports.length;
        return { base, reports, compliance };
      })
      .filter(({ reports }) => reports.length > 0);
  }, [bases, basins, history, thresholds, duration, period]);

  const handleExport = () => {
    const header = [
      t("common.base"), t("common.basin"), `${t("reports.compliance")} (%)`, t("reports.alerts"), t("reports.criticalAlerts"),
      ...PARAMETERS.map((parameter) => `${t(`param.${parameter}`)} ${PARAMETER_META[parameter].unit}`.trim()),
    ];
    const rows = groups.flatMap(({ base, reports }) =>
      reports.map((report) => [
        base.name, report.basin.name, Math.round(report.compliance), report.alerts, report.criticalAlerts,
        ...PARAMETERS.map((parameter) => Number(report.averages[parameter].toFixed(PARAMETER_META[parameter].decimals))),
      ])
    );
    downloadCsv(`aqua-farm-${period}.csv`, toCsv(header, rows));
  };

  const cell = "px-3 py-2.5 text-end whitespace-nowrap";
  return (
    <>
      <PageHeader
        title={t("nav.reports")}
        lede={t("reports.lede")}
        actions={
          <>
            <Button variant="outline" onClick={handleExport}><Download /> {t("common.exportCsv")}</Button>
            <Button variant="outline" onClick={() => window.print()}><Printer /> {t("reports.print")}</Button>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <div className="print:hidden"><PeriodPicker value={period} onChange={setPeriod} /></div>
        <p className="text-sm text-muted-foreground">
          {t("reports.period", { from: format.dateTime(now - duration), to: format.dateTime(now) })}
        </p>
      </div>

      {groups.length === 0 ? (
        <EmptyState>{t("basins.empty")}</EmptyState>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <Panel title={t("reports.chart")} hint={t("dashboard.complianceHint")}>
            <ul className="grid gap-3">
              {groups.map(({ base, compliance }) => (
                <li key={base.id} className="grid grid-cols-[8rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-sm sm:grid-cols-[11rem_minmax(0,1fr)_3.5rem]">
                  <span className="truncate">{base.name}</span>
                  <span className="h-3 rounded-e-sm bg-muted" aria-hidden="true">
                    <span className="block h-full rounded-e-sm bg-primary print:[print-color-adjust:exact]" style={{ width: `${compliance}%` }} />
                  </span>
                  <span className="tabular text-end font-semibold">{format.quantity(compliance, "%")}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel className="p-0 sm:p-0">
            <div className="overflow-x-auto rounded-xl" tabIndex={0} role="region" aria-label={t("nav.reports")}>
              <table className="tabular w-full text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-start font-medium">{t("common.basin")}</th>
                    <th scope="col" className={`${cell} font-medium`}>{t("reports.compliance")}</th>
                    <th scope="col" className={`${cell} font-medium`}>{t("reports.alerts")}</th>
                    <th scope="col" className={`${cell} font-medium`}>{t("reports.criticalAlerts")}</th>
                    {SHOWN.map((parameter) => (
                      <th key={parameter} scope="col" className={`${cell} font-medium`}>
                        {t(`param.${parameter}`)}
                        <span className="block font-normal text-muted-foreground">{t("reports.average")}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                {groups.map(({ base, reports }) => (
                  <tbody key={base.id} className="divide-y border-t">
                    <tr>
                      <th scope="rowgroup" colSpan={4 + SHOWN.length} className="px-4 pt-4 pb-2 text-start font-semibold">
                        {base.name} <span className="font-normal text-muted-foreground">{base.location}</span>
                      </th>
                    </tr>
                    {reports.map((report) => (
                      <tr key={report.basin.id}>
                        <th scope="row" className="px-4 py-2.5 text-start font-normal whitespace-nowrap">
                          <Link href={`/basins/${report.basin.id}`} className="text-primary hover:underline">{report.basin.name}</Link>
                        </th>
                        <td className={cell}>{format.quantity(report.compliance, "%")}</td>
                        <td className={cell}>{report.alerts}</td>
                        <td className={cell}>{report.criticalAlerts}</td>
                        {SHOWN.map((parameter) => (
                          <td key={parameter} className={cell}>{format.value(parameter, report.averages[parameter])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </div>
          </Panel>
        </div>
      )}
    </>
  );
}
