import { Link } from 'react-router-dom';

import { LoginForm } from '../components/auth/LoginForm';
import { Card } from '../components/ui/Card';
import { useTranslation } from '../hooks/useTranslation';

/**
 * Login page with authentication form
 */
export function LoginPage() {
  const { t } = useTranslation();

  return (
    <div className="flex-1 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('pages.login.title')}</h1>
          <p className="text-gray-600">{t('pages.login.subtitle')}</p>
        </div>

        <Card variant="elevated">
          <LoginForm />

          <div className="mt-4 text-center text-sm text-gray-600">
            {t('pages.login.noAccount')}{' '}
            <Link to="/register" className="text-blue-600 hover:text-blue-700 font-medium">
              {t('pages.login.createOne')}
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
