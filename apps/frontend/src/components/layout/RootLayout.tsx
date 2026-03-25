import { Outlet } from 'react-router-dom';

import { useTranslation } from '../../hooks/useTranslation';
import { ChatWidget } from '../chat';

import { Footer } from './Footer';
import { LanguageSyncBridge } from './LanguageSyncBridge';
import { Navigation } from './Navigation';

/**
 * Root layout wrapper with navigation and footer
 */
export function RootLayout() {
  const { t } = useTranslation();

  return (
    <div className="relative flex min-h-screen flex-col bg-game-base">
      <LanguageSyncBridge />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:top-4 focus:left-4 focus:px-4 focus:py-2 focus:bg-game-surface focus:text-game-primary focus:rounded-lg focus:border focus:border-game-accent focus:outline-none"
      >
        {t('a11y.skipToMain')}
      </a>
      <Navigation />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  );
}
