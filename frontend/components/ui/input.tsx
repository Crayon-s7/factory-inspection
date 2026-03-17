import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] px-4 py-2 text-sm text-[var(--color-ink)] outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-[var(--color-muted-soft)] focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent-muted)]",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
