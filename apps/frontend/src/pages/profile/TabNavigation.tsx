import { useState } from 'react';

import { useTranslation } from '../../hooks/useTranslation';

export type TabId =
  | 'personal-information'
  | 'change-password'
  | 'sessions'
  | 'data-export'
  | 'delete-account';

interface TabNavigationProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

const ALL_TABS: TabId[] = [
  'personal-information',
  'change-password',
  'sessions',
  'data-export',
  'delete-account',
];

/**
 * Tab navigation component with mobile dropdown and desktop sidebar
 */
export function TabNavigation({ activeTab, onTabChange }: TabNavigationProps) {
  const { t } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const tabLabels: Record<TabId, string> = {
    'personal-information': t('pages.profil.tabs.personalInformation') as string,
    'change-password': t('pages.profil.tabs.changePassword') as string,
    sessions: t('pages.profil.tabs.sessions') as string,
    'data-export': t('pages.profil.tabs.dataExport') as string,
    'delete-account': t('pages.profil.tabs.deleteAccount') as string,
  };

  const handleTabClick = (tab: TabId) => {
    onTabChange(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="w-full lg:w-64 shrink-0">
      {/* Mobile Dropdown */}
      <div className="lg:hidden mb-4">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-expanded={mobileMenuOpen}
          aria-haspopup="listbox"
          className="w-full flex items-center justify-between px-4 py-3 bg-game-surface rounded-lg border border-game-border shadow-sm text-left font-medium text-game-primary hover:bg-game-elevated transition-colors"
        >
          <span>{tabLabels[activeTab]}</span>
          <svg
            className={`w-5 h-5 transition-transform ${mobileMenuOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M19 9l-7 7-7-7"
            ></path>
          </svg>
        </button>
        {mobileMenuOpen && (
          <div
            role="listbox"
            aria-label={t('pages.profil.tabs.label') as string}
            className="mt-2 bg-game-surface rounded-lg border border-game-border shadow-lg overflow-hidden"
          >
            {ALL_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="option"
                aria-selected={activeTab === tab}
                onClick={() => handleTabClick(tab)}
                className={`w-full px-4 py-3 text-sm font-medium text-left border-l-4 transition-colors ${
                  activeTab === tab
                    ? tab === 'delete-account'
                      ? 'border-game-danger text-game-danger'
                      : 'border-game-accent text-game-accent'
                    : tab === 'delete-account'
                      ? 'border-transparent text-game-danger hover:text-(--color-danger-hover)'
                      : 'border-transparent text-game-secondary hover:text-game-primary'
                }`}
              >
                {tabLabels[tab]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Desktop Sidebar */}
      <nav className="hidden lg:block bg-game-surface rounded-lg border border-game-border p-2 shadow-sm sticky top-4">
        <div
          role="tablist"
          aria-label={t('pages.profil.tabs.label') as string}
          className="flex flex-col gap-1"
        >
          {ALL_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => handleTabClick(tab)}
              className={`w-full text-left px-4 py-2 rounded border-l-4 transition-colors ${
                activeTab === tab
                  ? tab === 'delete-account'
                    ? 'border-game-danger text-game-danger'
                    : 'border-game-accent text-game-accent'
                  : tab === 'delete-account'
                    ? 'border-transparent text-game-danger hover:text-(--color-danger-hover)'
                    : 'border-transparent text-game-secondary hover:text-game-primary'
              }`}
            >
              {tabLabels[tab]}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
