import {
  AVATAR_ALLOWED_MIME_TYPES,
  AVATAR_MAX_SIZE_BYTES,
  type UserProfile,
} from '@ft-transcendence/shared-types';
import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type ChangeEvent } from 'react';

import { useTranslation } from '../../hooks/useTranslation';
import { api } from '../../lib/api';
import { ApiError } from '../../lib/apiError';
import { queryClient } from '../../lib/queryClient';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface AvatarUploadProps {
  user: UserProfile;
}

/**
 * Avatar upload component for user profile
 */
export function AvatarUpload({ user }: AvatarUploadProps) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const uploadMutation = useMutation({
    mutationFn: api.uploadAvatar,
    onSuccess: (data) => {
      // Update user in cache with new avatar
      queryClient.setQueryData(['user'], (prev: UserProfile | undefined) =>
        prev ? { ...prev, avatar: data.avatar, avatarUrl: data.avatarUrl } : prev
      );
      setMessage({
        text: t('pages.profil.avatar.success') as string,
        isError: false,
      });
      setPreviewUrl(null);
    },
    onError: (error: Error) => {
      if (error instanceof ApiError) {
        setMessage({ text: error.message, isError: true });
      } else {
        setMessage({
          text: t('pages.profil.avatar.uploadError') as string,
          isError: true,
        });
      }
      setPreviewUrl(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteAvatar,
    onSuccess: () => {
      // Update user in cache to use default avatar
      queryClient.setQueryData(['user'], (prev: UserProfile | undefined) =>
        prev ? { ...prev, avatar: null, avatarUrl: '/avatars/default.webp' } : prev
      );
      setMessage({
        text: t('pages.profil.avatar.removeSuccess') as string,
        isError: false,
      });
    },
    onError: (error: Error) => {
      if (error instanceof ApiError) {
        setMessage({ text: error.message, isError: true });
      } else {
        setMessage({
          text: t('pages.profil.avatar.removeError') as string,
          isError: true,
        });
      }
    },
  });

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMessage(null);

    // Validate file type
    if (
      !AVATAR_ALLOWED_MIME_TYPES.includes(file.type as (typeof AVATAR_ALLOWED_MIME_TYPES)[number])
    ) {
      setMessage({
        text: t('pages.profil.avatar.invalidType', {
          types: AVATAR_ALLOWED_MIME_TYPES.join(', '),
        }) as string,
        isError: true,
      });
      return;
    }

    // Validate file size
    if (file.size > AVATAR_MAX_SIZE_BYTES) {
      setMessage({
        text: t('pages.profil.avatar.tooLarge', {
          size: (AVATAR_MAX_SIZE_BYTES / 1024 / 1024).toString(),
        }) as string,
        isError: true,
      });
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload file
    uploadMutation.mutate(file);

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleChooseFile = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveAvatar = () => {
    setMessage(null);
    deleteMutation.mutate();
  };

  const isPending = uploadMutation.isPending || deleteMutation.isPending;
  const hasCustomAvatar = user.avatar !== null;

  return (
    <Card className="w-full">
      <h2 className="text-xl font-semibold mb-4">{t('pages.profil.avatar.title')}</h2>

      {message && (
        <div
          className={`p-3 rounded mb-4 ${
            message.isError
              ? 'bg-red-50 text-red-800 border border-red-200'
              : 'bg-green-50 text-green-800 border border-green-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative">
          {previewUrl ? (
            <img src={previewUrl} alt="Preview" className="w-32 h-32 rounded-full object-cover" />
          ) : (
            <Avatar user={user} size="xl" />
          )}
          {isPending && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-full">
              <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept={AVATAR_ALLOWED_MIME_TYPES.join(',')}
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button type="button" variant="primary" onClick={handleChooseFile} disabled={isPending}>
            {uploadMutation.isPending
              ? (t('pages.profil.avatar.uploading') as string)
              : (t('pages.profil.avatar.upload') as string)}
          </Button>
          {hasCustomAvatar && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleRemoveAvatar}
              disabled={isPending}
            >
              {deleteMutation.isPending
                ? (t('pages.profil.avatar.removing') as string)
                : (t('pages.profil.avatar.remove') as string)}
            </Button>
          )}
          <p className="text-sm text-game-muted">
            {t('pages.profil.avatar.helpText', {
              size: (AVATAR_MAX_SIZE_BYTES / 1024 / 1024).toString(),
              formats: 'JPEG, PNG, WebP, GIF',
            })}
          </p>
        </div>
      </div>
    </Card>
  );
}
