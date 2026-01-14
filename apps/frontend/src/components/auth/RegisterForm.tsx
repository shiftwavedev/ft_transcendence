import { registerSchema } from '@ft-transcendence/shared-types';
import { useState, type FormEvent } from 'react';

import { useAuth } from '../../hooks/useAuth';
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
  const { register, isRegistering } = useAuth();
  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    username: '',
    email: '',
    password: '',
    consentPrivacyPolicy: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});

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

    register(result.data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="First Name"
          type="text"
          value={formData.firstname}
          onChange={(e) => setFormData({ ...formData, firstname: e.target.value })}
          error={errors.firstname}
          disabled={isRegistering}
          fullWidth
          autoComplete="given-name"
        />

        <Input
          label="Last Name"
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
        label="Username"
        type="text"
        value={formData.username}
        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
        error={errors.username}
        disabled={isRegistering}
        fullWidth
        autoComplete="username"
      />

      <Input
        label="Email"
        type="email"
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        error={errors.email}
        disabled={isRegistering}
        fullWidth
        autoComplete="email"
      />

      <Input
        label="Password"
        type="password"
        value={formData.password}
        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
        error={errors.password}
        disabled={isRegistering}
        fullWidth
        autoComplete="new-password"
      />

      <Checkbox
        label="I accept the privacy policy"
        checked={formData.consentPrivacyPolicy}
        onChange={(e) => setFormData({ ...formData, consentPrivacyPolicy: e.target.checked })}
        error={errors.consentPrivacyPolicy}
        disabled={isRegistering}
      />

      <Button type="submit" variant="primary" fullWidth disabled={isRegistering}>
        {isRegistering ? 'Creating account...' : 'Create account'}
      </Button>
    </form>
  );
}
