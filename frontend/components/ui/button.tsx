import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "btn-shine inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-300 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--color-foreground)] text-white shadow-[var(--shadow)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-lg)] active:translate-y-0",
        accent:
          "bg-[var(--color-accent)] text-white shadow-[var(--shadow-accent)] hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_8px_32px_rgba(200,90,40,0.3)] active:translate-y-0",
        outline:
          "border border-[var(--color-border-strong)] bg-[var(--color-surface-strong)] text-[var(--color-ink)] hover:border-[var(--color-accent)]/50 hover:bg-[var(--color-surface-elevated)] hover:shadow-[var(--shadow-md)]",
        ghost: "text-[var(--color-muted)] hover:bg-[var(--color-accent-muted)] hover:text-[var(--color-accent-deep)]",
        danger:
          "bg-[var(--color-danger)] text-white shadow-[var(--shadow-danger)] hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0",
      },
      size: {
        default: "h-11 px-5 text-sm",
        sm: "h-9 px-4 text-sm",
        lg: "h-12 px-6 text-base",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
