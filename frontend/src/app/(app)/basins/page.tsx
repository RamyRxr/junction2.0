"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { NewBasinDialog } from "@/components/basins/basin-form";
import { Tank } from "@/components/basins/tank";
import { EmptyState, PageHeader } from "@/components/common/page";
import { Segmented } from "@/components/common/segmented";
import { STATUS_STYLE, StatusLabel } from "@/components/common/status";
import { Input } from "@/components/ui/input";
import { canManageBasins, countByStatus, sortByUrgency, type BasinSnapshot } from "@/domain/monitoring";
import type { BasinStatus, Parameter } from "@/domain/types";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/providers/auth";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

const KEY_PARAMETERS: readonly Parameter[] = ["oxygen", "temperature", "ph"];
const STATUSES: readonly BasinStatus[] = ["critical", "warning", "offline", "normal"];

export default function BasinsPage() {
  const { t } = usePreferences();
  const { snapshots, bases } = useFarmData();
  const user = useCurrentUser();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BasinStatus | "all">("all");

  const baseName = (id: string) => bases.find((base) => base.id === id)?.name ?? "";
  const counts = countByStatus(snapshots);
  const query = search.trim().toLowerCase();
  const visible = sortByUrgency(snapshots).filter(
    ({ basin, status: current }) =>
      (status === "all" || current === status) &&
      [basin.name, basin.species, baseName(basin.baseId)].some((text) => text.toLowerCase().includes(query))
  );

  return (
    <>
      <PageHeader
        title={t("nav.basins")}
        lede={t("basins.lede")}
        actions={canManageBasins(user) && <NewBasinDialog />}
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="absolute start-3 top-3 size-4 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search" className="ps-9" aria-label={t("common.search")} placeholder={t("basins.search")}
            value={search} onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <Segmented
          label={t("common.status")} value={status} onChange={setStatus}
          options={[
            { value: "all", label: t("common.all"), count: snapshots.length },
            ...STATUSES.map((value) => ({ value, label: t(`status.${value}`), count: counts[value] })),
          ]}
        />
      </div>
      {visible.length > 0 ? (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((snapshot) => (
            <BasinCard key={snapshot.basin.id} snapshot={snapshot} baseName={baseName(snapshot.basin.baseId)} />
          ))}
        </ul>
      ) : (
        <EmptyState>{t("basins.empty")}</EmptyState>
      )}
    </>
  );
}

function BasinCard({ snapshot, baseName }: { snapshot: BasinSnapshot; baseName: string }) {
  const { t, format } = usePreferences();
  const { basin, status, values, levels } = snapshot;
  return (
    <li className="group relative grid grid-cols-[4rem_minmax(0,1fr)] gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary">
      <Tank snapshot={snapshot} className="h-20" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="font-semibold">
            <Link href={`/basins/${basin.id}`} className="after:absolute after:inset-0 after:rounded-xl">
              {basin.name}
            </Link>
          </h2>
          <StatusLabel status={status} />
        </div>
        <p className="truncate text-sm text-muted-foreground">{baseName}, {basin.species}</p>
      </div>
      <dl className="col-span-2 grid grid-cols-3 gap-2 border-t pt-3 text-sm">
        {KEY_PARAMETERS.map((parameter) => (
          <div key={parameter}>
            <dt className="truncate text-muted-foreground">{t(`param.${parameter}`)}</dt>
            <dd
              className={cn(
                "tabular text-base font-medium",
                status === "offline" ? "text-muted-foreground" : levels[parameter] !== "normal" && STATUS_STYLE[levels[parameter]].text
              )}
            >
              {format.value(parameter, values[parameter])}
            </dd>
          </div>
        ))}
      </dl>
    </li>
  );
}
