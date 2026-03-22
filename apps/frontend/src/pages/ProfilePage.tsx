import type {
  UserProfile,
  PlayerStats,
  MatchHistoryEntry,
  AchievementEntry,
} from '@ft-transcendence/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React from 'react';
import { useParams } from 'react-router-dom';

import { FriendsListTable } from '../components/friends/FriendsListTable';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTranslation } from '../hooks/useTranslation';
import { api } from '../lib/api';

export function ProfilePage() {
  const { user: currentUser } = useAuth();
  const { username } = useParams<{ username: string }>();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  useDocumentTitle(username ?? '');

  // 1. Fetch Public Profile
  const {
    data: profile,
    isLoading: isProfileLoading,
    error: profileError,
  } = useQuery<UserProfile>({
    queryKey: ['publicProfile', username],
    queryFn: () => api.getUserProfile(username!),
    enabled: !!username,
  });

  // 2. Fetch My Friends (to check if profile user is my friend)
  const { data: myFriendsData } = useQuery({
    queryKey: ['friends'],
    queryFn: api.getAll,
    enabled: !!currentUser,
  });

  // 3. Fetch Friends of the profile being viewed
  const { data: profileFriendsData } = useQuery({
    queryKey: ['friendsOfUser', profile?.id],
    queryFn: () => api.getFriendsOfUser(profile!.id),
    enabled: !!profile && !!currentUser,
  });

  // 4. Fetch Pending Requests (only if viewing my own profile)
  const { data: pendingData } = useQuery({
    queryKey: ['pendingFriends'],
    queryFn: api.getPending,
    enabled: !!currentUser && currentUser?.username === username,
  });

  // 5. Fetch User Stats
  const { data: stats } = useQuery<PlayerStats>({
    queryKey: ['stats', profile?.id],
    queryFn: () => {
      if (!profile) return Promise.reject('No profile');
      if (currentUser?.id === profile.id) {
        return api.getMyStats();
      }
      return api.getUserStats(profile.id);
    },
    enabled: !!profile, // Only run when profile is loaded
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // 6. Fetch Achievements
  const { data: achievements } = useQuery<AchievementEntry[]>({
    queryKey: ['achievements', profile?.id],
    queryFn: () => api.getAchievements(profile!.id),
    enabled: !!profile,
  });

  // 7. Fetch Match History
  const { data: matchHistory } = useQuery<MatchHistoryEntry[]>({
    queryKey: ['matchHistory', profile?.id],
    queryFn: () => {
      if (!profile) return Promise.reject('No profile');
      if (currentUser?.id === profile.id) {
        return api.getMyMatchHistory(20);
      }
      return api.getUserMatchHistory(profile.id, 20);
    },
    enabled: !!profile,
    staleTime: 2 * 60 * 1000,
  });

  // Mutations
  const sendRequestMutation = useMutation({
    mutationFn: api.sendRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['pendingFriends'] });
      queryClient.invalidateQueries({ queryKey: ['friendsOfUser'] });
      alert(t('userProfile.actions.requestSent'));
    },
    onError: (error) => {
      const errorMessage =
        error instanceof Error ? error.message : String(t('userProfile.actions.requestFailed'));
      alert(
        t('userProfile.actions.error', {
          message: errorMessage,
        })
      );
    },
  });

  const removeFriendMutation = useMutation({
    mutationFn: api.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['pendingFriends'] });
      queryClient.invalidateQueries({ queryKey: ['friendsOfUser'] });
      alert(t('userProfile.actions.friendRemoved'));
    },
    onError: (error) => {
      const errorMessage =
        error instanceof Error ? error.message : String(t('userProfile.actions.removeFailed'));
      alert(
        t('userProfile.actions.error', {
          message: errorMessage,
        })
      );
    },
  });

  if (isProfileLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <div className="text-xl text-game-muted">{t('userProfile.loading')}</div>
      </div>
    );
  }

  if (profileError || !profile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <div className="text-xl text-game-danger">{t('userProfile.notFound')}</div>
      </div>
    );
  }

  const isMyProfile = currentUser?.id === profile.id;
  const isFriend = myFriendsData?.friendslist.some((f) => f.id === profile.id);

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] w-full max-w-4xl mx-auto p-6 gap-8">
      {/* Profile Header Card */}
      <Card className="w-full flex flex-col items-center p-8 gap-4">
        <img
          src={profile.avatarUrl}
          alt={profile.username}
          className="w-32 h-32 rounded-full object-cover border-4 border-game-border-accent shadow-lg"
        />
        <div className="text-center">
          <h1 className="text-3xl font-bold font-display text-game-primary">{profile.username}</h1>
        </div>

        {/* Action Button (only if NOT my profile) */}
        {!isMyProfile && currentUser && (
          <div className="mt-4">
            {isFriend ? (
              <Button
                variant="danger"
                onClick={() => removeFriendMutation.mutate(profile.id)}
                disabled={removeFriendMutation.isPending}
              >
                {t('userProfile.actions.removeFriend')}
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => sendRequestMutation.mutate(profile.id)}
                disabled={sendRequestMutation.isPending}
              >
                {t('userProfile.actions.addFriend')}
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Tables Section (only if IT IS my profile) */}
      {isMyProfile && (
        <div className="w-full flex flex-col gap-8">
          <Card className="w-full">
            <h2 className="text-2xl font-bold mb-6 text-game-primary border-b border-game-border pb-2">
              {t('userProfile.pendingRequests')} ({pendingData?.friendslist?.length || 0})
            </h2>
            <FriendsListTable friends={pendingData?.friendslist || []} mode="pending" />
          </Card>

          <Card className="w-full">
            <h2 className="text-2xl font-bold mb-6 text-game-primary border-b border-game-border pb-2">
              {t('userProfile.myFriends')} ({profileFriendsData?.friendslist?.length || 0})
            </h2>
            <FriendsListTable friends={profileFriendsData?.friendslist || []} mode="friends" />
          </Card>
        </div>
      )}

      {/* Friends Section (if viewing someone else's profile) */}
      {!isMyProfile && currentUser && (
        <div className="w-full flex flex-col gap-8">
          <Card className="w-full">
            <h2 className="text-2xl font-bold mb-6 text-game-primary border-b border-game-border pb-2">
              {t('userProfile.friendsOfUser', { username: profile.username })} (
              {profileFriendsData?.friendslist?.length || 0})
            </h2>
            <FriendsListTable
              friends={profileFriendsData?.friendslist || []}
              mode="friends"
              readonly={true}
            />
          </Card>
        </div>
      )}

      {/* Statistics Section - Show for all profiles */}
      {stats && (
        <div className="w-full flex flex-col gap-8">
          <StatsOverview stats={stats} />
          {matchHistory && <MatchHistoryTable history={matchHistory} />}
        </div>
      )}

      {/* Achievements Section */}
      {achievements && <AchievementsGrid achievements={achievements} />}
    </div>
  );
}

