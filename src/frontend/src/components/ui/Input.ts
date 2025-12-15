import { createElement, type ComponentProps } from '../utils';

export interface InputProps extends ComponentProps {
  type?: string;
  name?: string;
  id?: string;
  placeholder?: string;
  value?: string;
  required?: boolean;
  className?: string;
  label?: string;
  labelClassName?: string;
  readonly?: string;
}

export function Input({
  type = 'text',
  name,
  id,
  placeholder,
  value,
  required = false,
  className = '',
  label,
  labelClassName = '',
  readonly = '',
  ...props
}: InputProps): HTMLElement {
  const inputId = id || name || `input-${Math.random().toString(36).substr(2, 9)}`;

  const input = createElement('input', {
    type,
    name,
    id: inputId,
    placeholder,
    value,
    required,
    className:
      `w-full rounded border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 ${className}`.trim(),
    readonly,
    ...props,
  });

  if (label) {
    const container = createElement('div', {
      className: 'mb-4',
    });

    const labelElement = createElement('label', {
      htmlFor: inputId,
      className: `block mb-2 text-sm font-medium text-gray-700 ${labelClassName}`.trim(),
    });
    labelElement.appendChild(document.createTextNode(label));

    container.appendChild(labelElement);
    container.appendChild(input);

    return container;
  }

  return input;
}
