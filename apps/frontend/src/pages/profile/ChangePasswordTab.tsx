import { changePasswordSchema } from '@ft-transcendence/shared-types';
import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { useFormMessage } from '../../hooks/useFormMessage';
import { useTranslation } from '../../hooks/useTranslation';
import { api } from '../../lib/api';
import { ApiError } from '../../lib/apiError';
import { zodErrorsToFieldErrors } from '../../lib/validation';

/**
 * Change Password tab component
 */
export function ChangePasswordTab() {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    oldPassword: '',
    newPassword: '',
    newPasswordConfirm: '',
  });
  const { message, setSuccess, setError, clear } = useFormMessage();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const changePasswordMutation = useMutation({
    mutationFn: api.changePassword,
    onSuccess: () => {
      setFormData({ oldPassword: '', newPassword: '', newPasswordConfirm: '' });
      setSuccess(t('pages.profil.changePassword.success') as string);
      setFieldErrors({});
    },
    onError: (error: Error) => {
      if (error instanceof ApiError && error.fieldErrors) {
        setFieldErrors(error.fieldErrors);
        setError('Please fix the errors below');
      } else {
        setError(error.message || 'Failed to change password');
      }
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clear();
    setFieldErrors({});

    // Validate with Zod schema (includes password match validation)
    const validation = changePasswordSchema.safeParse(formData);
    if (!validation.success) {
      setFieldErrors(zodErrorsToFieldErrors(validation.error));
      setError('Please fix the errors below');
      return;
    }

    changePasswordMutation.mutate({
      oldPassword: formData.oldPassword,
      newPassword: formData.newPassword,
      newPasswordConfirm: formData.newPasswordConfirm,
    });
  };

  return (
    <Card className="w-full">
      <h2 className="text-xl font-semibold mb-4">{t('pages.profil.tabs.changePassword')}</h2>
      <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
        {message && <Alert variant={message.isError ? 'error' : 'success'}>{message.text}</Alert>}
        <Input
          type="password"
          label={t('pages.profil.changePassword.oldPasswordLabel') as string}
          value={formData.oldPassword}
          onChange={(e) => setFormData({ ...formData, oldPassword: e.target.value })}
          fullWidth
          error={fieldErrors.oldPassword}
          autoComplete="current-password"
        />
        <Input
          type="password"
          label={t('pages.profil.changePassword.newPasswordLabel') as string}
          value={formData.newPassword}
          onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
          fullWidth
          error={fieldErrors.newPassword}
          autoComplete="new-password"
        />
        <Input
          type="password"
          label={t('pages.profil.changePassword.newPasswordConfirmLabel') as string}
          value={formData.newPasswordConfirm}
          onChange={(e) => setFormData({ ...formData, newPasswordConfirm: e.target.value })}
          fullWidth
          error={fieldErrors.newPasswordConfirm}
          autoComplete="new-password"
        />
        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={changePasswordMutation.isPending}
        >
          {changePasswordMutation.isPending
            ? (t('common.changing') as string)
            : (t('pages.profil.changePassword.submit') as string)}
        </Button>
      </form>
    </Card>
  );
}
