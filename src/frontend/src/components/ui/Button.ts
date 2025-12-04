import { createElement, type ComponentProps } from '../utils';

export interface ButtonProps extends ComponentProps {
  type?: 'button' | 'submit' | 'reset';
  children?: HTMLElement | HTMLElement[] | string;
  className?: string;
  variant?: 'primary' | 'secondary' | 'danger';
  onClick?: (e: MouseEvent) => void;
}

export function Button({
  type = 'button',
  children,
  className = '',
  variant = 'primary',
  ...props
}: ButtonProps): HTMLElement {
  const variantClasses = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    secondary: 'bg-gray-600 hover:bg-gray-700 text-white',
    danger: 'bg-red-600 hover:bg-red-700 text-white',
  };

  const button = createElement('button', {
    type,
    className:
      `rounded px-6 py-2 font-semibold transition-colors ${variantClasses[variant]} ${className}`.trim(),
    ...props,
  });

  if (children) {
    if (typeof children === 'string') {
      button.appendChild(document.createTextNode(children));
    } else if (Array.isArray(children)) {
      children.forEach((child) => {
        if (child instanceof HTMLElement) {
          button.appendChild(child);
        } else if (typeof child === 'string') {
          button.appendChild(document.createTextNode(child));
        }
      });
    } else if (children instanceof HTMLElement) {
      button.appendChild(children);
    }
  }

  return button;
}
