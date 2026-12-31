"use client";

import { useEffect, useRef } from "react";
import { notify, NOTIFY_KEY } from "@/lib/notifications";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

/** Sends a browser notification for critical alerts that appear after opening the app. */
export function CriticalNotifier() {
  const { alerts, basins } = useFarmData();
  const { t, format } = usePreferences();
  const known = useRef<Set<string> | null>(null);

  useEffect(() => {
    const critical = alerts.filter((alert) => alert.closedAt === null && alert.level === "critical");
    const previous = known.current;
    known.current = new Set([...(previous ?? []), ...critical.map(({ id }) => id)]);
    if (!previous || window.localStorage.getItem(`aquafarm:${NOTIFY_KEY}`) !== "true") return;
    critical
      .filter(({ id }) => !previous.has(id))
      .forEach((alert) => {
        const basin = basins.find(({ id }) => id === alert.basinId);
        notify(
          alert.id,
          `${basin?.name ?? t("common.basin")} · ${t("status.critical")}`,
          `${t(`param.${alert.parameter}`)} : ${format.value(alert.parameter, alert.peak)}`
        );
      });
  }, [alerts, basins, t, format]);

  return null;
}
