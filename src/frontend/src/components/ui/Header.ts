import { createElement, type ComponentProps } from '../utils';

export interface HeaderProps extends ComponentProps {
  title: string;
  subtitle?: string;
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  className?: string;
}

export function Header({
  title,
  subtitle,
  level = 1,
  className = '',
  ...props
}: HeaderProps): HTMLElement {
  const sizeClasses = {
    1: 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold',
    2: 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold',
    3: 'text-xl sm:text-2xl md:text-3xl lg:text-4xl font-semibold',
    4: 'text-lg sm:text-xl md:text-2xl lg:text-3xl font-semibold',
    5: 'text-base sm:text-lg md:text-xl lg:text-2xl font-semibold',
    6: 'text-sm sm:text-base md:text-lg lg:text-xl font-semibold',
  };

  const header = createElement(
    `h${level}`,
    {
      className: `${sizeClasses[level]} text-gray-700 ${className}`.trim(),
      ...props,
    },
    title
  );

  if (subtitle) {
    const container = createElement('div', {
      className: 'flex flex-col items-center',
    });
    container.appendChild(header);
    const subtitleElement = createElement(
      'p',
      {
        className: 'mt-2 text-sm sm:text-base md:text-lg text-gray-500',
      },
      subtitle
    );
    container.appendChild(subtitleElement);
    return container;
  }

  return header;
}
