import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { AlertCircle } from 'lucide-react';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  helperText?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  id,
  label,
  required = false,
  optional = false,
  helperText,
  error,
  children,
  className = '',
}: FormFieldProps) {
  const helperId = helperText ? `${id}-helper` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-[0.875rem] font-medium text-[#242323]"
        >
          {label}
          {required && (
            <span className="ml-1 text-[#702B3A]" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {optional && !required && (
          <span className="text-[0.75rem] text-[#706C68]">Optional</span>
        )}
      </div>

      {children}

      {helperText && !error && (
        <p id={helperId} className="text-[0.8125rem] text-[#706C68] leading-snug">
          {helperText}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1.5 text-[0.8125rem] text-[#B33A3A] leading-snug"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

const INPUT_BASE =
  'w-full rounded-[5px] bg-white px-3.5 py-2.5 text-[0.9375rem] text-[#242323] placeholder:text-[#706C68]/70 border transition-colors duration-150 focus:outline-none focus:border-[#702B3A] focus:ring-2 focus:ring-[#702B3A]/20 disabled:bg-[#E8E1D6]/50 disabled:cursor-not-allowed';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function Input({ hasError = false, className = '', ...rest }: InputProps) {
  return (
    <input
      aria-invalid={hasError || undefined}
      className={`${INPUT_BASE} min-h-[44px] ${
        hasError ? 'border-[#B33A3A]' : 'border-[#DED8CE]'
      } ${className}`}
      {...rest}
    />
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export function Textarea({
  hasError = false,
  className = '',
  rows = 5,
  ...rest
}: TextareaProps) {
  return (
    <textarea
      rows={rows}
      aria-invalid={hasError || undefined}
      className={`${INPUT_BASE} leading-relaxed ${
        hasError ? 'border-[#B33A3A]' : 'border-[#DED8CE]'
      } ${className}`}
      {...rest}
    />
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export function Select({ hasError = false, className = '', children, ...rest }: SelectProps) {
  return (
    <select
      aria-invalid={hasError || undefined}
      className={`${INPUT_BASE} min-h-[44px] ${
        hasError ? 'border-[#B33A3A]' : 'border-[#DED8CE]'
      } ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
}
