"use client";

import { Toaster } from "sonner";
import { usePreferences } from "@/providers/preferences";

export function AppToaster() {
  const { theme, language } = usePreferences();
  return (
    <Toaster theme={theme} dir={language === "ar" ? "rtl" : "ltr"} position="top-center" />
  );
}
