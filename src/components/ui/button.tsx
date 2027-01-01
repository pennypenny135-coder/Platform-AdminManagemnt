import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/60",
  {
    variants: {
      variant: {
        default: "bg-slate-800 text-white hover:bg-slate-700 shadow-sm",
        outline: "border border-slate-300/80 bg-white/80 text-slate-700 hover:bg-white",
        ghost: "text-slate-600 hover:bg-slate-900/5",
        sage: "bg-[#6E8F74] text-white hover:bg-[#5F8065] shadow-sm",
        blue: "bg-[#6B8BA4] text-white hover:bg-[#5B7A93] shadow-sm",
        coral: "bg-[#D9817A] text-white hover:bg-[#C97067] shadow-sm",
        soft: "bg-[#F1E7C9] text-[#6B5A22] hover:bg-[#EBDDB2]",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 px-3 text-xs",
        icon: "h-8 w-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = "Button";

export { buttonVariants };
