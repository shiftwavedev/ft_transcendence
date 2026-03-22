import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  children: ReactNode;
  fullWidth?: boolean;
}

/**
 * Button component with multiple variants
 *
 * @example
 * ```tsx
 * <Button variant="primary" onClick={handleClick}>
 *   Click me
 * </Button>
 * ```
 */
export function Button({
  variant = 'primary',
  children,
  fullWidth = false,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const baseClasses =
    'px-4 py-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-game-base disabled:opacity-50 disabled:cursor-not-allowed';

  const variantClasses = {
    primary:
      'bg-game-accent text-game-on-accent hover:bg-[var(--color-accent-primary-hover)] focus:ring-game-accent disabled:hover:bg-game-accent',
    secondary:
      'bg-game-elevated text-game-primary hover:bg-[var(--color-border)] focus:ring-game-accent disabled:hover:bg-game-elevated',
    danger:
      'bg-game-danger text-game-base hover:bg-[var(--color-danger-hover)] focus:ring-game-danger disabled:hover:bg-game-danger',
  };

  const widthClass = fullWidth ? 'w-full' : '';

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant]} ${widthClass} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
