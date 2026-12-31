"use client";

import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { SelectField, TextField } from "@/components/common/field";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import type { WaterType } from "@/domain/types";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

const WATER_TYPES: readonly WaterType[] = ["freshwater", "brackish", "saltwater"];
type Errors = Partial<Record<"name" | "species" | "volume" | "depth", string>>;

export function NewBasinDialog() {
  const { t } = usePreferences();
  const { bases, saveBasin } = useFarmData();
  const [isOpen, setIsOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const volume = Number(text("volume"));
    const depth = Number(text("depth"));
    const found: Errors = {
      ...(!text("name") && { name: t("common.required") }),
      ...(!text("species") && { species: t("common.required") }),
      ...(!(volume > 0) && { volume: t("basins.positive") }),
      ...(!(depth > 0) && { depth: t("basins.positive") }),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    saveBasin({
      id: crypto.randomUUID(),
      baseId: text("baseId"),
      name: text("name"),
      type: text("type") as WaterType,
      species: text("species"),
      volume,
      depth,
    });
    toast.success(t("basins.created", { name: text("name") }));
    setIsOpen(false);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        setErrors({});
      }}
    >
      <DialogTrigger asChild>
        <Button disabled={bases.length === 0}>
          <Plus /> {t("basins.new")}
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel={t("common.close")} aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t("basins.new")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          <TextField name="name" label={t("basins.name")} error={errors.name} className="sm:col-span-2" />
          <SelectField name="baseId" label={t("common.base")}>
            {bases.map((base) => <option key={base.id} value={base.id}>{base.name}</option>)}
          </SelectField>
          <SelectField name="type" label={t("basins.type")}>
            {WATER_TYPES.map((type) => <option key={type} value={type}>{t(`water.${type}`)}</option>)}
          </SelectField>
          <TextField name="species" label={t("basins.species")} error={errors.species} className="sm:col-span-2" />
          <TextField name="volume" type="number" min="0" step="any" inputMode="decimal" label={t("basins.volume")} error={errors.volume} />
          <TextField name="depth" type="number" min="0" step="any" inputMode="decimal" label={t("basins.depth")} error={errors.depth} />
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>{t("common.cancel")}</Button>
            <Button type="submit">{t("basins.create")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
