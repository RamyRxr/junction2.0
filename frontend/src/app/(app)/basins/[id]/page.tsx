"use client";

import { ClipboardPen, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AlertList } from "@/components/alerts/alert-list";
import { HistoryPanel } from "@/components/basins/history-panel";
import { ReadingsGrid } from "@/components/basins/readings-grid";
import { Confirm } from "@/components/common/confirm";
import { EmptyState, PageHeader, Panel } from "@/components/common/page";
import { STATUS_STYLE, StatusLabel } from "@/components/common/status";
import { Unavailable } from "@/components/common/unavailable";
import { Button } from "@/components/ui/button";
import { canManageBasins, canRecordReadings, type BasinSnapshot } from "@/domain/monitoring";
import { deviationOf, thresholdFor } from "@/domain/quality";
import { PARAMETERS, type Parameter } from "@/domain/types";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/providers/auth";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

export default function BasinPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const user = useCurrentUser();
  const { t, format } = usePreferences();
  const { now, snapshots, bases, alerts, deleteBasin } = useFarmData();
  const snapshot = snapshots.find(({ basin }) => basin.id === id);
  const [chosen, setChosen] = useState<Parameter | null>(null);

  if (!snapshot) return <Unavailable message={t("common.notFound")} />;

  const { basin, status, levels, readAt } = snapshot;
  const base = bases.find((item) => item.id === basin.baseId);
  const parameter =
    chosen ??
    PARAMETERS.find((item) => levels[item] === "critical") ??
    PARAMETERS.find((item) => levels[item] === "warning") ??
    "oxygen";
  const ownAlerts = alerts.filter((alert) => alert.basinId === basin.id);
  const readTime = format.ago(readAt, now);

  const handleDelete = () => {
    router.push("/basins");
    deleteBasin(basin.id);
    toast.success(t("basins.deleted", { name: basin.name }));
  };

  return (
    <>
      <PageHeader
        title={basin.name}
        lede={[base?.name, basin.species, t(`water.${basin.type}`), format.quantity(basin.volume, "m³")]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <>
            {canRecordReadings(user) && (
              <Button asChild>
                <Link href={`/data-entry?basin=${basin.id}`}>
                  <ClipboardPen /> {t("basin.record")}
                </Link>
              </Button>
            )}
            {canManageBasins(user) && (
              <Confirm
                trigger={
                  <Button variant="outline" size="icon" aria-label={t("common.delete")}>
                    <Trash2 />
                  </Button>
                }
                title={t("basins.deleteTitle", { name: basin.name })}
                body={t("basins.deleteBody")}
                action={t("common.delete")}
                onConfirm={handleDelete}
              />
            )}
          </>
        }
      />
      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1">
        <StatusLabel status={status} className="text-base" />
        <p className="text-sm text-muted-foreground">
          {t(status === "offline" ? "basin.offline" : "basin.readAt", { time: readTime })}
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Panel title={t("basin.readings")}>
          <ReadingsGrid snapshot={snapshot} selected={parameter} onSelect={setChosen} />
        </Panel>
        <Panel title={t("basin.advice")}>
          <Advice snapshot={snapshot} />
        </Panel>
        <HistoryPanel
          basin={basin} parameter={parameter} onParameterChange={setChosen} className="xl:col-span-2"
        />
        <Panel title={t("basin.alerts")} className="xl:col-span-2">
          {ownAlerts.length > 0 ? (
            <AlertList alerts={ownAlerts} showBasin={false} />
          ) : (
            <EmptyState>{t("basin.alertsEmpty")}</EmptyState>
          )}
        </Panel>
      </div>
    </>
  );
}

function Advice({ snapshot }: { snapshot: BasinSnapshot }) {
  const { t } = usePreferences();
  const { thresholds } = useFarmData();
  const { basin, levels, values } = snapshot;
  const items = (["critical", "warning"] as const).flatMap((level) =>
    PARAMETERS.filter((parameter) => levels[parameter] === level).map((parameter) => ({ parameter, level }))
  );
  if (items.length === 0) return <EmptyState>{t("basin.adviceEmpty")}</EmptyState>;
  return (
    <ul className="grid gap-4">
      {items.map(({ parameter, level }) => {
        const { icon: Icon, text } = STATUS_STYLE[level];
        const direction =
          deviationOf(values[parameter], thresholdFor(parameter, basin.type, thresholds)) ?? "high";
        return (
          <li key={parameter} className="flex gap-3">
            <Icon className={cn("mt-0.5 size-5 shrink-0", text)} aria-label={t(`status.${level}`)} />
            <div>
              <p className="font-medium">{t(`alerts.${direction}`, { param: t(`param.${parameter}`) })}</p>
              <p className="mt-0.5 text-muted-foreground">{t(`advice.${parameter}.${direction}`)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
