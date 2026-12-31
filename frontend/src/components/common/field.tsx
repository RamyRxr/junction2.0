"use client";

import { ChevronDown } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode;
}

export function Field({ label, hint, error, className, children }: FieldProps) {
  const id = useId();
  const message = error ?? hint;
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        "aria-describedby": message ? `${id}-message` : undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {message && (
        <p id={`${id}-message`} className={cn("text-sm", error ? "text-critical" : "text-muted-foreground")}>
          {message}
        </p>
      )}
    </div>
  );
}

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & Pick<FieldProps, "label" | "hint" | "error">;

export function TextField({ label, hint, error, className, ...input }: TextFieldProps) {
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {(aria) => <Input {...input} {...aria} />}
    </Field>
  );
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <span className={cn("relative block w-full", className)}>
      <select
        className="h-10 w-full appearance-none rounded-md border border-input bg-card ps-3 pe-10 text-base text-foreground md:text-sm"
        {...props}
      />
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute inset-y-0 end-3 my-auto size-4 text-muted-foreground" />
    </span>
  );
}

type SelectFieldProps = Omit<ComponentProps<"select">, "id"> & { label: string };

export function SelectField({ label, className, children, ...select }: SelectFieldProps) {
  return (
    <Field label={label} className={className}>
      {(aria) => (
        <Select {...select} {...aria}>
          {children}
        </Select>
      )}
    </Field>
  );
}
