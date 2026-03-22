import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: 'default' | 'bordered' | 'elevated';
}

/**
 * Card component for content containers
 *
 * @example
 * ```tsx
 * <Card variant="elevated">
 *   <h2>Title</h2>
 *   <p>Content goes here</p>
 * </Card>
 * ```
 */
export function Card({ children, variant = 'default', className = '', ...props }: CardProps) {
  const baseClasses = 'rounded-lg p-6 bg-game-surface';

  const variantClasses = {
    default: '',
    bordered: 'border border-game-border',
    elevated: 'shadow-lg ring-1 ring-game-border',
  };

  return (
    <div className={`${baseClasses} ${variantClasses[variant]} ${className}`} {...props}>
      {children}
    </div>
  );
}
