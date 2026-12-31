"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { STATUS_STYLE } from "@/components/common/status";
import { Button } from "@/components/ui/button";
import { canRecordReadings } from "@/domain/monitoring";
import { deviationOf, thresholdFor } from "@/domain/quality";
import type { Alert } from "@/domain/types";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/providers/auth";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

interface AlertListProps {
  alerts: readonly Alert[];
  /** Hidden on a basin page, where the basin is already known. */
  showBasin?: boolean;
}

export function AlertList({ alerts, showBasin = true }: AlertListProps) {
  return (
    <ul className="divide-y">
      {alerts.map((alert) => (
        <AlertRow key={alert.id} alert={alert} showBasin={showBasin} />
      ))}
    </ul>
  );
}

function AlertRow({ alert, showBasin }: { alert: Alert; showBasin: boolean }) {
  const { t, format } = usePreferences();
  const { now, basins, bases, thresholds, acknowledged, acknowledge } = useFarmData();
  const user = useCurrentUser();
  const basin = basins.find(({ id }) => id === alert.basinId);
  if (!basin) return null;

  const base = bases.find(({ id }) => id === basin.baseId);
  const isOpen = alert.closedAt === null;
  const isAcknowledged = acknowledged.has(alert.id);
  const { icon: Icon, text, soft } = STATUS_STYLE[alert.level];
  const direction =
    deviationOf(alert.peak, thresholdFor(alert.parameter, basin.type, thresholds)) ?? "high";

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5 first:pt-0 last:pb-0">
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", isOpen ? cn(soft, text) : "bg-muted text-muted-foreground")}>
        <Icon className="size-[1.125rem]" aria-label={t(`status.${alert.level}`)} />
      </span>
      <div className="min-w-44 flex-1">
        <p className="font-medium">
          {t(`alerts.${direction}`, { param: t(`param.${alert.parameter}`) })}
        </p>
        <p className="text-sm text-muted-foreground">
          {showBasin && (
            <>
              <Link href={`/basins/${basin.id}`} className="font-medium text-primary hover:underline">
                {basin.name}
              </Link>
              {base && `, ${base.name}. `}
            </>
          )}
          {isOpen
            ? t("alerts.since", { time: format.dateTime(alert.openedAt) })
            : `${format.dateTime(alert.openedAt)}. ${t("alerts.lasted", {
                duration: format.duration((alert.closedAt ?? now) - alert.openedAt),
              })}`}
        </p>
      </div>
      <p className="tabular text-sm text-muted-foreground">
        {t("alerts.peak", { value: format.value(alert.parameter, alert.peak) })}
      </p>
      {isOpen && isAcknowledged && (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
          <Check className="size-4" aria-hidden="true" />
          {t("alerts.acked")}
        </span>
      )}
      {isOpen && !isAcknowledged && canRecordReadings(user) && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            acknowledge(alert.id);
            toast.success(t("alerts.ackDone"));
          }}
        >
          {t("alerts.ack")}
        </Button>
      )}
    </li>
  );
}
