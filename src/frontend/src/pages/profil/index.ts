import { renderHTML, Card, Header, Navigation, Button, Footer } from '../../components';
import type { RouteParams } from '../../router';
import { translate } from '../../translate';

import { getProfile } from './api';
import { getChangePasswordHTML, setupChangePassword } from './change-password';
import { getDataExportHTML, setupDataExport } from './data-export';
import { getDeleteAccountHTML, setupDeleteAccount } from './delete-account';
import { getPersonalInformationHTML, setupPersonalInformation } from './personal-information';
import { getSessionsHTML, setupSessions } from './sessions';

export const ProfilPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/about', text: translate('nav.about') },
  ];

  const headerProps = {
    title: translate('pages.profil.title'),
    level: 1,
    className: 'mb-4 sm:mb-8',
  };

  const html = `
    <div class="flex min-h-screen flex-col">
      <Navigation mainLinks='${JSON.stringify(navigationLinks)}' />
      <div class="flex flex-1 flex-col items-center p-4 sm:p-8 w-full overflow-x-hidden">
        <Header title="${headerProps.title}" level="${headerProps.level}" className="${headerProps.className} mb-8" />
        
        <div class="flex flex-col lg:flex-row gap-6 w-full max-w-6xl mx-auto">
          <div class="w-full lg:w-64 shrink-0">
            <!-- Mobile Dropdown -->
            <div class="lg:hidden mb-4">
              <button
                type="button"
                id="mobile-menu-button"
                class="w-full flex items-center justify-between px-4 py-3 bg-white rounded-lg border border-gray-200 shadow-sm text-left font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <span id="mobile-menu-label">${translate('pages.profil.tabs.personalInformation')}</span>
                <svg class="w-5 h-5 transition-transform" id="mobile-menu-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </button>
              <div id="mobile-menu-dropdown" class="hidden mt-2 bg-white rounded-lg border border-gray-200 shadow-lg overflow-hidden">
                <button
                  type="button"
                  data-tab="personal-information"
                  class="mobile-tab-button w-full px-4 py-3 text-sm font-medium text-left border-l-4 border-blue-600 text-blue-600 hover:text-blue-700 transition-colors"
                >
                  ${translate('pages.profil.tabs.personalInformation')}
                </button>
                <button
                  type="button"
                  data-tab="change-password"
                  class="mobile-tab-button w-full px-4 py-3 text-sm font-medium text-left border-l-4 border-transparent hover:text-gray-900 transition-colors"
                >
                  ${translate('pages.profil.tabs.changePassword')}
                </button>
                <button
                  type="button"
                  data-tab="sessions"
                  class="mobile-tab-button w-full px-4 py-3 text-sm font-medium text-left border-l-4 border-transparent hover:text-gray-900 transition-colors"
                >
                  ${translate('pages.profil.tabs.sessions')}
                </button>
                <button
                  type="button"
                  data-tab="data-export"
                  class="mobile-tab-button w-full px-4 py-3 text-sm font-medium text-left border-l-4 border-transparent hover:text-gray-900 transition-colors"
                >
                  ${translate('pages.profil.tabs.dataExport')}
                </button>
                <button
                  type="button"
                  data-tab="delete-account"
                  class="mobile-tab-button w-full px-4 py-3 text-sm font-medium text-left border-l-4 border-transparent text-red-600 hover:text-red-700 transition-colors"
                >
                  ${translate('pages.profil.tabs.deleteAccount')}
                </button>
              </div>
            </div>
            
            <!-- Desktop Sidebar -->
            <nav class="hidden lg:block bg-white rounded-lg border border-gray-200 p-2 shadow-sm sticky top-4">
              <div class="flex flex-col gap-1">
                <Button
                  type="button"
                  variant="secondary"
                  data-tab="personal-information"
                  className="tab-button w-full text-left border-l-4 border-blue-600 text-blue-600 hover:text-blue-700"
                  children="${translate('pages.profil.tabs.personalInformation')}"
                />
                <Button
                  type="button"
                  variant="secondary"
                  data-tab="change-password"
                  className="tab-button w-full text-left border-l-4 border-transparent hover:text-gray-900"
                  children="${translate('pages.profil.tabs.changePassword')}"
                />
                <Button
                  type="button"
                  variant="secondary"
                  data-tab="sessions"
                  className="tab-button w-full text-left border-l-4 border-transparent hover:text-gray-900"
                  children="${translate('pages.profil.tabs.sessions')}"
                />
                <Button
                  type="button"
                  variant="secondary"
                  data-tab="data-export"
                  className="tab-button w-full text-left border-l-4 border-transparent hover:text-gray-900"
                  children="${translate('pages.profil.tabs.dataExport')}"
                />
                <Button
                  type="button"
                  variant="secondary"
                  data-tab="delete-account"
                  className="tab-button w-full text-left border-l-4 border-transparent text-red-600 hover:text-red-700"
                  children="${translate('pages.profil.tabs.deleteAccount')}"
                />
              </div>
            </nav>
          </div>

          <div class="flex-1 min-w-0">
            ${getPersonalInformationHTML()}

            ${getChangePasswordHTML()}

            ${getSessionsHTML()}

            ${getDataExportHTML()}

            ${getDeleteAccountHTML()}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  `;

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
    Button: Button as (props: Record<string, unknown>) => HTMLElement,
    Footer: Footer as (props: Record<string, unknown>) => HTMLElement,
  });

  const setupTabs = (): void => {
    const tabButtons = container.querySelectorAll('.tab-button, .mobile-tab-button');
    const tabPanels = container.querySelectorAll('.tab-panel');
    const mobileMenuButton = container.querySelector('#mobile-menu-button');
    const mobileMenuDropdown = container.querySelector('#mobile-menu-dropdown');
    const mobileMenuLabel = container.querySelector('#mobile-menu-label');
    const mobileMenuIcon = container.querySelector('#mobile-menu-icon');

    const getTabLabel = (tabId: string): string => {
      const labels: Record<string, string> = {
        'personal-information': translate('pages.profil.tabs.personalInformation'),
        'change-password': translate('pages.profil.tabs.changePassword'),
        sessions: translate('pages.profil.tabs.sessions'),
        'data-export': translate('pages.profil.tabs.dataExport'),
        'delete-account': translate('pages.profil.tabs.deleteAccount'),
      };
      return labels[tabId] || '';
    };

    const switchTab = (targetTab: string) => {
      tabPanels.forEach((panel) => {
        panel.classList.add('hidden');
      });

      // Update desktop buttons
      container.querySelectorAll('.tab-button').forEach((button) => {
        const isDeleteButton = button.getAttribute('data-tab') === 'delete-account';
        button.classList.remove(
          'border-blue-600',
          'text-blue-600',
          'text-blue-700',
          'border-red-600',
          'text-red-600',
          'text-red-700',
          'hover:text-blue-700',
          'hover:text-gray-900',
          'hover:text-red-700'
        );
        if (isDeleteButton) {
          button.classList.add('border-transparent', 'text-red-600');
        } else {
          button.classList.add('border-transparent');
        }
      });

      // Update mobile buttons
      container.querySelectorAll('.mobile-tab-button').forEach((button) => {
        const isDeleteButton = button.getAttribute('data-tab') === 'delete-account';
        button.classList.remove(
          'border-blue-600',
          'text-blue-600',
          'text-blue-700',
          'border-red-600',
          'text-red-600',
          'text-red-700',
          'hover:text-blue-700',
          'hover:text-gray-900',
          'hover:text-red-700'
        );
        if (isDeleteButton) {
          button.classList.add('border-transparent', 'text-red-600');
        } else {
          button.classList.add('border-transparent');
        }
      });

      const targetPanel = container.querySelector(`#${targetTab}-panel`);
      if (targetPanel) {
        targetPanel.classList.remove('hidden');
      }

      // Update desktop active button
      const activeDesktopButton = container.querySelector(`.tab-button[data-tab="${targetTab}"]`);
      if (activeDesktopButton) {
        const isDeleteButton = targetTab === 'delete-account';
        activeDesktopButton.classList.remove(
          'border-transparent',
          'text-red-600',
          'hover:text-gray-900',
          'hover:text-red-700'
        );
        if (isDeleteButton) {
          activeDesktopButton.classList.add('border-red-600', 'text-red-600', 'hover:text-red-700');
        } else {
          activeDesktopButton.classList.add(
            'border-blue-600',
            'text-blue-600',
            'hover:text-blue-700'
          );
        }
      }

      // Update mobile active button
      const activeMobileButton = container.querySelector(
        `.mobile-tab-button[data-tab="${targetTab}"]`
      );
      if (activeMobileButton) {
        const isDeleteButton = targetTab === 'delete-account';
        activeMobileButton.classList.remove(
          'border-transparent',
          'text-red-600',
          'hover:text-gray-900',
          'hover:text-red-700'
        );
        if (isDeleteButton) {
          activeMobileButton.classList.add('border-red-600', 'text-red-600', 'hover:text-red-700');
        } else {
          activeMobileButton.classList.add(
            'border-blue-600',
            'text-blue-600',
            'hover:text-blue-700'
          );
        }
      }

      // Update mobile menu label and close dropdown
      if (mobileMenuLabel) {
        mobileMenuLabel.textContent = getTabLabel(targetTab);
      }
      if (mobileMenuDropdown) {
        mobileMenuDropdown.classList.add('hidden');
      }
      if (mobileMenuIcon) {
        mobileMenuIcon.classList.remove('rotate-180');
      }
    };

    // Desktop and mobile tab buttons
    tabButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const targetTab = button.getAttribute('data-tab');
        if (targetTab) {
          switchTab(targetTab);
        }
      });
    });

    // Mobile menu toggle
    if (mobileMenuButton && mobileMenuDropdown && mobileMenuIcon) {
      mobileMenuButton.addEventListener('click', () => {
        const isHidden = mobileMenuDropdown.classList.contains('hidden');
        if (isHidden) {
          mobileMenuDropdown.classList.remove('hidden');
          mobileMenuIcon.classList.add('rotate-180');
        } else {
          mobileMenuDropdown.classList.add('hidden');
          mobileMenuIcon.classList.remove('rotate-180');
        }
      });
    }

    // Close dropdown when clicking outside (optional, but good UX)
    document.addEventListener('click', (event) => {
      if (
        mobileMenuDropdown &&
        mobileMenuButton &&
        !mobileMenuDropdown.contains(event.target as Node) &&
        !mobileMenuButton.contains(event.target as Node)
      ) {
        mobileMenuDropdown.classList.add('hidden');
        if (mobileMenuIcon) {
          mobileMenuIcon.classList.remove('rotate-180');
        }
      }
    });

    // Initialize with the first tab (personal-information) visible
    switchTab('personal-information');
  };

  const initialize = async () => {
    const profile = await getProfile();
    if (profile) {
      setupPersonalInformation(container, profile);
    }
    setupChangePassword(container);
    setupSessions(container);
    setupDataExport(container);
    setupDeleteAccount(container);
    setupTabs();
  };

  initialize();

  return container;
};
