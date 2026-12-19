import { cn } from "@/lib/utils";
import * as React from "react";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, style, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn("flex h-11 w-full rounded-xl border border-[var(--pk-line-strong)] bg-[var(--pk-card)] px-3 py-2 text-sm text-[var(--pk-ink)] placeholder:text-[var(--pk-ink-3)] outline-none transition-colors focus:border-[var(--pk-gold-dark)] focus:ring-2 focus:ring-[var(--pk-gold-dark)]/20 disabled:cursor-not-allowed disabled:opacity-50", className)}
        style={{
          background: 'var(--pk-card)',
          border: '1px solid var(--pk-line-strong)',
          borderRadius: 10,
          color: 'var(--pk-ink)',
          fontSize: 14,
          height: 44,
          padding: '0 14px',
          outline: 'none',
          width: '100%',
          boxSizing: 'border-box' as const,
          transition: 'border-color 0.2s',
          fontFamily: 'inherit',
          ...style,
        }}
        onFocus={e => (e.currentTarget.style.borderColor = 'var(--pk-gold-dark)')}
        onBlur={e => (e.currentTarget.style.borderColor = 'var(--pk-line-strong)')}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
