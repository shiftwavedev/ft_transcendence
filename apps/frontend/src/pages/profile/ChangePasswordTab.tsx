import { changePasswordSchema } from '@ft-transcendence/shared-types';
import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import { Button } from '../../components/ui/Button.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { api } from '../../lib/api';
import { ApiError } from '../../lib/apiError';
import { zodErrorsToFieldErrors } from '../../lib/validation';

/**
 * Change Password tab component
 */
export function ChangePasswordTab() {
  const [formData, setFormData] = useState({
    oldPassword: '',
    newPassword: '',
    newPasswordConfirm: '',
  });
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const changePasswordMutation = useMutation({
    mutationFn: api.changePassword,
    onSuccess: () => {
      setFormData({ oldPassword: '', newPassword: '', newPasswordConfirm: '' });
      setMessage({ text: 'Password changed successfully', isError: false });
      setFieldErrors({});
    },
    onError: (error: Error) => {
      if (error instanceof ApiError && error.fieldErrors) {
        setFieldErrors(error.fieldErrors);
        setMessage({ text: 'Please fix the errors below', isError: true });
      } else {
        setMessage({ text: error.message || 'Failed to change password', isError: true });
      }
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage(null);
    setFieldErrors({});

    // Validate with Zod schema (includes password match validation)
    const validation = changePasswordSchema.safeParse(formData);
    if (!validation.success) {
      setFieldErrors(zodErrorsToFieldErrors(validation.error));
      setMessage({ text: 'Please fix the errors below', isError: true });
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
      <h2 className="text-xl font-semibold mb-4">Change Password</h2>
      <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
        {message && (
          <div
            className={`p-3 rounded ${message.isError ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-green-50 text-green-800 border border-green-200'}`}
          >
            {message.text}
          </div>
        )}
        <Input
          type="password"
          label="Current Password"
          value={formData.oldPassword}
          onChange={(e) => setFormData({ ...formData, oldPassword: e.target.value })}
          fullWidth
          error={fieldErrors.oldPassword}
        />
        <Input
          type="password"
          label="New Password"
          value={formData.newPassword}
          onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
          fullWidth
          error={fieldErrors.newPassword}
        />
        <Input
          type="password"
          label="Confirm New Password"
          value={formData.newPasswordConfirm}
          onChange={(e) => setFormData({ ...formData, newPasswordConfirm: e.target.value })}
          fullWidth
          error={fieldErrors.newPasswordConfirm}
        />
        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={changePasswordMutation.isPending}
        >
          {changePasswordMutation.isPending ? 'Changing...' : 'Change Password'}
        </Button>
      </form>
    </Card>
  );
}
