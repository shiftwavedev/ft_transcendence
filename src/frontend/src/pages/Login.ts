import type { LoginInfos } from '@ft-transcendence/shared';

import {
  renderHTML,
  Card,
  Header,
  Navigation,
  Input,
  Button,
  LanguageSwitcher,
} from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';

export const LoginPage = (_params: RouteParams): HTMLElement => {
  const html = `
		<div>Login Page</div>
	`;
  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
    LanguageSwitcher: LanguageSwitcher as (props: Record<string, unknown>) => HTMLElement,
  });

  //here, add all necessary and 0Auth connection

  return container;
};
