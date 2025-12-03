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
    1: 'text-6xl font-bold',
    2: 'text-5xl font-bold',
    3: 'text-4xl font-semibold',
    4: 'text-3xl font-semibold',
    5: 'text-2xl font-semibold',
    6: 'text-xl font-semibold',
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
        className: 'mt-2 text-lg text-gray-500',
      },
      subtitle
    );
    container.appendChild(subtitleElement);
    return container;
  }

  return header;
}
