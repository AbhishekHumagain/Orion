import { cn } from "@/lib/utils";

type ProgressBarSize = "xs" | "sm" | "md";
type ProgressBarColor = "primary" | "secondary" | "success" | "warning" | "error";

interface ProgressBarProps {
  value:      number;  // 0–100
  size?:      ProgressBarSize;
  color?:     ProgressBarColor;
  showLabel?: boolean;
  label?:     string;
  className?: string;
}

const sizeClasses: Record<ProgressBarSize, string> = {
  xs: "h-1",
  sm: "h-1.5",
  md: "h-2.5",
};

const fillColors: Record<ProgressBarColor, string> = {
  primary:   "bg-primary-600",
  secondary: "bg-secondary-600",
  success:   "bg-success",
  warning:   "bg-warning",
  error:     "bg-error",
};

export function ProgressBar({
  value,
  size = "sm",
  color = "primary",
  showLabel = false,
  label,
  className,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div className={cn("w-full", className)}>
      {(showLabel || label) && (
        <div className="flex items-center justify-between mb-1">
          <span className="caption">{label ?? "Progress"}</span>
          {showLabel && <span className="caption font-medium">{clamped}%</span>}
        </div>
      )}
      <div className={cn("w-full bg-slate-200 rounded-full overflow-hidden", sizeClasses[size])}>
        <div
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
          className={cn("h-full rounded-full transition-all duration-300", fillColors[color])}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
