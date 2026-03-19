import { registerSchema } from '@ft-transcendence/shared-types';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';
import { DevUserSelector } from '../dev/DevUserSelector';
import { Button } from '../ui/Button';
import { Checkbox } from '../ui/Checkbox';
import { Input } from '../ui/Input';

/**
 * Register form component with Zod validation
 *
 * @example
 * ```tsx
 * <RegisterForm />
 * ```
 */
export function RegisterForm() {
  const { t } = useTranslation();
  const { register, isRegistering } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    username: '',
    email: '',
    password: '',
    consentPrivacyPolicy: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});
    setApiError('');
    setSuccessMessage('');

    const result = registerSchema.safeParse(formData);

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
      await register(result.data);
      setSuccessMessage(t('pages.register.success', { username: result.data.username }) as string);
      setTimeout(() => {
        navigate('/profile');
      }, 1500);
    } catch (error) {
      setApiError(
        error instanceof Error ? error.message : 'Registration failed. Please try again.'
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DevUserSelector
        onSelectUser={(user) =>
          setFormData({
            firstname: user.firstname || '',
            lastname: user.lastname || '',
            username: user.username,
            email: user.email || '',
            password: user.password,
            consentPrivacyPolicy: true,
          })
        }
        disabled={isRegistering}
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

      <div className="grid grid-cols-2 gap-4">
        <Input
          label={t('pages.register.firstnameLabel') as string}
          type="text"
          value={formData.firstname}
          onChange={(e) => setFormData({ ...formData, firstname: e.target.value })}
          error={errors.firstname}
          disabled={isRegistering}
          fullWidth
          autoComplete="given-name"
        />

        <Input
          label={t('pages.register.lastnameLabel') as string}
          type="text"
          value={formData.lastname}
          onChange={(e) => setFormData({ ...formData, lastname: e.target.value })}
          error={errors.lastname}
          disabled={isRegistering}
          fullWidth
          autoComplete="family-name"
        />
      </div>

      <Input
        label={t('pages.register.usernameLabel') as string}
        type="text"
        value={formData.username}
        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
        error={errors.username}
        disabled={isRegistering}
        fullWidth
        autoComplete="username"
      />

      <Input
        label={t('pages.register.emailLabel') as string}
        type="email"
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        error={errors.email}
        disabled={isRegistering}
        fullWidth
        autoComplete="email"
      />

      <Input
        label={t('pages.register.passwordLabel') as string}
        type="password"
        value={formData.password}
        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
        error={errors.password}
        disabled={isRegistering}
        fullWidth
        autoComplete="new-password"
      />

      <Checkbox
        label={t('pages.register.consentLabel') as string}
        checked={formData.consentPrivacyPolicy}
        onChange={(e) => setFormData({ ...formData, consentPrivacyPolicy: e.target.checked })}
        error={errors.consentPrivacyPolicy}
        disabled={isRegistering}
      />

      <Button type="submit" variant="primary" fullWidth disabled={isRegistering}>
        {isRegistering
          ? (t('pages.register.submitting') as string)
          : (t('pages.register.submit') as string)}
      </Button>
    </form>
  );
}
