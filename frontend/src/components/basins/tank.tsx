import type { BasinSnapshot } from "@/domain/monitoring";
import { STATUS_STYLE } from "@/components/common/status";
import { cn } from "@/lib/utils";

/** A cross-section of the basin: water height is real, colour is the status. */
export function Tank({ snapshot, className }: { snapshot: BasinSnapshot; className?: string }) {
  const { basin, status, values } = snapshot;
  const fill = Math.min(100, Math.max(6, (values.waterLevel / basin.depth) * 100));
  const { icon: Icon, fill: color } = STATUS_STYLE[status];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative block h-16 overflow-hidden rounded-t-sm rounded-b-xl border-2 border-t-0 border-foreground/25 bg-muted",
        className
      )}
    >
      <span
        className={cn("absolute inset-0 origin-bottom transition-transform duration-700", color)}
        style={{ transform: `scaleY(${fill / 100})` }}
      />
      {status !== "normal" && (
        <Icon className="absolute start-1/2 bottom-2 size-5 -translate-x-1/2 text-card rtl:translate-x-1/2" />
      )}
    </span>
  );
}
