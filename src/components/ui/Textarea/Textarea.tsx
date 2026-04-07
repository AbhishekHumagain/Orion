import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?:      string;
  helperText?: string;
  error?:      string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, helperText, error, className, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label htmlFor={inputId} className="label">
            {label}
            {props.required && <span className="ml-0.5 text-error">*</span>}
          </label>
        )}

        <textarea
          ref={ref}
          id={inputId}
          rows={4}
          className={cn(
            "w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-800",
            "placeholder:text-slate-400 transition-colors duration-150 resize-y",
            "focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent",
            "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-50",
            error
              ? "border-error focus:ring-error"
              : "border-slate-300 hover:border-slate-400",
            className
          )}
          {...props}
        />

        {(error || helperText) && (
          <p className={cn("text-xs", error ? "text-error" : "text-slate-500")}>
            {error ?? helperText}
          </p>
        )}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";
