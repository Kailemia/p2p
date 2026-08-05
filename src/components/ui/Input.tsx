"use client";

import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

interface FieldWrapProps {
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
}

function FieldWrap({ label, hint, error, className, children }: FieldWrapProps & { children: React.ReactNode }) {
  return (
    <div className={className}>
      {label && <label className="p2-label">{label}</label>}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-faint">{hint}</p>
      ) : null}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, id, ...props }, ref) => (
    <FieldWrap label={label} hint={hint} error={error} className={className}>
      <input
        ref={ref}
        id={id}
        className={cn("p2-input", error && "border-danger focus:border-danger focus:ring-danger/30")}
        {...props}
      />
    </FieldWrap>
  )
);
Input.displayName = "Input";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, hint, error, id, ...props }, ref) => (
    <FieldWrap label={label} hint={hint} error={error} className={className}>
      <textarea
        ref={ref}
        id={id}
        className={cn("p2-input min-h-[90px] resize-y", error && "border-danger")}
        {...props}
      />
    </FieldWrap>
  )
);
Textarea.displayName = "Textarea";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, hint, error, id, options, ...props }, ref) => (
    <FieldWrap label={label} hint={hint} error={error} className={className}>
      <select ref={ref} id={id} className={cn("p2-input appearance-none", error && "border-danger")} {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldWrap>
  )
);
Select.displayName = "Select";
