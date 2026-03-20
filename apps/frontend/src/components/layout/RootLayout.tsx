import { Outlet } from 'react-router-dom';

import { ChatWidget } from '../chat';

import { Footer } from './Footer';
import { LanguageSyncBridge } from './LanguageSyncBridge';
import { Navigation } from './Navigation';

/**
 * Root layout wrapper with navigation and footer
 */
export function RootLayout() {
  return (
    <div className="relative flex min-h-screen flex-col bg-game-base">
      <LanguageSyncBridge />
      <Navigation />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  );
}
