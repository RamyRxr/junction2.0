import Link from "next/link";
import { Button } from "@/components/ui/button";
import { usePreferences } from "@/providers/preferences";

export function Unavailable({ message }: { message: string }) {
  const { t } = usePreferences();
  return (
    <div className="grid min-h-[50dvh] place-content-center justify-items-center gap-4 text-center">
      <p className="max-w-sm text-lg">{message}</p>
      <Button asChild>
        <Link href="/">{t("common.home")}</Link>
      </Button>
    </div>
  );
}
