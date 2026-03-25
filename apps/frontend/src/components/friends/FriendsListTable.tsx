import type { FriendItem } from '@ft-transcendence/shared-types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { useTranslation } from '../../hooks/useTranslation';
import { api } from '../../lib/api';
import { Button } from '../ui/Button';

interface FriendsListTableProps {
  friends: FriendItem[];
  mode: 'friends' | 'pending';
  readonly?: boolean;
}

/**
 * @brief Returns online presence status based on lastSeenAtMs timestamp
 * @param lastSeenAtMs - Unix timestamp in milliseconds, or null/undefined
 * @returns 'online' | 'away' | 'offline'
 */
function getPresenceStatus(lastSeenAtMs: number | null | undefined): 'online' | 'away' | 'offline' {
  if (!lastSeenAtMs) return 'offline';
  const diff = Date.now() - lastSeenAtMs;
  if (diff < 5 * 60 * 1000) return 'online'; // < 5 min
  if (diff < 30 * 60 * 1000) return 'away'; // < 30 min
  return 'offline';
}

const presenceDot: Record<'online' | 'away' | 'offline', string> = {
  online: 'bg-emerald-500',
  away: 'bg-amber-400',
  offline: 'bg-game-muted/40',
};

export function FriendsListTable({ friends, mode, readonly = false }: FriendsListTableProps) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const removeMutation = useMutation({
    mutationFn: api.removeFriend,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['friendsOfUser'] });
    },
  });

  const respondMutation = useMutation({
    mutationFn: ({ requesterId, accept }: { requesterId: number; accept: boolean }) =>
      api.respond(requesterId, accept),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['pendingFriends'] });
      queryClient.invalidateQueries({ queryKey: ['friendsOfUser'] });
    },
  });

  if (friends.length === 0) {
    return (
      <div className="text-center text-game-muted py-4">
        {mode === 'friends'
          ? t('userProfile.emptyStates.noFriends')
          : t('userProfile.emptyStates.noPendingRequests')}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto w-full">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-game-border">
            <th scope="col" className="py-3 px-4 font-semibold text-game-secondary">
              {t('friendsList.table.userColumn')}
            </th>
            {!readonly && (
              <th scope="col" className="py-3 px-4 font-semibold text-game-secondary text-right">
                {t('friendsList.table.actionsColumn')}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {friends.map((friend) => {
            const presence = getPresenceStatus(friend.lastSeenAtMs);
            return (
              <tr key={friend.id} className="border-b border-game-border hover:bg-game-elevated">
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => navigate(`/users/${friend.username}`)}
                    aria-label={String(
                      t('friendsList.actions.viewProfile', { username: friend.username })
                    )}
                    className="flex items-center gap-3 cursor-pointer group text-left"
                  >
                    {/* Avatar with online dot */}
                    <div className="relative shrink-0">
                      <img
                        src={friend.avatarUrl}
                        alt={friend.username}
                        className="w-10 h-10 rounded-full object-cover border border-game-border group-hover:border-game-accent transition-colors"
                      />
                      <span
                        role="img"
                        aria-label={String(t(`friendsList.status.${presence}`))}
                        className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-game-surface ${presenceDot[presence]}`}
                      />
                    </div>
                    <div>
                      <div className="font-medium text-game-primary group-hover:text-game-accent transition-colors">
                        {friend.username}
                      </div>
                      <div className="text-xs text-game-muted capitalize">
                        {t(`friendsList.status.${presence}`)}
                      </div>
                    </div>
                  </button>
                </td>
                {!readonly && (
                  <td className="py-3 px-4 text-right">
                    {mode === 'friends' ? (
                      <Button
                        variant="danger"
                        onClick={() => removeMutation.mutate(friend.id)}
                        disabled={removeMutation.isPending}
                      >
                        {t('friendsList.actions.remove')}
                      </Button>
                    ) : (
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="primary"
                          onClick={() =>
                            respondMutation.mutate({ requesterId: friend.id, accept: true })
                          }
                          disabled={respondMutation.isPending}
                        >
                          {t('friendsList.actions.accept')}
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() =>
                            respondMutation.mutate({ requesterId: friend.id, accept: false })
                          }
                          disabled={respondMutation.isPending}
                        >
                          {t('friendsList.actions.reject')}
                        </Button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
