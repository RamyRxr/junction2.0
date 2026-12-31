import { cn } from "@/lib/utils";

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
}

/** One choice among a few, shown as adjacent buttons. */
export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-muted p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-9 rounded-md px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors -outline-offset-2",
            option.value === value ? "bg-card text-foreground shadow-xs" : "hover:text-foreground"
          )}
        >
          {option.label}
          {option.count !== undefined && <span className="ms-1.5 tabular opacity-75">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}
