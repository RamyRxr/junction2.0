"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { CentreDialog } from "@/components/centres/centre-form";
import { PageHeader } from "@/components/common/page";
import { STATUS_STYLE } from "@/components/common/status";
import { Unavailable } from "@/components/common/unavailable";
import { Button } from "@/components/ui/button";
import { canManageCentres, countByStatus } from "@/domain/monitoring";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/providers/auth";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

export default function CentresPage() {
  const { t } = usePreferences();
  const user = useCurrentUser();
  const { centres, bases, snapshots } = useFarmData();
  if (!canManageCentres(user)) return <Unavailable message={t("common.denied")} />;

  return (
    <>
      <PageHeader
        title={t("nav.centres")}
        lede={t("centres.lede")}
        actions={<CentreDialog trigger={<Button><Plus /> {t("centres.new")}</Button>} />}
      />
      <ul className="divide-y rounded-xl border bg-card">
        {centres.map((centre) => {
          const ownBases = bases.filter((base) => base.centreId === centre.id);
          const ids = new Set(ownBases.map(({ id }) => id));
          const own = snapshots.filter(({ basin }) => ids.has(basin.baseId));
          const counts = countByStatus(own);
          return (
            <li key={centre.id} className="relative grid gap-x-6 gap-y-3 p-4 transition-colors hover:bg-muted/50 sm:p-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] md:items-center">
              <div>
                <h2 className="font-semibold">
                  <Link href={`/centres/${centre.id}`} className="after:absolute after:inset-0">{centre.name}</Link>
                </h2>
                <p className="text-sm text-muted-foreground">{centre.description || centre.region}</p>
              </div>
              <p className="text-sm">
                {t(`centres.status.${centre.status}`)}
                <span className="block text-muted-foreground">{centre.manager}</span>
              </p>
              <dl className="tabular flex gap-6 text-sm">
                <div><dt className="text-muted-foreground">{t("centres.bases")}</dt><dd className="text-lg font-semibold">{ownBases.length}</dd></div>
                <div><dt className="text-muted-foreground">{t("nav.basins")}</dt><dd className="text-lg font-semibold">{own.length}</dd></div>
                <div>
                  <dt className="text-muted-foreground">{t("status.critical")}</dt>
                  <dd className={cn("text-lg font-semibold", counts.critical > 0 && STATUS_STYLE.critical.text)}>{counts.critical}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>
    </>
  );
}
