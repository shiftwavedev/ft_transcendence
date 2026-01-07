import { createElement, type ComponentProps } from '../utils';

export interface CheckboxProps extends ComponentProps {
  id?: string;
  name?: string;
  required?: boolean;
  checked?: boolean;
  label?: string;
  labelHtml?: string;
  className?: string;
  labelClassName?: string;
}

export function Checkbox({
  id,
  name,
  required = false,
  checked = false,
  label,
  labelHtml,
  className = '',
  labelClassName = '',
  ...props
}: CheckboxProps): HTMLElement {
  const checkboxId = id || name || `checkbox-${Math.random().toString(36).substr(2, 9)}`;

  const container = createElement('div', {
    className: `flex items-center gap-2 ${className}`.trim(),
  });

  const checkbox = createElement('input', {
    type: 'checkbox',
    id: checkboxId,
    name,
    required,
    checked,
    ...props,
  });

  const labelElement = createElement('label', {
    htmlFor: checkboxId,
    className: `text-sm text-gray-700 cursor-pointer ${labelClassName}`.trim(),
  });

  if (labelHtml) {
    labelElement.innerHTML = labelHtml;
  } else if (label) {
    labelElement.textContent = label;
  }

  container.appendChild(checkbox);
  container.appendChild(labelElement);

  return container;
}
