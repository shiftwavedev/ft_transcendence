import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Button } from '../../components/ui/Button.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { useTranslation } from '../../hooks/useTranslation';
import { api } from '../../lib/api';

/**
 * Sessions tab component
 */
export function SessionsTab() {
  const { t } = useTranslation();
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const {
    data: sessionsData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['sessions'],
    queryFn: api.getSessions,
  });

  const revokeSessionMutation = useMutation({
    mutationFn: api.revokeSession,
    onSuccess: () => {
      refetch();
      setMessage({
        text: t('pages.profil.sessions.revokedSuccess') as string,
        isError: false,
      });
    },
    onError: (error: Error) => {
      setMessage({ text: error.message || 'Failed to revoke session', isError: true });
    },
  });

  const revokeAllOthersMutation = useMutation({
    mutationFn: api.revokeOtherSessions,
    onSuccess: () => {
      refetch();
      setMessage({ text: 'All other sessions revoked successfully', isError: false });
    },
    onError: (error: Error) => {
      setMessage({ text: error.message || 'Failed to revoke sessions', isError: true });
    },
  });

  const formatDate = (timestampMs: number) => {
    return new Date(timestampMs).toLocaleString();
  };

  const sessions = sessionsData?.sessions || [];
  const otherSessions = sessions.filter((s) => !s.isCurrent);

  return (
    <Card className="w-full">
      {message && (
        <div
          className={`mb-4 p-3 rounded ${message.isError ? 'bg-game-danger/10 text-game-danger border border-game-danger/30' : 'bg-game-success/10 text-game-success border border-game-success/30'}`}
        >
          {message.text}
        </div>
      )}
      <h2 className="text-xl font-semibold mb-4">{t('pages.profil.sessions.title')}</h2>
      {isLoading ? (
        <div className="text-center text-game-muted">{t('pages.profil.sessions.loading')}</div>
      ) : sessions.length === 0 ? (
        <div className="text-center text-game-muted">{t('pages.profil.sessions.noSessions')}</div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <div
              key={session.jti}
              className={`p-4 border border-game-border rounded-lg ${session.isCurrent ? 'bg-game-elevated' : 'bg-game-surface'}`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {session.isCurrent && (
                    <span className="inline-block px-2 py-1 text-xs font-semibold rounded bg-game-accent text-game-on-accent">
                      {t('pages.profil.sessions.currentSession')}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => revokeSessionMutation.mutate(session.jti)}
                  disabled={session.isCurrent || revokeSessionMutation.isPending}
                  className={`rounded px-4 py-2 text-sm font-semibold transition-colors ${
                    session.isCurrent
                      ? 'bg-game-muted text-game-base cursor-not-allowed opacity-50'
                      : 'bg-game-elevated text-game-primary hover:bg-game-border hover:text-game-primary border border-game-border'
                  }`}
                >
                  {t('pages.profil.sessions.revokeSession')}
                </button>
              </div>
              <div className="text-sm text-game-secondary space-y-1">
                <div>
                  <strong>{t('pages.profil.sessions.createdAt')}:</strong>{' '}
                  {formatDate(session.createdAtMs)}
                </div>
                <div>
                  <strong>{t('pages.profil.sessions.expiresAt')}:</strong>{' '}
                  {formatDate(session.expiresAtMs)}
                </div>
                {session.userAgent && (
                  <div>
                    <strong>{t('pages.profil.sessions.userAgent')}:</strong> {session.userAgent}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {otherSessions.length > 0 && (
        <div className="mt-4">
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => revokeAllOthersMutation.mutate()}
            disabled={revokeAllOthersMutation.isPending}
          >
            {revokeAllOthersMutation.isPending
              ? (t('common.loading') as string)
              : (t('pages.profil.sessions.revokeAllOthers') as string)}
          </Button>
        </div>
      )}
    </Card>
  );
}
