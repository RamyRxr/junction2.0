import { PARAMETER_META } from "@/domain/quality";
import type { Level, Parameter, Threshold } from "@/domain/types";
import { STATUS_STYLE } from "@/components/common/status";
import { cn } from "@/lib/utils";

interface RangeGaugeProps {
  parameter: Parameter;
  value: number;
  level: Level;
  threshold: Threshold;
}

/** Shows where a value sits compared with its optimal band. */
export function RangeGauge({ parameter, value, level, threshold }: RangeGaugeProps) {
  const [min, max] = PARAMETER_META[parameter].scale;
  const position = (point: number) =>
    Math.min(100, Math.max(0, ((point - min) / (max - min)) * 100));
  const start = position(threshold.optimalMin ?? min);
  const end = position(threshold.optimalMax ?? max);
  return (
    <div className="relative h-2 rounded-full bg-muted" aria-hidden="true">
      <span
        className="absolute inset-y-0 rounded-full bg-normal/35"
        style={{ insetInlineStart: `${start}%`, width: `${end - start}%` }}
      />
      <span
        className={cn("absolute -top-1 h-4 w-1 rounded-full ring-2 ring-card", STATUS_STYLE[level].fill)}
        style={{ insetInlineStart: `calc(${position(value)}% - 2px)` }}
      />
    </div>
  );
}
