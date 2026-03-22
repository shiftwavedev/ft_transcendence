import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';

const LINK_CSS = 'rounded px-4 py-2 text-game-secondary hover:text-game-primary transition-colors';

/**
 * Authentication links component showing login/register or profile/logout
 */
export function AuthLinks({ className = '' }: { className?: string }) {
  const { user, isAuthenticated, isLoading, logout, isLoggingOut } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (isLoading) {
    return (
      <div className={`flex gap-4 ${className}`.trim()}>
        <span className={LINK_CSS}>{t('pages.home.loading')}</span>
      </div>
    );
  }

  if (isAuthenticated && user) {
    return (
      <div className={`flex gap-4 ${className}`.trim()}>
        <Link to={`/users/${user.username}`} className={LINK_CSS}>
          {t('connection.myProfile')}
        </Link>
        <Link to="/profile" className={LINK_CSS}>
          {t('connection.settings')}
        </Link>
        <button type="button" onClick={handleLogout} disabled={isLoggingOut} className={LINK_CSS}>
          {isLoggingOut ? `${t('connection.logout')}...` : t('connection.logout')}
        </button>
      </div>
    );
  }

  return (
    <div className={`flex gap-4 ${className}`.trim()}>
      <Link to="/login" className={LINK_CSS}>
        {t('connection.login')}
      </Link>
      <Link to="/register" className={LINK_CSS}>
        {t('connection.register')}
      </Link>
    </div>
  );
}
