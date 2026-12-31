/** The wave mark from the original project logo. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 124 125" fill="currentColor" className={className} aria-hidden="true">
      <path d="M3.67 40.788C37.136 13.528 69.155 37.748 71.211 67.562 72.008 79.124 93.116 80.949 93.116 67.562 93.116 12.8 26.184-4.237 3.67 40.788Z" />
      <path d="M29.226 9.149C74.862 1.176 98.611 29.31 100.418 67.562 100.935 78.515 123.54 79.124 123.54 67.562 125.422 25.395 85.814-19.449 29.226 9.149Z" />
      <path d="M42.613 67.562C42.613 78.515 62.692 79.124 62.692 67.562 62.692 54.785 51.74 37.139 29.835 36.134 15.84 36.134 5.935 44.906 1.845 56.61-4.754 75.494 6.634 100.939 31.052 99.812H108.936L119.889 82.949H34.703C22.533 82.949 19.051 69.997 22.533 63.303 26.831 55.043 42.613 55.152 42.613 67.562Z" />
      <path d="M17.057 105.896H104.677C104.677 105.896 94.333 124.759 60.867 124.759 27.401 124.759 17.057 105.896 17.057 105.896Z" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-3 text-deep-foreground">
      <LogoMark className="size-8 text-aqua" />
      <span className="text-lg font-semibold">Aqua Farm</span>
    </span>
  );
}
