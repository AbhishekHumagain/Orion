import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?:      string;
  helperText?: string;
  error?:      string;
  leftAddon?:  React.ReactNode;
  rightAddon?:  React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, helperText, error, leftAddon, rightAddon, className, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label htmlFor={inputId} className="label">
            {label}
            {props.required && <span className="ml-0.5 text-error">*</span>}
          </label>
        )}

        <div className="relative flex items-center">
          {leftAddon && (
            <span className="absolute left-3 text-slate-400 pointer-events-none">{leftAddon}</span>
          )}

          <input
            ref={ref}
            id={inputId}
            className={cn(
              "w-full h-9 rounded-lg border bg-white px-3 text-sm text-slate-800",
              "placeholder:text-slate-400 transition-colors duration-150",
              "focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent",
              "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-50",
              error
                ? "border-error focus:ring-error"
                : "border-slate-300 hover:border-slate-400",
              leftAddon  && "pl-9",
              rightAddon && "pr-9",
              className
            )}
            {...props}
          />

          {rightAddon && (
            <span className="absolute right-3 text-slate-400">{rightAddon}</span>
          )}
        </div>

        {(error || helperText) && (
          <p className={cn("text-xs", error ? "text-error" : "text-slate-500")}>
            {error ?? helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
