"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { BaseDialog } from "@/components/centres/base-form";
import { CentreDialog } from "@/components/centres/centre-form";
import { Confirm } from "@/components/common/confirm";
import { EmptyState, PageHeader, Panel } from "@/components/common/page";
import { Unavailable } from "@/components/common/unavailable";
import { TankBoard } from "@/components/dashboard/tank-board";
import { Button } from "@/components/ui/button";
import { canManageCentres } from "@/domain/monitoring";
import type { Base } from "@/domain/types";
import { useCurrentUser } from "@/providers/auth";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

export default function CentrePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const user = useCurrentUser();
  const { t } = usePreferences();
  const { centres, bases, snapshots, deleteCentre } = useFarmData();
  const centre = centres.find((item) => item.id === id);

  if (!canManageCentres(user)) return <Unavailable message={t("common.denied")} />;
  if (!centre) return <Unavailable message={t("common.notFound")} />;

  const ownBases = bases.filter((base) => base.centreId === centre.id);
  const ids = new Set(ownBases.map((base) => base.id));
  const own = snapshots.filter(({ basin }) => ids.has(basin.baseId));
  const details = [
    [t("common.status"), t(`centres.status.${centre.status}`)],
    [t("centres.region"), centre.region],
    [t("centres.manager"), centre.manager],
    [t("centres.email"), centre.email],
    [t("centres.phone"), centre.phone],
  ].filter(([, value]) => value);

  const handleDelete = () => {
    router.push("/centres");
    deleteCentre(centre.id);
    toast.success(t("centres.deleted"));
  };

  return (
    <>
      <PageHeader
        title={centre.name}
        lede={centre.description}
        actions={
          <>
            <CentreDialog centre={centre} trigger={<Button variant="outline"><Pencil /> {t("common.edit")}</Button>} />
            <Confirm
              trigger={<Button variant="outline" size="icon" aria-label={t("common.delete")}><Trash2 /></Button>}
              title={t("centres.deleteTitle", { name: centre.name })}
              body={t("centres.deleteBody")}
              action={t("common.delete")}
              onConfirm={handleDelete}
            />
          </>
        }
      />
      <dl className="mb-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium"><bdi>{value}</bdi></dd>
          </div>
        ))}
      </dl>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Panel
          title={t("centres.bases")}
          action={
            <BaseDialog
              centreId={centre.id}
              trigger={<Button size="sm" variant="outline"><Plus /> {t("centres.addBase")}</Button>}
            />
          }
        >
          {ownBases.length > 0 ? (
            <ul className="divide-y">
              {ownBases.map((base) => (
                <BaseRow key={base.id} base={base} count={own.filter(({ basin }) => basin.baseId === base.id).length} />
              ))}
            </ul>
          ) : (
            <EmptyState>{t("centres.noBases")}</EmptyState>
          )}
        </Panel>
        {own.length > 0 && (
          <Panel title={t("nav.basins")} hint={t("dashboard.tanksHint")}>
            <TankBoard snapshots={own} />
          </Panel>
        )}
      </div>
    </>
  );
}

function BaseRow({ base, count }: { base: Base; count: number }) {
  const { t } = usePreferences();
  const { deleteBase } = useFarmData();
  return (
    <li className="flex items-center gap-1 py-2 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{base.name}</p>
        <p className="text-sm text-muted-foreground">{base.location} · {t("nav.basins")} {count}</p>
      </div>
      <BaseDialog
        centreId={base.centreId} base={base}
        trigger={<Button variant="ghost" size="icon" aria-label={`${t("common.edit")} ${base.name}`}><Pencil /></Button>}
      />
      <Confirm
        trigger={<Button variant="ghost" size="icon" aria-label={`${t("common.delete")} ${base.name}`}><Trash2 /></Button>}
        title={t("centres.deleteTitle", { name: base.name })}
        body={t("centres.baseDeleteBody")}
        action={t("common.delete")}
        onConfirm={() => {
          deleteBase(base.id);
          toast.success(t("centres.baseDeleted"));
        }}
      />
    </li>
  );
}
