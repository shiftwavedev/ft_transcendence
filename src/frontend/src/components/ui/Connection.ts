import { translate } from '../../translate';
import { renderHTML } from '../renderer';
import { createElement, type ComponentProps } from '../utils';

import { Navigation } from './Navigation';

export interface ConnectionProps extends ComponentProps {
  className?: string;
}

export function Connection({ className = '', ...props }: ConnectionProps): HTMLElement {
  const navigationLinks = [
    { href: '/register', text: translate('connection.register') },
    { href: '/login', text: translate('connection.login') },
  ];

  const html = `
		<Navigation links='${JSON.stringify(navigationLinks)} />
	`;

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
  });

  return container;
}
