import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  fullWidth?: boolean;
}

/**
 * Input component with label and error handling
 *
 * @example
 * ```tsx
 * <Input
 *   label="Email"
 *   type="email"
 *   value={email}
 *   onChange={(e) => setEmail(e.target.value)}
 *   error={errors.email}
 * />
 * ```
 */
export function Input({
  label,
  error,
  fullWidth = false,
  className = '',
  id,
  ...props
}: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  const errorId = `${inputId}-error`;
  const widthClass = fullWidth ? 'w-full' : '';

  const inputClasses = `
    px-3 py-2 border rounded-lg
    bg-game-elevated text-game-primary placeholder:text-game-muted
    focus:outline-none focus:ring-2 focus:ring-game-accent focus:border-transparent
    disabled:opacity-50 disabled:cursor-not-allowed
    ${error ? 'border-game-danger' : 'border-game-border'}
    ${widthClass}
    ${className}
  `.trim();

  return (
    <div className={widthClass}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-game-primary mb-1">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={inputClasses}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-game-danger">
          {error}
        </p>
      )}
    </div>
  );
}
