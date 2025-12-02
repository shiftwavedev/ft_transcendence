import { createElement, appendChildren, type ComponentProps } from '../utils';

export interface CardProps extends ComponentProps {
  title?: string;
  children?: HTMLElement | HTMLElement[] | string;
  className?: string;
}

export function Card({ title, children, className = '', ...props }: CardProps): HTMLElement {
  const card = createElement('div', {
    className: `rounded-lg border border-gray-200 bg-white p-6 shadow-md ${className}`.trim(),
    ...props,
  });

  if (title) {
    const titleElement = createElement(
      'h3',
      {
        className: 'mb-4 text-xl font-semibold text-gray-800',
      },
      title
    );
    card.appendChild(titleElement);
  }

  if (children) {
    if (typeof children === 'string') {
      card.appendChild(document.createTextNode(children));
    } else if (Array.isArray(children)) {
      appendChildren(card, ...children);
    } else {
      card.appendChild(children);
    }
  }

  return card;
}
