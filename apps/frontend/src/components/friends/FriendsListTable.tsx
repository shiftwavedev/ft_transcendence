import type { UserProfile } from '@ft-transcendence/shared-types';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useTranslation } from '../../hooks/useTranslation';
import { api } from '../../lib/api';
import { Button } from '../ui/Button';

interface FriendsListTableProps {
  friends: UserProfile[];
  mode: 'friends' | 'pending';
  readonly?: boolean;
}

export function FriendsListTable({ friends, mode, readonly = false }: FriendsListTableProps) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const removeMutation = useMutation({
    mutationFn: api.remove,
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
            <th className="py-3 px-4 font-semibold text-game-secondary">
              {t('friendsList.table.userColumn')}
            </th>
            {!readonly && (
              <th className="py-3 px-4 font-semibold text-game-secondary text-right">
                {t('friendsList.table.actionsColumn')}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {friends.map((friend) => (
            <tr key={friend.id} className="border-b border-game-border hover:bg-game-elevated">
              <td className="py-3 px-4 flex items-center gap-3">
                <img
                  src={friend.avatarUrl}
                  alt={friend.username}
                  className="w-10 h-10 rounded-full object-cover border border-game-border"
                />
                <div>
                  <div className="font-medium text-game-primary">{friend.username}</div>
                </div>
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
          ))}
        </tbody>
      </table>
    </div>
  );
}
