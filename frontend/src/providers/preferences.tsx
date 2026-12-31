"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { PARAMETER_META } from "@/domain/quality";
import type { Parameter } from "@/domain/types";
import { ar } from "@/i18n/ar";
import { fr, type MessageKey, type Messages } from "@/i18n/fr";
import { usePersistentState } from "@/lib/use-persistent-state";

export type Language = "fr" | "ar";
export type Theme = "light" | "dark";
export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

const MESSAGES: Record<Language, Messages> = { fr, ar };
const LOCALES: Record<Language, string> = { fr: "fr-DZ", ar: "ar-DZ-u-nu-latn" };

const isLanguage = (value: unknown): value is Language => value === "fr" || value === "ar";
const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";

/** Unicode isolates: without them Arabic text shows "°C" as "C°" and "3,5 mg/L" as "mg/L 3,5". */
export const isolate = (text: string): string => `\u2066${text}\u2069`;

interface Formatters {
  number: (value: number, decimals?: number) => string;
  /** A number with its unit, kept in reading order inside Arabic text. */
  quantity: (value: number, symbol: string, decimals?: number) => string;
  value: (parameter: Parameter, value: number) => string;
  time: (at: number) => string;
  date: (at: number) => string;
  dateTime: (at: number) => string;
  ago: (at: number, now: number) => string;
  duration: (ms: number) => string;
}

function createFormatters(language: Language): Formatters {
  const locale = LOCALES[language];
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hour12: false });
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
  const dateTime = new Intl.DateTimeFormat(locale, {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  });
  const number = (value: number, decimals = 0) =>
    value.toLocaleString(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  const unit = (value: number, name: "minute" | "hour" | "day") =>
    value.toLocaleString(locale, { style: "unit", unit: name, unitDisplay: "short" });

  const quantity = (value: number, symbol: string, decimals = 0) =>
    isolate(symbol ? `${number(value, decimals)}\u00a0${symbol}` : number(value, decimals));

  return {
    number,
    quantity,
    value: (parameter, value) => {
      const { decimals, unit: symbol } = PARAMETER_META[parameter];
      return quantity(value, symbol, decimals);
    },
    time: (at) => time.format(at),
    date: (at) => date.format(at),
    dateTime: (at) => dateTime.format(at),
    ago: (at, now) => {
      const minutes = Math.round((at - now) / 60_000);
      if (minutes === 0) return relative.format(0, "second");
      if (Math.abs(minutes) < 60) return relative.format(minutes, "minute");
      if (Math.abs(minutes) < 1440) return relative.format(Math.round(minutes / 60), "hour");
      return relative.format(Math.round(minutes / 1440), "day");
    },
    duration: (ms) => {
      const hours = ms / 3_600_000;
      if (hours < 1) return unit(Math.round(hours * 60), "minute");
      return hours < 48 ? unit(Math.round(hours), "hour") : unit(Math.round(hours / 24), "day");
    },
  };
}

interface Preferences {
  language: Language;
  setLanguage: (language: Language) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  t: Translate;
  format: Formatters;
}

const PreferencesContext = createContext<Preferences | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = usePersistentState<Language>("language", "fr", isLanguage);
  const [theme, setTheme] = usePersistentState<Theme>(
    "theme",
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
    isTheme
  );

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const value = useMemo<Preferences>(() => {
    const messages = MESSAGES[language];
    return {
      language,
      setLanguage,
      theme,
      setTheme,
      t: (key, vars = {}) =>
        messages[key].replace(/\{(\w+)\}/g, (match, name: string) =>
          name in vars ? String(vars[name]) : match
        ),
      format: createFormatters(language),
    };
  }, [language, setLanguage, theme, setTheme]);

  return <PreferencesContext value={value}>{children}</PreferencesContext>;
}

export function usePreferences(): Preferences {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error("usePreferences must be used within PreferencesProvider");
  return context;
}