// ============================================================================
// Stats Overview Component
// ============================================================================
function StatsOverview({ stats }: { stats: PlayerStats }) {
  const { t } = useTranslation();

  return (
    <Card className="w-full">
      <h2 className="text-2xl font-bold mb-6 text-game-primary border-b border-game-border pb-2">
        {t('userProfile.stats.title')}
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Games Played */}
        <StatCard
          label={String(t('userProfile.stats.gamesPlayed'))}
          value={stats.gamesPlayed}
          icon="🎮"
        />
        {/* Games Won */}
        <StatCard
          label={String(t('userProfile.stats.gamesWon'))}
          value={stats.gamesWon}
          icon="🏆"
        />
        {/* Games Lost */}
        <StatCard
          label={String(t('userProfile.stats.gamesLost'))}
          value={stats.gamesLost}
          icon="💔"
        />
        {/* Games Drawn */}
        <StatCard
          label={String(t('userProfile.stats.gamesDrawn'))}
          value={stats.gamesDraw}
          icon="🤝"
        />
      </div>
      {/* Win Rate */}
      <div className="mt-6 text-center">
        <p className="text-game-secondary">{t('userProfile.stats.winRate')}</p>
        <p className="text-4xl font-bold">{stats.winRate?.toFixed(1)}%</p>
      </div>
    </Card>
  );
}

// ============================================================================
// Stat Card Component (Reusable)
// ============================================================================
function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon?: string;
}) {
  return (
    <div className="bg-game-elevated rounded-lg p-4 text-center">
      {icon && <div className="text-3xl mb-2">{icon}</div>}
      <p className="text-game-secondary text-sm">{label}</p>
      <p className="text-2xl font-bold font-mono text-game-primary">{value}</p>
    </div>
  );
}

