interface AlertProps {
  children: React.ReactNode;
  variant?: 'error' | 'success';
  className?: string;
}

/**
 * Accessible alert component for form feedback messages.
 * Uses role="alert" + aria-live="assertive" so screen readers announce it immediately.
 */
export function Alert({ children, variant = 'error', className = '' }: AlertProps) {
  const variantClass =
    variant === 'success'
      ? 'bg-game-success/10 border border-game-success/30 text-game-success'
      : 'bg-game-danger/10 border border-game-danger/30 text-game-danger';

  return (
    <div
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className={`p-3 rounded-md text-sm ${variantClass} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
