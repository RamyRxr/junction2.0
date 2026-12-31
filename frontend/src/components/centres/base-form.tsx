"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { TextField } from "@/components/common/field";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import type { Base } from "@/domain/types";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

interface BaseDialogProps {
  centreId: string;
  base?: Base;
  trigger: ReactNode;
}

export function BaseDialog({ centreId, base, trigger }: BaseDialogProps) {
  const { t } = usePreferences();
  const { saveBase } = useFarmData();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string>();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    if (!name) {
      setError(t("common.required"));
      return;
    }
    saveBase({
      id: base?.id ?? crypto.randomUUID(),
      centreId,
      name,
      location: String(form.get("location") ?? "").trim(),
    });
    toast.success(t("centres.baseSaved"));
    setIsOpen(false);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        setError(undefined);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent closeLabel={t("common.close")} aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{base?.name ?? t("centres.addBase")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <TextField name="name" label={t("centres.baseName")} defaultValue={base?.name} error={error} />
          <TextField name="location" label={t("centres.baseLocation")} defaultValue={base?.location} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>{t("common.cancel")}</Button>
            <Button type="submit">{t(base ? "common.save" : "centres.addBase")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
