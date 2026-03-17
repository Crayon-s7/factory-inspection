import * as React from "react";

import { cn } from "@/lib/utils";

const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "flex h-11 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] px-4 py-2 text-sm text-[var(--color-ink)] outline-none transition-[border-color,box-shadow] duration-200 focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent-muted)]",
        className,
      )}
      {...props}
    />
  ),
);
Select.displayName = "Select";

export { Select };
