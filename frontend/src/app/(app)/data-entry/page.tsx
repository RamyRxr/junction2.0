"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Field, SelectField, TextField } from "@/components/common/field";
import { EmptyState, PageHeader, Panel } from "@/components/common/page";
import { Unavailable } from "@/components/common/unavailable";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { canRecordReadings } from "@/domain/monitoring";
import { PARAMETER_META } from "@/domain/quality";
import { PARAMETERS, type Parameter, type Values } from "@/domain/types";
import { useCurrentUser } from "@/providers/auth";
import { useFarmData } from "@/providers/farm-data";
import { isolate, usePreferences } from "@/providers/preferences";

const MAX_RECENT = 8;
type Errors = Partial<Record<Parameter, string>>;

export default function DataEntryPage() {
  const { t } = usePreferences();
  const user = useCurrentUser();
  if (!canRecordReadings(user)) return <Unavailable message={t("common.readOnly")} />;
  return (
    <>
      <PageHeader title={t("nav.entry")} lede={t("entry.lede")} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Suspense>
          <EntryForm />
        </Suspense>
        <RecentReadings />
      </div>
    </>
  );
}

function EntryForm() {
  const { t, format } = usePreferences();
  const user = useCurrentUser();
  const { basins, bases, recordReading } = useFarmData();
  const requested = useSearchParams().get("basin");
  const [basinId, setBasinId] = useState(
    basins.some(({ id }) => id === requested) ? (requested as string) : (basins[0]?.id ?? "")
  );
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const rangeHint = (parameter: Parameter) => {
    const [min, max] = PARAMETER_META[parameter].plausible;
    return t("entry.range", { min: format.number(min), max: format.number(max) });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const entries = PARAMETERS.map((parameter) => {
      const input = element.elements.namedItem(parameter) as HTMLInputElement;
      return { parameter, value: input.valueAsNumber, isBroken: input.validity.badInput };
    });
    const found: Errors = Object.fromEntries(
      entries
        .filter(({ parameter, value, isBroken }) => {
          const [min, max] = PARAMETER_META[parameter].plausible;
          return isBroken || value < min || value > max;
        })
        .map(({ parameter }) => [parameter, rangeHint(parameter)])
    );
    const filled = entries.filter(({ value }) => !Number.isNaN(value));
    const hasErrors = Object.keys(found).length > 0;
    setErrors(found);
    setFormError(!hasErrors && filled.length === 0 ? t("entry.empty") : null);
    const basin = basins.find(({ id }) => id === basinId);
    if (hasErrors || filled.length === 0 || !basin) return;

    recordReading({
      basinId: basin.id,
      values: Object.fromEntries(filled.map(({ parameter, value }) => [parameter, value])) as Partial<Values>,
      notes: String(form.get("notes") ?? "").trim(),
      author: `${user.firstName} ${user.lastName}`,
    });
    element.reset();
    toast.success(t("entry.saved", { name: basin.name }));
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Panel>
        <SelectField
          label={t("common.basin")} className="mb-6 max-w-sm"
          value={basinId} onChange={(event) => setBasinId(event.target.value)}
        >
          {bases.map((base) => (
            <optgroup key={base.id} label={base.name}>
              {basins.filter((basin) => basin.baseId === base.id).map((basin) => (
                <option key={basin.id} value={basin.id}>{basin.name}</option>
              ))}
            </optgroup>
          ))}
        </SelectField>
        <fieldset>
          <legend className="mb-3 font-semibold">{t("entry.values")}</legend>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {PARAMETERS.map((parameter) => {
              const { unit } = PARAMETER_META[parameter];
              return (
                <TextField
                  key={parameter} name={parameter} type="number" step="any" inputMode="decimal"
                  label={`${t(`param.${parameter}`)}${unit ? ` (${isolate(unit)})` : ""}`}
                  error={errors[parameter]}
                />
              );
            })}
          </div>
        </fieldset>
        <Field label={t("entry.notes")} hint={t("entry.notesHint")} className="mt-5">
          {(aria) => <Textarea {...aria} name="notes" maxLength={500} />}
        </Field>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Button type="submit" size="lg">{t("entry.save")}</Button>
          {formError && <p role="alert" className="text-sm font-medium text-critical">{formError}</p>}
        </div>
      </Panel>
    </form>
  );
}

function RecentReadings() {
  const { t, format } = usePreferences();
  const { readings, basins, now } = useFarmData();
  const recent = readings
    .flatMap((reading) => {
      const basin = basins.find(({ id }) => id === reading.basinId);
      return basin ? [{ reading, basin }] : [];
    })
    .slice(0, MAX_RECENT);
  return (
    <Panel title={t("entry.recent")}>
      {recent.length === 0 ? (
        <EmptyState>{t("entry.recentEmpty")}</EmptyState>
      ) : (
        <ul className="divide-y">
          {recent.map(({ reading, basin }) => (
            <li key={reading.id} className="py-3 text-sm first:pt-0 last:pb-0">
              <p className="flex justify-between gap-3">
                <span className="font-medium">{basin.name}</span>
                <span className="text-muted-foreground">{format.ago(reading.at, now)}</span>
              </p>
              <p className="mt-1 text-muted-foreground">
                {PARAMETERS.filter((parameter) => reading.values[parameter] !== undefined)
                  .map((parameter) => `${t(`param.${parameter}`)} ${format.value(parameter, reading.values[parameter] as number)}`)
                  .join(" · ")}
              </p>
              {reading.notes && <p className="mt-1 break-words">{reading.notes}</p>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
