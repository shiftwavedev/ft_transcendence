import { loginSchema } from '@ft-transcendence/shared-types';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';
import { DevUserSelector } from '../dev/DevUserSelector';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

/**
 * Login form component with Zod validation
 *
 * @example
 * ```tsx
 * <LoginForm />
 * ```
 */
export function LoginForm() {
  const { t } = useTranslation();
  const { login, isLoggingIn } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});
    setApiError('');
    setSuccessMessage('');

    const result = loginSchema.safeParse(formData);

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        if (issue.path[0]) {
          fieldErrors[issue.path[0].toString()] = issue.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    try {
      await login(result.data);
      setSuccessMessage(t('pages.login.success', { username: result.data.username }) as string);
      setTimeout(() => {
        navigate('/profile');
      }, 1000);
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Login failed. Please try again.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DevUserSelector
        onSelectUser={(user) =>
          setFormData({
            username: user.username,
            password: user.password,
          })
        }
        disabled={isLoggingIn}
      />

      {apiError && (
        <div className="p-3 rounded-md bg-game-danger/10 border border-game-danger/30 text-game-danger text-sm">
          {apiError}
        </div>
      )}

      {successMessage && (
        <div className="p-3 rounded-md bg-game-success/10 border border-game-success/30 text-game-success text-sm">
          {successMessage}
        </div>
      )}

      <Input
        label={t('pages.login.usernameLabel') as string}
        type="text"
        value={formData.username}
        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
        error={errors.username}
        disabled={isLoggingIn}
        fullWidth
        autoComplete="username"
      />

      <Input
        label={t('pages.login.passwordLabel') as string}
        type="password"
        value={formData.password}
        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
        error={errors.password}
        disabled={isLoggingIn}
        fullWidth
        autoComplete="current-password"
      />

      <Button type="submit" variant="primary" fullWidth disabled={isLoggingIn}>
        {isLoggingIn
          ? (t('pages.login.submitting') as string)
          : (t('pages.login.submit') as string)}
      </Button>
    </form>
  );
}
