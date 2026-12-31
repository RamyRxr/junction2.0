import { CircleAlert, CircleCheck, TriangleAlert, WifiOff, type LucideIcon } from "lucide-react";
import type { BasinStatus } from "@/domain/types";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/preferences";

export const STATUS_STYLE: Record<
  BasinStatus,
  { icon: LucideIcon; text: string; fill: string; soft: string }
> = {
  normal: { icon: CircleCheck, text: "text-normal", fill: "bg-normal", soft: "bg-normal/12" },
  warning: { icon: TriangleAlert, text: "text-warning", fill: "bg-warning", soft: "bg-warning/12" },
  critical: { icon: CircleAlert, text: "text-critical", fill: "bg-critical", soft: "bg-critical/10" },
  offline: { icon: WifiOff, text: "text-offline", fill: "bg-offline", soft: "bg-offline/15" },
};

export function StatusLabel({ status, className }: { status: BasinStatus; className?: string }) {
  const { t } = usePreferences();
  const { icon: Icon, text } = STATUS_STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap", text, className)}>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {t(`status.${status}`)}
    </span>
  );
}
