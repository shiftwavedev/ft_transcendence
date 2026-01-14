import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Button } from '../../components/ui/Button.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { api } from '../../lib/api';

/**
 * Sessions tab component
 */
export function SessionsTab() {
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
      setMessage({ text: 'Session revoked successfully', isError: false });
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
          className={`mb-4 p-3 rounded ${message.isError ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-green-50 text-green-800 border border-green-200'}`}
        >
          {message.text}
        </div>
      )}
      <h2 className="text-xl font-semibold mb-4">Sessions</h2>
      {isLoading ? (
        <div className="text-center text-gray-500">Loading sessions...</div>
      ) : sessions.length === 0 ? (
        <div className="text-center text-gray-500">No active sessions</div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <div
              key={session.jti}
              className={`p-4 border border-gray-200 rounded-lg ${session.isCurrent ? 'bg-blue-50' : 'bg-white'}`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {session.isCurrent && (
                    <span className="inline-block px-2 py-1 text-xs font-semibold rounded bg-blue-100 text-blue-800">
                      Current Session
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => revokeSessionMutation.mutate(session.jti)}
                  disabled={session.isCurrent || revokeSessionMutation.isPending}
                  className={`rounded px-4 py-2 text-sm font-semibold transition-colors ${
                    session.isCurrent
                      ? 'bg-gray-400 text-white cursor-not-allowed'
                      : 'bg-gray-600 hover:bg-gray-700 text-white'
                  }`}
                >
                  Revoke
                </button>
              </div>
              <div className="text-sm text-gray-600 space-y-1">
                <div>
                  <strong>Created:</strong> {formatDate(session.createdAtMs)}
                </div>
                <div>
                  <strong>Expires:</strong> {formatDate(session.expiresAtMs)}
                </div>
                {session.userAgent && (
                  <div>
                    <strong>User Agent:</strong> {session.userAgent}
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
            {revokeAllOthersMutation.isPending ? 'Revoking...' : 'Revoke All Other Sessions'}
          </Button>
        </div>
      )}
    </Card>
  );
}
