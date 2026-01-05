import { translate, getLanguage, setLanguage, type Language } from '../../translate';
import { apiFetch, apiLogout } from '../../utils/auth';
import { createElement } from '../utils';

import type { NavLink } from './Navigation';

const MOBILE_MENU_BUTTON_CSS =
  'lg:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors';
const MOBILE_MENU_DROPDOWN_CSS =
  'lg:hidden absolute right-0 top-full mt-2 w-48 bg-gray-50 border border-gray-200 rounded-lg shadow-sm z-50 hidden';
const MOBILE_DROPDOWN_ITEM_CSS =
  'block px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors border-b border-gray-200 last:border-b-0';

export interface MobileMenuElements {
  button: HTMLElement;
  dropdown: HTMLElement;
  closeMenu: () => void;
}

export function createMobileMenuDropdown(mainLinks: NavLink[]): MobileMenuElements {
  const mobileMenuButton = createElement('button', {
    type: 'button',
    className: MOBILE_MENU_BUTTON_CSS,
    'aria-label': 'Toggle menu',
    'aria-expanded': 'false',
  });

  const hamburgerIcon = createElement('span', {
    className: 'hamburger-icon text-xl',
    'aria-hidden': 'true',
  });
  hamburgerIcon.textContent = '☰';
  mobileMenuButton.appendChild(hamburgerIcon);

  const closeIcon = createElement('span', {
    className: 'close-icon text-xl hidden',
    'aria-hidden': 'true',
  });
  closeIcon.textContent = '✕';
  mobileMenuButton.appendChild(closeIcon);
  const dropdown = createElement('div', {
    className: `${MOBILE_MENU_DROPDOWN_CSS} mobile-menu-dropdown`,
  });

  const closeMobileMenu = () => {
    if (dropdown && hamburgerIcon && closeIcon) {
      dropdown.classList.add('hidden');
      hamburgerIcon.classList.remove('hidden');
      closeIcon.classList.add('hidden');
      mobileMenuButton.setAttribute('aria-expanded', 'false');
    }
  };

  const openMobileMenu = () => {
    if (dropdown && hamburgerIcon && closeIcon) {
      dropdown.classList.remove('hidden');
      hamburgerIcon.classList.add('hidden');
      closeIcon.classList.remove('hidden');
      mobileMenuButton.setAttribute('aria-expanded', 'true');
    }
  };

  const toggleMobileMenu = () => {
    if (dropdown?.classList.contains('hidden')) {
      openMobileMenu();
    } else {
      closeMobileMenu();
    }
  };

  mobileMenuButton.onclick = toggleMobileMenu;

  mainLinks.forEach((link) => {
    const mobileLink = createElement(
      'a',
      {
        href: link.href,
        className: MOBILE_DROPDOWN_ITEM_CSS,
        'data-link': true,
        onClick: closeMobileMenu,
      },
      link.text
    );
    dropdown.appendChild(mobileLink);
  });

  const mobileAuthDiv = createElement('div', {
    className: 'border-t border-gray-200',
  });

  const createLoginRegisterLinks = () => {
    const loginLink = createElement(
      'a',
      {
        href: '/connect?typeForm=0',
        className: MOBILE_DROPDOWN_ITEM_CSS,
        'data-link': true,
        onClick: closeMobileMenu,
      },
      translate('connection.login')
    );
    const registerLink = createElement(
      'a',
      {
        href: '/connect?typeForm=1',
        className: MOBILE_DROPDOWN_ITEM_CSS,
        'data-link': true,
        onClick: closeMobileMenu,
      },
      translate('connection.register')
    );
    return { loginLink, registerLink };
  };

  const createMobileAuthLinks = async () => {
    while (mobileAuthDiv.firstChild) {
      mobileAuthDiv.removeChild(mobileAuthDiv.firstChild);
    }
    try {
      const res = await apiFetch('/api/profile', { method: 'GET' });
      if (res.ok) {
        const profilLink = createElement(
          'a',
          {
            href: '/profil',
            className: MOBILE_DROPDOWN_ITEM_CSS,
            'data-link': true,
            onClick: closeMobileMenu,
          },
          translate('pages.profil.title')
        );
        mobileAuthDiv.appendChild(profilLink);

        const logoutBtn = createElement(
          'button',
          {
            type: 'button',
            className: MOBILE_DROPDOWN_ITEM_CSS,
            onClick: async () => {
              try {
                await apiLogout();
              } finally {
                closeMobileMenu();
                window.history.pushState({}, '', '/connect?typeForm=0');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }
            },
          },
          translate('connection.logout')
        );
        mobileAuthDiv.appendChild(logoutBtn);
      } else {
        const { loginLink, registerLink } = createLoginRegisterLinks();
        mobileAuthDiv.appendChild(loginLink);
        mobileAuthDiv.appendChild(registerLink);
      }
    } catch {
      const { loginLink, registerLink } = createLoginRegisterLinks();
      mobileAuthDiv.appendChild(loginLink);
      mobileAuthDiv.appendChild(registerLink);
    }
  };

  void createMobileAuthLinks();

  const mobileLanguageDiv = createElement('div', {
    className: 'border-t border-gray-200',
  });

  const currentLang = getLanguage();
  const languages: { code: Language; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'fr', label: 'FR' },
    { code: 'es', label: 'ES' },
  ];

  languages.forEach((lang) => {
    const langBtn = createElement(
      'button',
      {
        type: 'button',
        className: `w-full ${MOBILE_DROPDOWN_ITEM_CSS} ${currentLang === lang.code ? 'bg-blue-50 text-blue-700 font-medium' : ''}`,
        onClick: () => {
          if (currentLang !== lang.code) {
            setLanguage(lang.code);
            window.location.reload();
          }
          closeMobileMenu();
        },
      },
      lang.label
    );
    mobileLanguageDiv.appendChild(langBtn);
  });

  dropdown.appendChild(mobileAuthDiv);
  dropdown.appendChild(mobileLanguageDiv);

  const handleClickOutside = (event: MouseEvent) => {
    const target = event.target as Node | null;
    if (
      target &&
      dropdown &&
      mobileMenuButton &&
      !dropdown.contains(target) &&
      !mobileMenuButton.contains(target)
    ) {
      closeMobileMenu();
    }
  };

  document.addEventListener('click', handleClickOutside);

  return {
    button: mobileMenuButton,
    dropdown,
    closeMenu: closeMobileMenu,
  };
}
