import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useTranslation } from '../../hooks/useTranslation';
import { Avatar } from '../ui/Avatar';

/**
 * Authenticated user avatar dropdown: profile, settings, logout
 */
export function UserMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { user, logout, isLoggingOut } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEscapeKey(close, isOpen);
  useFocusTrap(containerRef, isOpen);

  const handleLogout = async () => {
    close();
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center rounded-full ring-2 ring-transparent hover:ring-game-accent focus:outline-none focus:ring-game-accent transition-all"
        aria-label="User menu"
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <Avatar user={user} size="sm" className="border-2 border-game-border" />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-3 w-52 bg-game-surface border border-game-border rounded-xl shadow-lg z-50 overflow-hidden"
        >
          {/* Username header */}
          <div className="px-4 py-3 border-b border-game-border">
            <p className="text-xs text-game-muted uppercase tracking-wider">
              {t('connection.signedInAs')}
            </p>
            <p className="text-sm font-semibold text-game-primary truncate mt-0.5">
              @{user.username}
            </p>
          </div>

          {/* Links */}
          <div className="py-1">
            <Link
              to="/game"
              role="menuitem"
              onClick={close}
              className="flex lg:hidden items-center gap-3 px-4 py-2.5 text-sm text-game-secondary hover:text-game-primary hover:bg-game-elevated transition-colors"
            >
              <span className="text-base" aria-hidden>
                🎮
              </span>
              {t('nav.game')}
            </Link>
            <Link
              to={`/users/${user.username}`}
              role="menuitem"
              onClick={close}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-game-secondary hover:text-game-primary hover:bg-game-elevated transition-colors"
            >
              <span className="text-base" aria-hidden>
                👤
              </span>
              {t('connection.myProfile')}
            </Link>
            <Link
              to="/profile"
              role="menuitem"
              onClick={close}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-game-secondary hover:text-game-primary hover:bg-game-elevated transition-colors"
            >
              <span className="text-base" aria-hidden>
                ⚙️
              </span>
              {t('connection.settings')}
            </Link>
            {user.role === 'admin' && (
              <Link
                to="/admin/dashboard"
                role="menuitem"
                onClick={close}
                className="flex lg:hidden items-center gap-3 px-4 py-2.5 text-sm text-game-secondary hover:text-game-primary hover:bg-game-elevated transition-colors"
              >
                <span className="text-base" aria-hidden>
                  🛡
                </span>
                {t('admin.navLink')}
              </Link>
            )}
          </div>

          {/* Logout */}
          <div className="border-t border-game-border py-1">
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-game-danger hover:bg-game-danger/10 transition-colors disabled:opacity-50"
            >
              <span className="text-base" aria-hidden>
                →
              </span>
              {isLoggingOut ? `${t('connection.logout')}...` : t('connection.logout')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
