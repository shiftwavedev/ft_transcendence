import { type UserProfile } from '@ft-transcendence/shared-types';

const API_BASE = import.meta.env.VITE_API_BASE || '';

interface AvatarProps {
  user: Pick<UserProfile, 'username' | 'avatarUrl'>;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeClasses = {
  sm: 'w-8 h-8',
  md: 'w-12 h-12',
  lg: 'w-24 h-24',
  xl: 'w-32 h-32',
};

/**
 * Avatar component to display user profile picture
 */
export function Avatar({ user, size = 'md', className = '' }: AvatarProps) {
  const avatarSrc = user.avatarUrl.startsWith('/')
    ? `${API_BASE}${user.avatarUrl}`
    : user.avatarUrl;

  return (
    <img
      src={avatarSrc}
      alt={`${user.username}'s avatar`}
      className={`${sizeClasses[size]} rounded-full object-cover ${className}`}
    />
  );
}
