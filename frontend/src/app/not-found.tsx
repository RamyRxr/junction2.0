"use client";

import { Unavailable } from "@/components/common/unavailable";
import { usePreferences } from "@/providers/preferences";

export default function NotFound() {
  const { t } = usePreferences();
  return <Unavailable message={t("common.notFound")} />;
}
