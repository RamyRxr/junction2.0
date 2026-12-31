"use client";

import { Button } from "@/components/ui/button";
import { usePreferences } from "@/providers/preferences";

export default function AppError({ reset }: { reset: () => void }) {
  const { t } = usePreferences();
  return (
    <div role="alert" className="grid min-h-[50dvh] place-content-center justify-items-center gap-4 text-center">
      <p className="text-lg">{t("common.error")}</p>
      <Button onClick={reset}>{t("common.retry")}</Button>
    </div>
  );
}
