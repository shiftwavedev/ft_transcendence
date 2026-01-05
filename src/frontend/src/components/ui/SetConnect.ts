import { translate } from '../../translate';
import { apiFetch, apiLogout } from '../../utils/auth';
import { createElement, type ComponentProps } from '../utils';

export interface SetConnectProps extends ComponentProps {
  className?: string;
}

const SET_CONNECT_CONTAINER_CSS = 'flex gap-4';
const SET_CONNECT_LINK_CSS =
  'rounded px-4 py-2 text-gray-500 hover:text-gray-700 transition-colors';

export function SetConnect({ className = '', ...props }: SetConnectProps): HTMLElement {
  const loggedOutLinks = [
    { href: '/connect?typeForm=0', text: translate('connection.login') },
    { href: '/connect?typeForm=1', text: translate('connection.register') },
  ];

  const container = createElement('div', {
    ...props,
    className: [SET_CONNECT_CONTAINER_CSS, className].filter(Boolean).join(' ').trim(),
  });

  const clear = () => {
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
  };

  const renderLoggedOut = () => {
    clear();
    loggedOutLinks.forEach((link) => {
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
  };

  const renderLoggedIn = () => {
    clear();

    const profilLink = createElement(
      'a',
      {
        href: '/profil',
        className: SET_CONNECT_LINK_CSS,
        'data-link': true,
      },
      translate('pages.profil.title')
    );

    const logoutBtn = createElement(
      'button',
      {
        type: 'button',
        className: SET_CONNECT_LINK_CSS,
        onClick: async (e: Event) => {
          e.preventDefault();
          try {
            await apiLogout();
          } finally {
            renderLoggedOut();
            window.history.pushState({}, '', '/connect?typeForm=0');
            window.dispatchEvent(new PopStateEvent('popstate'));
          }
        },
      },
      translate('connection.logout')
    );

    container.appendChild(profilLink);
    container.appendChild(logoutBtn);
  };

  renderLoggedOut();
  void apiFetch('/api/profile', { method: 'GET' })
    .then((res) => {
      if (res.ok) renderLoggedIn();
    })
    .catch(() => {});

  return container;
}