// ============================================================================
// Match History Table Component
// ============================================================================
function MatchHistoryTable({ history }: { history: MatchHistoryEntry[] }) {
  const { t } = useTranslation();
  const formatDate = (ms: number) => {
    return new Date(ms).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card className="w-full">
      <h2 className="text-2xl font-bold mb-6 text-game-primary border-b border-game-border pb-2">
        {t('userProfile.matchHistory.title')}
      </h2>

      {history.length === 0 ? (
        <p className="text-game-muted text-center py-8">
          {t('userProfile.matchHistory.noMatches')}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-game-border">
                <th className="text-left py-2 px-4 text-game-secondary font-medium">
                  {t('userProfile.matchHistory.table.date')}
                </th>
                <th className="text-left py-2 px-4 text-game-secondary font-medium">
                  {t('userProfile.matchHistory.table.room')}
                </th>
                <th className="text-left py-2 px-4 text-game-secondary font-medium">
                  {t('userProfile.matchHistory.table.opponent')}
                </th>
                <th className="text-left py-2 px-4 text-game-secondary font-medium">
                  {t('userProfile.matchHistory.table.mode')}
                </th>
                <th className="text-left py-2 px-4 text-game-secondary font-medium">
                  {t('userProfile.matchHistory.table.result')}
                </th>
              </tr>
            </thead>
            <tbody>
              {history.map((match) => (
                <tr
                  key={match.gameId}
                  className="border-b border-game-border hover:bg-game-elevated"
                >
                  <td className="py-3 px-4 text-sm text-game-secondary">
                    {formatDate(match.playedAtMs)}
                  </td>
                  <td className="py-3 px-4 font-medium text-game-primary">{match.roomName}</td>
                  <td className="py-3 px-4 text-game-primary">{match.opponentUsername}</td>
                  <td className="py-3 px-4 text-sm text-game-secondary">
                    {match.mode === '1v1' ? '1 vs 1' : '1 vs 1 vs 1'}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-1 rounded text-sm font-medium ${
                        match.result === 'win'
                          ? 'bg-game-success/15 text-game-success'
                          : match.result === 'loss'
                            ? 'bg-game-danger/15 text-game-danger'
                            : 'bg-game-elevated text-game-secondary'
                      }`}
                    >
                      {match.result.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// ============================================================================
// Achievements Grid Component
// ============================================================================
function AchievementsGrid({ achievements }: { achievements: AchievementEntry[] }) {
  const { t } = useTranslation();
  const recentThresholdMs = 60_000;
  const now = Date.now();

  // Newly unlocked achievements (within last 60s) not yet dismissed
  const [dismissed, setDismissed] = React.useState<Set<string>>(() => {
    const stored = sessionStorage.getItem('seenAchievements');
    return new Set(stored ? JSON.parse(stored) : []);
  });

  const newlyUnlocked = achievements.filter(
    (a) =>
      a.unlockedAtMs !== null && now - a.unlockedAtMs < recentThresholdMs && !dismissed.has(a.key)
  );

  const dismiss = (key: string) => {
    const next = new Set(dismissed).add(key);
    setDismissed(next);
    sessionStorage.setItem('seenAchievements', JSON.stringify([...next]));
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {/* New achievement pop-ups */}
      {newlyUnlocked.map((a) => (
        <div
          key={a.key}
          className="flex items-center justify-between gap-4 px-5 py-4 rounded-xl border border-game-border-accent bg-game-elevated shadow-lg"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">{a.icon}</span>
            <div>
              <p className="text-sm font-semibold text-game-accent">
                {t('userProfile.achievements.unlocked')}
              </p>
              <p className="font-bold text-game-primary">
                {String(t(`userProfile.achievements.list.${a.key}.name`))}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => dismiss(a.key)}
            className="text-game-muted hover:text-game-primary transition-colors text-xl leading-none"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      ))}

      {/* Achievements grid */}
      <Card className="w-full">
        <h2 className="text-2xl font-bold mb-6 text-game-primary border-b border-game-border pb-2">
          {t('userProfile.achievements.title')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {achievements.map((a) => {
            const unlocked = a.unlockedAtMs !== null;
            const name = String(t(`userProfile.achievements.list.${a.key}.name`));
            const description = String(t(`userProfile.achievements.list.${a.key}.description`));
            return (
              <div
                key={a.key}
                title={description}
                className={`flex flex-col items-center gap-2 rounded-xl p-4 text-center transition-colors border ${
                  unlocked
                    ? 'border-game-border-accent bg-game-elevated'
                    : 'border-game-border bg-game-base opacity-40 grayscale'
                }`}
              >
                <span className="text-3xl">{a.icon}</span>
                <p className="text-xs font-semibold text-game-primary leading-tight">{name}</p>
                {unlocked && (
                  <p className="text-[10px] text-game-muted">
                    {new Date(a.unlockedAtMs!).toLocaleDateString()}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
