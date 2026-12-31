"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertList } from "@/components/alerts/alert-list";
import { HistoryChart } from "@/components/basins/history-chart";
import { ParameterSelect } from "@/components/basins/parameter-select";
import { TankBoard } from "@/components/dashboard/tank-board";
import { Select } from "@/components/common/field";
import { EmptyState, PageHeader, Panel } from "@/components/common/page";
import { STATUS_STYLE } from "@/components/common/status";
import { Button } from "@/components/ui/button";
import { countByStatus, reportFor, sortByUrgency } from "@/domain/monitoring";
import { DAY } from "@/domain/simulation";
import type { BasinStatus, Parameter } from "@/domain/types";
import { cn } from "@/lib/utils";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

const MAX_ALERTS = 4;
const STATUSES: readonly BasinStatus[] = ["critical", "warning", "offline", "normal"];

export default function DashboardPage() {
  const { t, format } = usePreferences();
  const { now, snapshots, alerts, history, thresholds } = useFarmData();
  const [parameter, setParameter] = useState<Parameter>("oxygen");
  const [basinId, setBasinId] = useState<string | null>(null);

  const counts = countByStatus(snapshots);
  const urgent = sortByUrgency(snapshots);
  const openAlerts = alerts.filter((alert) => alert.closedAt === null);
  const selected = snapshots.find(({ basin }) => basin.id === basinId) ?? urgent[0];

  const compliance = useMemo(() => {
    const reports = snapshots
      .map(({ basin }) => reportFor(basin, history(basin, DAY), thresholds))
      .filter((report) => report !== null);
    return reports.length
      ? reports.reduce((sum, report) => sum + report.compliance, 0) / reports.length
      : null;
  }, [snapshots, history, thresholds]);

  const headline =
    counts.critical > 0
      ? t("dashboard.critical", { count: counts.critical })
      : counts.warning + counts.offline > 0
        ? t("dashboard.watch", { count: counts.warning + counts.offline })
        : t("dashboard.allGood");

  return (
    <>
      <PageHeader
        title={headline}
        lede={`${t("dashboard.updated", { time: format.time(now) })} · ${t("app.demo")}`}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title={t("dashboard.tanks")} hint={t("dashboard.tanksHint")}>
          <dl className="mb-5 flex flex-wrap gap-x-6 gap-y-2">
            {STATUSES.map((status) => {
              const { icon: Icon, text } = STATUS_STYLE[status];
              return (
                <div key={status} className="flex items-center gap-1.5 text-sm">
                  <Icon className={cn("size-4", text)} aria-hidden="true" />
                  <dt>{t(`status.${status}`)}</dt>
                  <dd className="tabular font-semibold">{counts[status]}</dd>
                </div>
              );
            })}
          </dl>
          <TankBoard snapshots={snapshots} />
        </Panel>

        <div className="grid content-start gap-4">
          <Panel
            title={t("dashboard.attention")}
            action={
              <Button variant="ghost" size="sm" asChild>
                <Link href="/alerts">{t("common.seeAll")}</Link>
              </Button>
            }
          >
            {openAlerts.length > 0 ? (
              <AlertList alerts={openAlerts.slice(0, MAX_ALERTS)} />
            ) : (
              <EmptyState>{t("dashboard.attentionEmpty")}</EmptyState>
            )}
          </Panel>
          {compliance !== null && (
            <Panel title={t("dashboard.compliance")} hint={t("dashboard.complianceHint")}>
              <p className="text-4xl font-semibold">{format.quantity(compliance, "%")}</p>
            </Panel>
          )}
        </div>
      </div>

      {selected && (
        <Panel
          className="mt-4"
          title={t("dashboard.trend")}
          action={
            <div className="flex flex-wrap gap-2">
              <Select
                aria-label={t("common.basin")}
                className="w-auto"
                value={selected.basin.id}
                onChange={(event) => setBasinId(event.target.value)}
              >
                {urgent.map(({ basin }) => (
                  <option key={basin.id} value={basin.id}>{basin.name}</option>
                ))}
              </Select>
              <ParameterSelect label={t("nav.sensors")} value={parameter} onChange={setParameter} />
            </div>
          }
        >
          <HistoryChart
            samples={history(selected.basin, DAY)}
            parameter={parameter}
            waterType={selected.basin.type}
          />
        </Panel>
      )}
    </>
  );
}
