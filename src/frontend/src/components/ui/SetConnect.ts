import { translate } from '../../translate';
import { createElement, type ComponentProps } from '../utils';

export interface SetConnectProps extends ComponentProps {
  className?: string;
}

const SET_CONNECT_CONTAINER_CSS = 'flex gap-4';
const SET_CONNECT_LINK_CSS =
  'rounded px-4 py-2 text-gray-500 hover:text-gray-700 transition-colors';

export function SetConnect({ className = '', ...props }: SetConnectProps): HTMLElement {
  const authLinks = [
    { href: '/connect?typeForm=0', text: translate('connection.login') },
    { href: '/connect?typeForm=1', text: translate('connection.register') },
  ];

  // let isLogged = cookieStore.get('auth-token') ? true : false;

  const container = createElement('div', {
    ...props,
    className: [SET_CONNECT_CONTAINER_CSS, className].filter(Boolean).join(' ').trim(),
  });

  // if (!isLogged) {
  authLinks.forEach((link) => {
    const linkElement = createElement(
      'a',
      {
        href: link.href,
        className: SET_CONNECT_LINK_CSS,
        'data-link': true,
      },
      link.text
    );
    container.appendChild(linkElement);
  });
  // } else {
  //     const linkElement = createElement(
  //       'a',
  //       {
  //         href: '/logout',
  //         className: SET_CONNECT_LINK_CSS,
  //         'data-link': true,
  //       },
  //       translate('connection.logout')
  //     );
  //     container.appendChild(linkElement);
  // }

  return container;
}
