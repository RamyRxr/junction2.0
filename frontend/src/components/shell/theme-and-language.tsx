"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/preferences";

export function ThemeAndLanguage({ className }: { className?: string }) {
  const { t, language, setLanguage, theme, setTheme } = usePreferences();
  const control =
    "inline-flex h-10 items-center justify-center rounded-md px-3 text-sm font-medium hover:bg-deep-raised";
  return (
    <div className={cn("flex items-center gap-1 text-deep-foreground", className)}>
      <button
        type="button"
        className={control}
        lang={language === "fr" ? "ar" : "fr"}
        onClick={() => setLanguage(language === "fr" ? "ar" : "fr")}
      >
        {t("nav.language")}
      </button>
      <button
        type="button"
        className={cn(control, "w-10 px-0")}
        aria-label={t(theme === "dark" ? "nav.theme.light" : "nav.theme.dark")}
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      >
        {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </button>
    </div>
  );
}
