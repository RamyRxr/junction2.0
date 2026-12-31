"use client";

import { useState } from "react";
import { AlertList } from "@/components/alerts/alert-list";
import { EmptyState, PageHeader, Panel } from "@/components/common/page";
import { Segmented } from "@/components/common/segmented";
import type { Alert } from "@/domain/types";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

type View = "open" | "closed";
type LevelFilter = "all" | Alert["level"];

export default function AlertsPage() {
  const { t } = usePreferences();
  const { alerts } = useFarmData();
  const [view, setView] = useState<View>("open");
  const [level, setLevel] = useState<LevelFilter>("all");

  const open = alerts.filter((alert) => alert.closedAt === null);
  const closed = alerts.filter((alert) => alert.closedAt !== null);
  const visible = (view === "open" ? open : closed).filter(
    (alert) => level === "all" || alert.level === level
  );

  return (
    <>
      <PageHeader title={t("nav.alerts")} lede={t("alerts.lede")} />
      <div className="mb-4 flex flex-wrap gap-3">
        <Segmented
          label={t("common.status")} value={view} onChange={setView}
          options={[
            { value: "open", label: t("alerts.open"), count: open.length },
            { value: "closed", label: t("alerts.closed"), count: closed.length },
          ]}
        />
        <Segmented
          label={t("alerts.level")} value={level} onChange={setLevel}
          options={[
            { value: "all", label: t("common.all") },
            { value: "critical", label: t("status.critical") },
            { value: "warning", label: t("status.warning") },
          ]}
        />
      </div>
      <Panel>
        {visible.length > 0 ? <AlertList alerts={visible} /> : <EmptyState>{t("alerts.empty")}</EmptyState>}
      </Panel>
    </>
  );
}
