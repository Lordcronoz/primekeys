import { cn } from "@/lib/utils";
import * as React from "react";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, style, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn("flex h-11 w-full rounded-xl border border-[#c9c0ab] bg-white px-3 py-2 text-sm text-[#171512] placeholder:text-[#6f6a61] outline-none transition-colors focus:border-[#8a6d14] focus:ring-2 focus:ring-[#8a6d14]/20 disabled:cursor-not-allowed disabled:opacity-50", className)}
        style={{
          background: '#ffffff',
          border: '1px solid #c9c0ab',
          borderRadius: 10,
          color: '#171512',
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
        onFocus={e => (e.currentTarget.style.borderColor = '#8a6d14')}
        onBlur={e => (e.currentTarget.style.borderColor = '#c9c0ab')}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
