import { deleteAccountSchema } from '@ft-transcendence/shared-types';
import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import { Button } from '../../components/ui/Button.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../lib/api';
import { ApiError } from '../../lib/apiError';
import { zodErrorsToFieldErrors } from '../../lib/validation';

/**
 * Delete Account tab component
 */
export function DeleteAccountTab() {
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { logout } = useAuth();

  const deleteAccountMutation = useMutation({
    mutationFn: api.deleteAccount,
    onSuccess: () => {
      setMessage({ text: 'Account deleted successfully. Redirecting...', isError: false });
      setTimeout(() => {
        logout();
      }, 1500);
    },
    onError: (error: Error) => {
      if (error instanceof ApiError && error.fieldErrors) {
        setFieldErrors(error.fieldErrors);
        setMessage({ text: 'Please fix the errors below', isError: true });
      } else {
        setMessage({ text: error.message || 'Failed to delete account', isError: true });
      }
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage(null);
    setFieldErrors({});

    // Validate with Zod schema
    const validation = deleteAccountSchema.safeParse({ password });
    if (!validation.success) {
      setFieldErrors(zodErrorsToFieldErrors(validation.error));
      setMessage({ text: 'Please fix the errors below', isError: true });
      return;
    }

    const confirmed = window.confirm(
      '⚠️ WARNING: This action cannot be undone!\n\n' +
        'All your data will be permanently deleted.\n\n' +
        'Are you absolutely sure you want to delete your account?'
    );

    if (!confirmed) {
      return;
    }

    deleteAccountMutation.mutate({ password });
  };

  return (
    <Card className="w-full">
      <h2 className="text-xl font-semibold mb-4 text-red-600">Delete Account</h2>
      <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
        {message && (
          <div
            className={`p-3 rounded ${message.isError ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-green-50 text-green-800 border border-green-200'}`}
          >
            {message.text}
          </div>
        )}
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 font-semibold mb-2">
            ⚠️ Warning: This action is irreversible!
          </p>
          <p className="text-sm text-red-700">
            Deleting your account will permanently remove all your data, including your profile,
            settings, and activity history. This action cannot be undone.
          </p>
        </div>
        <Input
          type="password"
          label="Confirm with your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          fullWidth
          error={fieldErrors.password}
        />
        <Button type="submit" variant="danger" fullWidth disabled={deleteAccountMutation.isPending}>
          {deleteAccountMutation.isPending ? 'Deleting...' : 'Delete My Account'}
        </Button>
      </form>
    </Card>
  );
}
