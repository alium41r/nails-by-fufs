import React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      id,
      disabled,
      rows = 4,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref
  ) => {
    const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
    const messageId = textareaId && (error || helperText) ? `${textareaId}-message` : undefined;

    return (
      <div className="w-full flex flex-col gap-1.5 text-left">
        {label && (
          <label
            htmlFor={textareaId}
            className="text-sm font-medium text-foreground"
          >
            {label}
          </label>
        )}

        <textarea
          id={textareaId}
          ref={ref}
          rows={rows}
          disabled={disabled}
          aria-invalid={ariaInvalid ?? Boolean(error)}
          aria-describedby={[describedBy, messageId].filter(Boolean).join(" ") || undefined}
          className={cn(
            "w-full px-4 py-3 rounded-xl bg-surface text-foreground placeholder:text-muted-foreground/75 text-base sm:text-sm leading-relaxed",
            "border border-border transition-colors duration-150 resize-y",
            "hover:border-foreground/30 focus-visible:outline-none focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/15",
            "disabled:bg-surface-subtle disabled:text-muted-foreground disabled:cursor-not-allowed",
            error && "border-danger focus-visible:border-danger focus-visible:ring-danger/15",
            className
          )}
          {...props}
        />

        {error && (
          <p id={messageId} className="text-sm text-danger mt-0.5">{error}</p>
        )}
        {!error && helperText && (
          <p id={messageId} className="text-sm text-muted-foreground mt-0.5">{helperText}</p>
        )}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";
