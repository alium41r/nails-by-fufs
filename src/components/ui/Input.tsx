import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type = "text",
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      id,
      disabled,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref
  ) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
    const messageId = inputId && (error || helperText) ? `${inputId}-message` : undefined;

    return (
      <div className="w-full flex flex-col gap-1.5 text-left">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-foreground"
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-4 flex items-center pointer-events-none text-muted-foreground">
              {leftIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            type={type}
            disabled={disabled}
            aria-invalid={ariaInvalid ?? Boolean(error)}
            aria-describedby={[describedBy, messageId].filter(Boolean).join(" ") || undefined}
            className={cn(
              "w-full h-12 px-4 rounded-xl bg-surface text-foreground placeholder:text-muted-foreground/75 text-base sm:text-sm",
              "border border-border transition-colors duration-150",
              "hover:border-foreground/30 focus-visible:outline-none focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/15",
              "disabled:bg-surface-subtle disabled:text-muted-foreground disabled:cursor-not-allowed",
              leftIcon && "pl-11",
              rightIcon && "pr-11",
              error && "border-danger focus-visible:border-danger focus-visible:ring-danger/15",
              className
            )}
            {...props}
          />

          {rightIcon && (
            <div className="absolute right-4 flex items-center text-muted-foreground">
              {rightIcon}
            </div>
          )}
        </div>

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

Input.displayName = "Input";
