import { deleteAccountSchema } from '@ft-transcendence/shared-types';
import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { useAuth } from '../../hooks/useAuth';
import { useFormMessage } from '../../hooks/useFormMessage';
import { useTranslation } from '../../hooks/useTranslation';
import { api } from '../../lib/api';
import { ApiError } from '../../lib/apiError';
import { zodErrorsToFieldErrors } from '../../lib/validation';

/**
 * Delete Account tab component
 */
export function DeleteAccountTab() {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const { message, setSuccess, setError, clear } = useFormMessage();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { logout } = useAuth();

  const deleteAccountMutation = useMutation({
    mutationFn: api.deleteAccount,
    onSuccess: () => {
      setSuccess('Account deleted successfully. Redirecting...');
      setTimeout(() => {
        logout();
      }, 1500);
    },
    onError: (error: Error) => {
      if (error instanceof ApiError && error.fieldErrors) {
        setFieldErrors(error.fieldErrors);
        setError('Please fix the errors below');
      } else {
        setError(error.message || 'Failed to delete account');
      }
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clear();
    setFieldErrors({});

    // Validate with Zod schema
    const validation = deleteAccountSchema.safeParse({ password });
    if (!validation.success) {
      setFieldErrors(zodErrorsToFieldErrors(validation.error));
      setError('Please fix the errors below');
      return;
    }

    const confirmed = window.confirm(t('pages.profil.deleteAccount.confirmDialog') as string);

    if (!confirmed) {
      return;
    }

    deleteAccountMutation.mutate({ password });
  };

  return (
    <Card className="w-full">
      <h2 className="text-xl font-semibold mb-4 text-game-danger">
        {t('pages.profil.tabs.deleteAccount')}
      </h2>
      <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
        {message && (
          <Alert variant={message.isError ? 'error' : 'success'} className="mb-2">
            {message.text}
          </Alert>
        )}
        <div className="mb-4 p-4 bg-game-danger/10 border border-game-danger/30 rounded-lg">
          <p className="text-game-danger font-semibold mb-2">
            {t('pages.profil.deleteAccount.warning')}
          </p>
          <p className="text-sm text-game-danger/80">
            {t('pages.profil.deleteAccount.warningDesc')}
          </p>
        </div>
        <Input
          type="password"
          label={t('pages.profil.deleteAccount.passwordLabel') as string}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          fullWidth
          error={fieldErrors.password}
        />
        <Button type="submit" variant="danger" fullWidth disabled={deleteAccountMutation.isPending}>
          {deleteAccountMutation.isPending
            ? (t('pages.profil.deleteAccount.deleting') as string)
            : (t('pages.profil.deleteAccount.submit') as string)}
        </Button>
      </form>
    </Card>
  );
}
