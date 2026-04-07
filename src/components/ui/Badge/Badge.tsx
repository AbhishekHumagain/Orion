import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

export type BadgeVariant = "default" | "primary" | "secondary" | "success" | "warning" | "error" | "info";
export type BadgeSize    = "sm" | "md";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?:    BadgeSize;
  dot?:     boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  default:   "bg-slate-100 text-slate-700",
  primary:   "bg-primary-100 text-primary-700",
  secondary: "bg-secondary-100 text-secondary-700",
  success:   "bg-green-100 text-green-700",
  warning:   "bg-yellow-100 text-yellow-700",
  error:     "bg-red-100 text-red-700",
  info:      "bg-blue-100 text-blue-700",
};

const dotColors: Record<BadgeVariant, string> = {
  default:   "bg-slate-500",
  primary:   "bg-primary-500",
  secondary: "bg-secondary-500",
  success:   "bg-green-500",
  warning:   "bg-yellow-500",
  error:     "bg-red-500",
  info:      "bg-blue-500",
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: "text-2xs px-1.5 py-0.5",
  md: "text-xs px-2 py-0.5",
};

export function Badge({ variant = "default", size = "md", dot, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-medium rounded-full",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {dot && <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", dotColors[variant])} />}
      {children}
    </span>
  );
}
