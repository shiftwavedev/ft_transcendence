/**
 * Component utility functions for creating reusable components
 */
export interface ComponentProps {
  [key: string]: string | number | boolean | object | ((e: Event) => void) | null | undefined;
}

/**
 * Create an element with optional attributes and children
 */
export function createElement(
  tag: string,
  props?: ComponentProps | null,
  ...children: (HTMLElement | string | null | undefined)[]
): HTMLElement {
  const element = document.createElement(tag);

  if (props) {
    Object.entries(props).forEach(([key, value]) => {
      if (value === null || value === undefined) return;

      if (key === 'className' || key === 'class') {
        if (typeof value === 'string') {
          element.className = value;
        }
      } else if (key === 'style' && typeof value === 'object' && !Array.isArray(value)) {
        Object.assign(element.style, value);
      } else if (key.startsWith('data-')) {
        element.setAttribute(key, String(value));
      } else if (key === 'href' || key === 'src' || key === 'alt' || key === 'id') {
        element.setAttribute(key, String(value));
      } else if (typeof value === 'boolean') {
        if (value) {
          element.setAttribute(key, '');
        }
      } else if (typeof value === 'function' && key.startsWith('on')) {
        const eventName = key.slice(2).toLowerCase();
        element.addEventListener(eventName, value as EventListener);
      } else {
        (element as unknown as Record<string, unknown>)[key] = value;
      }
    });
  }

  children.forEach((child) => {
    if (child === null || child === undefined) return;
    if (typeof child === 'string') {
      element.appendChild(document.createTextNode(child));
    } else if (child instanceof HTMLElement) {
      element.appendChild(child);
    }
  });

  return element;
}

/**
 * Helper to append multiple children to an element
 */
export function appendChildren(
  parent: HTMLElement,
  ...children: (HTMLElement | string | null | undefined)[]
): HTMLElement {
  children.forEach((child) => {
    if (child === null || child === undefined) return;
    if (typeof child === 'string') {
      parent.appendChild(document.createTextNode(child));
    } else if (child instanceof HTMLElement) {
      parent.appendChild(child);
    }
  });
  return parent;
}
