import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      tone: {
        sage: "bg-[#E3EDE4] text-[#4B6B50]",
        blue: "bg-[#E1EAF2] text-[#3F5D76]",
        orange: "bg-[#F6E3D6] text-[#9A5A34]",
        coral: "bg-[#F6DEDB] text-[#A4514A]",
        yellow: "bg-[#F7EFCF] text-[#7A6420]",
        slate: "bg-slate-100 text-slate-600",
      },
    },
    defaultVariants: { tone: "slate" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
