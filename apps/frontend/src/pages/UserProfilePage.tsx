import type { UserProfile } from '@ft-transcendence/shared-types';
import { userProfileSchema } from '@ft-transcendence/shared-types';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';

import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { api } from '../lib/api';

export function UserProfilePage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { username } = useParams<{ username: string }>();

  const {
    data: profile,
    isLoading,
    error,
  } = useQuery<UserProfile>({
    queryKey: ['publicProfile', username],
    queryFn: () => api.getUserProfile(username!),
    enabled: !!username,
  });

  if (isLoading) return <div>Chargement...</div>;
  if (error) return <div>Utilisateur non trouvé</div>;

  return (
    <div className="public-profile-page">
      <img src={profile?.avatarUrl} alt={profile?.username} />
      <h1>
        {profile?.firstname} {profile?.lastname}
      </h1>
      <p>@{profile?.username}</p>
    </div>
  );
}
