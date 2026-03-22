import { editProfileSchema, type UserProfile } from '@ft-transcendence/shared-types';
import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import { AvatarUpload } from '../../components/profile/AvatarUpload';
import { Button } from '../../components/ui/Button.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { Input } from '../../components/ui/Input.tsx';
import type { Language } from '../../contexts/LanguageContext';
import { useTranslation } from '../../hooks/useTranslation';
import { api } from '../../lib/api';
import { ApiError } from '../../lib/apiError';
import { queryClient } from '../../lib/queryClient';
import { zodErrorsToFieldErrors } from '../../lib/validation';

/**
 * Personal Information tab component
 */
const LANGUAGES: { code: Language; label: string; flag: string }[] = [
  { code: 'en', label: 'EN', flag: '🇬🇧' },
  { code: 'fr', label: 'FR', flag: '🇫🇷' },
  { code: 'es', label: 'ES', flag: '🇪🇸' },
];

export function PersonalInformationTab({ user }: { user: UserProfile }) {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    firstname: user?.firstname || '',
    lastname: user?.lastname || '',
    username: user?.username || '',
    email: user?.email || '',
    language: (user?.language || 'en') as Language,
  });
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const updateProfileMutation = useMutation({
    mutationFn: (data: Partial<UserProfile>) => api.updateProfile(data, user.id),
    onSuccess: (userData) => {
      queryClient.setQueryData(['user'], userData);
      setFormData({
        firstname: userData.firstname,
        lastname: userData.lastname,
        username: userData.username,
        email: userData.email,
        language: (userData.language || 'en') as Language,
      });
      setMessage({
        text: t('pages.profil.personalInformation.success') as string,
        isError: false,
      });
      setFieldErrors({});
    },
    onError: (error: Error) => {
      if (error instanceof ApiError && error.fieldErrors) {
        setFieldErrors(error.fieldErrors);
        setMessage({ text: 'Please fix the errors below', isError: true });
      } else {
        setMessage({ text: error.message || 'Failed to update profile', isError: true });
      }
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage(null);
    setFieldErrors({});

    const changes: Partial<typeof formData> = {};
    if (formData.firstname !== user?.firstname) changes.firstname = formData.firstname;
    if (formData.lastname !== user?.lastname) changes.lastname = formData.lastname;
    if (formData.username !== user?.username) changes.username = formData.username;
    if (formData.email !== user?.email) changes.email = formData.email;
    if (formData.language !== (user?.language || 'en')) changes.language = formData.language;

    if (Object.keys(changes).length === 0) {
      setMessage({ text: 'No changes to save', isError: true });
      return;
    }

    // Validate only the changed fields
    const validation = editProfileSchema.safeParse(changes);
    if (!validation.success) {
      setFieldErrors(zodErrorsToFieldErrors(validation.error));
      setMessage({ text: 'Please fix the errors below', isError: true });
      return;
    }

    updateProfileMutation.mutate(changes);
  };

  return (
    <div className="flex flex-col gap-6">
      <AvatarUpload user={user} />

      <Card className="w-full">
        <h2 className="text-xl font-semibold mb-4">{t('pages.profil.tabs.personalInformation')}</h2>
        <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
          {message && (
            <div
              className={`p-3 rounded ${message.isError ? 'bg-game-danger/10 text-game-danger border border-game-danger/30' : 'bg-game-success/10 text-game-success border border-game-success/30'}`}
            >
              {message.text}
            </div>
          )}
          <Input
            type="text"
            label={t('pages.profil.personalInformation.firstnameLabel') as string}
            value={formData.firstname}
            onChange={(e) => setFormData({ ...formData, firstname: e.target.value })}
            fullWidth
            error={fieldErrors.firstname}
          />
          <Input
            type="text"
            label={t('pages.profil.personalInformation.lastnameLabel') as string}
            value={formData.lastname}
            onChange={(e) => setFormData({ ...formData, lastname: e.target.value })}
            fullWidth
            error={fieldErrors.lastname}
          />
          <Input
            type="text"
            label={t('pages.profil.personalInformation.usernameLabel') as string}
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            fullWidth
            error={fieldErrors.username}
          />
          <Input
            type="email"
            label={t('pages.profil.personalInformation.emailLabel') as string}
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            fullWidth
            error={fieldErrors.email}
          />

          {/* Language selector */}
          <div>
            <p className="text-sm font-medium text-game-primary mb-2">
              {t('common.language') as string}
            </p>
            <div className="flex gap-2">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setFormData({ ...formData, language: lang.code })}
                  disabled={updateProfileMutation.isPending}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium border transition-colors ${
                    formData.language === lang.code
                      ? 'bg-game-accent text-game-base border-game-accent'
                      : 'bg-game-elevated text-game-secondary border-game-border hover:border-game-accent hover:text-game-primary'
                  }`}
                >
                  <span>{lang.flag}</span>
                  <span>{lang.label}</span>
                </button>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={updateProfileMutation.isPending}
          >
            {updateProfileMutation.isPending
              ? (t('common.loading') as string)
              : (t('pages.profil.personalInformation.submit') as string)}
          </Button>
        </form>
      </Card>
    </div>
  );
}
