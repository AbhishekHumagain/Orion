import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "bordered" | "flat";
  padding?:  "none" | "sm" | "md" | "lg";
}

const variantClasses = {
  default:  "bg-white shadow-card rounded-xl",
  bordered: "bg-white border border-surface-border rounded-xl",
  flat:     "bg-surface-subtle rounded-xl",
};

const paddingClasses = {
  none: "",
  sm:   "p-4",
  md:   "p-5",
  lg:   "p-6",
};

export function Card({ variant = "default", padding = "md", className, children, ...props }: CardProps) {
  return (
    <div className={cn(variantClasses[variant], paddingClasses[padding], className)} {...props}>
      {children}
    </div>
  );
}

Card.Header = function CardHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-4", className)} {...props}>
      {children}
    </div>
  );
};

Card.Title = function CardTitle({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn("text-base font-semibold text-slate-900", className)} {...props}>
      {children}
    </h3>
  );
};

Card.Footer = function CardFooter({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("mt-4 pt-4 border-t border-surface-border", className)} {...props}>
      {children}
    </div>
  );
};
