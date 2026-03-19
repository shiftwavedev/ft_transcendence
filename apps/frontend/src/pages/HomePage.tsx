import { useState } from 'react';
import { Link } from 'react-router-dom';

import { GameSelectionModal } from '../components/game/GameSelectionModal';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';

/**
 * Home page with welcome message and navigation
 */
export function HomePage() {
  const { user, isAuthenticated, logout } = useAuth();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  return (
    <div className="flex-1">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Header
          title={t('pages.home.title')}
          subtitle={t('pages.home.subtitle')}
          level={1}
          className="mb-12"
        />

        {isAuthenticated ? (
          <Card variant="elevated" className="text-center">
            <h2 className="text-2xl font-bold text-game-primary mb-4">
              {t('pages.home.welcomeBack', { username: user?.username || '' })}
            </h2>
            <p className="text-game-secondary mb-6">{t('pages.home.readyToPlay')}</p>
            <div className="flex justify-center gap-4">
              <Button variant="primary" onClick={handleOpen}>
                {t('pages.home.startGame')}
              </Button>
              <GameSelectionModal open={open} userName={user!.username} onClose={handleClose} />

              <Button variant="secondary" onClick={() => logout()}>
                {t('connection.logout')}
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            <Card variant="bordered" className="text-center">
              <h2 className="text-2xl font-bold text-game-primary mb-4">
                {t('pages.home.newPlayer')}
              </h2>
              <p className="text-game-secondary mb-6">{t('pages.home.newPlayerDesc')}</p>
              <Link to="/register">
                <Button variant="primary" fullWidth>
                  {t('pages.home.createAccount')}
                </Button>
              </Link>
            </Card>

            <Card variant="bordered" className="text-center">
              <h2 className="text-2xl font-bold text-game-primary mb-4">
                {t('pages.home.returningPlayer')}
              </h2>
              <p className="text-game-secondary mb-6">{t('pages.home.returningPlayerDesc')}</p>
              <Link to="/login">
                <Button variant="secondary" fullWidth>
                  {t('pages.home.signIn')}
                </Button>
              </Link>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
