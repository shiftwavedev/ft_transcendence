import { renderHTML } from '../components';
import type { RouteParams } from '../router';

export const LoginPage = (_params: RouteParams): HTMLElement => {
  const html = `
		<div>Login Page</div>
	`;
  const container = renderHTML(html, {});

  //here, add all necessary and 0Auth connection

  return container;
};
