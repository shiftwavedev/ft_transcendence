import type {
  UserProfile,
  PlayerStats,
  MatchHistoryEntry,
  AchievementEntry,
} from '@ft-transcendence/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';

import { FriendsListTable } from '../components/friends/FriendsListTable';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTranslation } from '../hooks/useTranslation';
import { api } from '../lib/api';
import { AchievementsGrid } from './profile/AchievementsGrid';
import { MatchHistoryTable } from './profile/MatchHistoryTable';
import { StatsOverview } from './profile/StatsOverview';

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
    queryFn: api.getMyFriends,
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
    mutationFn: api.removeFriend,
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
