"use client";

import Link from "next/link";
import { Tank } from "@/components/basins/tank";
import { sortByUrgency, type BasinSnapshot } from "@/domain/monitoring";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

/** Basins laid out by base, the way operators walk past them. */
export function TankBoard({ snapshots }: { snapshots: readonly BasinSnapshot[] }) {
  const { t } = usePreferences();
  const { bases } = useFarmData();
  const groups = bases
    .map((base) => ({
      base,
      tanks: sortByUrgency(snapshots.filter(({ basin }) => basin.baseId === base.id)),
    }))
    .filter(({ tanks }) => tanks.length > 0);

  return (
    <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
      {groups.map(({ base, tanks }) => (
        <div key={base.id}>
          <h3 className="mb-2 text-sm">
            <span className="font-medium">{base.name}</span>{" "}
            <span className="text-muted-foreground">{base.location}</span>
          </h3>
          <ul className="grid grid-cols-3 gap-2">
            {tanks.map((snapshot) => (
              <li key={snapshot.basin.id}>
                <Link
                  href={`/basins/${snapshot.basin.id}`}
                  className="group block rounded-lg text-center text-sm"
                  aria-label={`${snapshot.basin.name}, ${t(`status.${snapshot.status}`)}`}
                >
                  <Tank snapshot={snapshot} className="transition-colors group-hover:border-foreground/60" />
                  <span className="mt-1 block truncate group-hover:underline">{snapshot.basin.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
