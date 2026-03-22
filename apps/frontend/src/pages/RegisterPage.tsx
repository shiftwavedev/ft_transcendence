import { Link } from 'react-router-dom';

import { RegisterForm } from '../components/auth/RegisterForm';
import { Card } from '../components/ui/Card';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTranslation } from '../hooks/useTranslation';

/**
 * Register page with account creation form
 */
export function RegisterPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('pages.register.title') as string);

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold font-display text-game-primary mb-2">
            {t('pages.register.title')}
          </h1>
          <p className="text-game-secondary">{t('pages.register.subtitle')}</p>
        </div>

        <Card variant="elevated">
          <RegisterForm />

          <div className="mt-4 text-center text-sm text-game-secondary">
            {t('pages.register.alreadyHaveAccount')}{' '}
            <Link
              to="/login"
              className="text-game-accent hover:text-(--color-accent-primary-hover) font-medium"
            >
              {t('pages.register.signIn')}
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
