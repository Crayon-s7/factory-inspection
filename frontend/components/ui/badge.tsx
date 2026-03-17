import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] transition-all duration-200",
  {
    variants: {
      variant: {
        neutral:
          "border-[var(--color-border)] bg-[var(--color-surface-strong)] text-[var(--color-muted)]",
        success:
          "border-[var(--color-signal)]/40 bg-[var(--color-signal-muted)] text-[var(--color-signal)] shadow-[0_0_12px_rgba(5,156,141,0.15)]",
        warning:
          "border-[var(--color-warning)]/40 bg-[var(--color-warning-muted)] text-[var(--color-warning)]",
        accent:
          "border-[var(--color-accent)]/40 bg-[var(--color-accent-muted)] text-[var(--color-accent-deep)] shadow-[0_0_12px_rgba(200,90,40,0.15)]",
        danger:
          "border-[var(--color-danger)]/40 bg-[var(--color-danger-muted)] text-[var(--color-danger)] shadow-[0_0_12px_rgba(201,65,43,0.15)]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge };
