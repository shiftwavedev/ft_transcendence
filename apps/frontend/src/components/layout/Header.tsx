import type { ReactNode } from 'react';

interface HeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  className?: string;
  children?: ReactNode;
}

const SIZE_CLASSES = {
  1: 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold',
  2: 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold',
  3: 'text-xl sm:text-2xl md:text-3xl lg:text-4xl font-semibold',
  4: 'text-lg sm:text-xl md:text-2xl lg:text-3xl font-semibold',
  5: 'text-base sm:text-lg md:text-xl lg:text-2xl font-semibold',
  6: 'text-sm sm:text-base md:text-lg lg:text-xl font-semibold',
} as const;

/**
 * Reusable header component with configurable heading level
 */
export function Header({
  title,
  subtitle,
  level = 1,
  className = '',
  headingClassName = '',
  children,
}: HeaderProps & { headingClassName?: string }) {
  const sizeClass = SIZE_CLASSES[level];

  const renderHeading = () => {
    const headingClass = `${sizeClass} text-game-primary font-display ${headingClassName}`.trim();
    switch (level) {
      case 1:
        return <h1 className={headingClass}>{title}</h1>;
      case 2:
        return <h2 className={headingClass}>{title}</h2>;
      case 3:
        return <h3 className={headingClass}>{title}</h3>;
      case 4:
        return <h4 className={headingClass}>{title}</h4>;
      case 5:
        return <h5 className={headingClass}>{title}</h5>;
      case 6:
        return <h6 className={headingClass}>{title}</h6>;
      default:
        return <h1 className={headingClass}>{title}</h1>;
    }
  };

  if (subtitle || children) {
    return (
      <div className={`flex flex-col items-center w-full px-4 text-center ${className}`.trim()}>
        {renderHeading()}
        {subtitle && (
          <p className="mt-2 text-sm sm:text-base md:text-lg text-game-secondary">{subtitle}</p>
        )}
        {children}
      </div>
    );
  }

  return <div className={`w-full px-4 text-center ${className}`.trim()}>{renderHeading()}</div>;
}
