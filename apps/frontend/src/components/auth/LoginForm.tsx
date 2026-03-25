import { loginSchema } from '@ft-transcendence/shared-types';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';
import { zodErrorsToFieldErrors } from '../../lib/validation';
import { DevUserSelector } from '../dev/DevUserSelector';
import { Alert } from '../ui/Alert';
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
      setErrors(zodErrorsToFieldErrors(result.error));
      return;
    }

    try {
      await login(result.data);
      setSuccessMessage(t('pages.login.success', { username: result.data.username }));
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

      {/* Messages */}
      {apiError && <Alert variant="error">{apiError}</Alert>}
      {successMessage && <Alert variant="success">{successMessage}</Alert>}

      {/* Input Fields */}
      <Input
        label={t('pages.login.usernameLabel')}
        type="text"
        value={formData.username}
        onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase() })}
        error={errors.username}
        disabled={isLoggingIn}
        fullWidth
        autoComplete="username"
      />

      <Input
        label={t('pages.login.passwordLabel')}
        type="password"
        value={formData.password}
        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
        error={errors.password}
        disabled={isLoggingIn}
        fullWidth
        autoComplete="current-password"
      />

      {/* Submit */}
      <Button type="submit" variant="primary" fullWidth disabled={isLoggingIn}>
        {isLoggingIn ? t('pages.login.submitting') : t('pages.login.submit')}
      </Button>
    </form>
  );
}
