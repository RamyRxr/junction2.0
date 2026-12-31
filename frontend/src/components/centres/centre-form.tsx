"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { SelectField, TextField } from "@/components/common/field";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import type { Centre, CentreStatus } from "@/domain/types";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

const STATUSES: readonly CentreStatus[] = ["active", "maintenance", "construction"];
type Errors = Partial<Record<"name" | "region" | "email", string>>;

/** Creates a centre, or edits the one given. */
export function CentreDialog({ centre, trigger }: { centre?: Centre; trigger: ReactNode }) {
  const { t } = usePreferences();
  const { saveCentre } = useFarmData();
  const [isOpen, setIsOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const email = element.elements.namedItem("email") as HTMLInputElement;
    const found: Errors = {
      ...(!text("name") && { name: t("common.required") }),
      ...(!text("region") && { region: t("common.required") }),
      ...(!email.validity.valid && { email: t("centres.invalidEmail") }),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    saveCentre({
      id: centre?.id ?? crypto.randomUUID(),
      name: text("name"),
      region: text("region"),
      description: text("description"),
      manager: text("manager"),
      email: text("email"),
      phone: text("phone"),
      status: text("status") as CentreStatus,
    });
    toast.success(t("centres.saved"));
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
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent closeLabel={t("common.close")} aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{centre?.name ?? t("centres.new")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          <TextField name="name" label={t("centres.name")} defaultValue={centre?.name} error={errors.name} className="sm:col-span-2" />
          <TextField name="region" label={t("centres.region")} defaultValue={centre?.region} error={errors.region} />
          <SelectField name="status" label={t("common.status")} defaultValue={centre?.status}>
            {STATUSES.map((status) => <option key={status} value={status}>{t(`centres.status.${status}`)}</option>)}
          </SelectField>
          <TextField name="manager" label={t("centres.manager")} defaultValue={centre?.manager} className="sm:col-span-2" />
          <TextField name="email" type="email" label={t("centres.email")} defaultValue={centre?.email} error={errors.email} />
          <TextField name="phone" type="tel" label={t("centres.phone")} defaultValue={centre?.phone} dir="ltr" />
          <TextField name="description" label={t("centres.description")} defaultValue={centre?.description} className="sm:col-span-2" />
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>{t("common.cancel")}</Button>
            <Button type="submit">{t(centre ? "common.save" : "centres.create")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
