import { Link } from 'react-router-dom';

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

  return (
    <div className="flex-1">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">{t('pages.home.title')}</h1>
          <p className="text-xl text-gray-600">{t('pages.home.subtitle')}</p>
        </div>

        {isAuthenticated ? (
          <Card variant="elevated" className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              {t('pages.home.welcomeBack', { username: user?.username || '' })}
            </h2>
            <p className="text-gray-600 mb-6">{t('pages.home.readyToPlay')}</p>
            <div className="space-x-4">
              <Button variant="primary">{t('pages.home.startGame')}</Button>
              <Button variant="secondary" onClick={() => logout()}>
                {t('connection.logout')}
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            <Card variant="bordered" className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{t('pages.home.newPlayer')}</h2>
              <p className="text-gray-600 mb-6">{t('pages.home.newPlayerDesc')}</p>
              <Link to="/register">
                <Button variant="primary" fullWidth>
                  {t('pages.home.createAccount')}
                </Button>
              </Link>
            </Card>

            <Card variant="bordered" className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                {t('pages.home.returningPlayer')}
              </h2>
              <p className="text-gray-600 mb-6">{t('pages.home.returningPlayerDesc')}</p>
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
