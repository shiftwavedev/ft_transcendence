import type { InputHTMLAttributes } from 'react';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  error?: string;
}

/**
 * Checkbox component with label and error handling
 *
 * @example
 * ```tsx
 * <Checkbox
 *   label="I accept the privacy policy"
 *   checked={accepted}
 *   onChange={(e) => setAccepted(e.target.checked)}
 *   error={errors.consent}
 * />
 * ```
 */
export function Checkbox({ label, error, className = '', id, ...props }: CheckboxProps) {
  const checkboxId = id || label.toLowerCase().replace(/\s+/g, '-');

  return (
    <div>
      <div className="flex items-start">
        <input
          type="checkbox"
          id={checkboxId}
          className={`
            h-4 w-4 mt-0.5 rounded border-gray-300 text-blue-600
            focus:ring-2 focus:ring-blue-500 focus:ring-offset-0
            disabled:cursor-not-allowed disabled:opacity-50
            ${error ? 'border-red-500' : ''}
            ${className}
          `.trim()}
          {...props}
        />
        <label htmlFor={checkboxId} className="ml-2 text-sm text-gray-700 cursor-pointer">
          {label}
        </label>
      </div>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}
