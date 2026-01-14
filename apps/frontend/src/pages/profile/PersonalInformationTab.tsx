import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import { Button } from '../../components/ui/Button.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { Input } from '../../components/ui/Input.tsx';
import type { useAuth } from '../../hooks/useAuth';
import { api } from '../../lib/api';
import { queryClient } from '../../lib/queryClient';

/**
 * Personal Information tab component
 */
export function PersonalInformationTab({
  user,
}: {
  user: NonNullable<ReturnType<typeof useAuth>['user']>;
}) {
  const [formData, setFormData] = useState({
    firstname: user?.firstname || '',
    lastname: user?.lastname || '',
    username: user?.username || '',
    email: user?.email || '',
  });
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const updateProfileMutation = useMutation({
    mutationFn: api.updateProfile,
    onSuccess: (userData) => {
      queryClient.setQueryData(['user'], userData);
      setFormData({
        firstname: userData.firstname,
        lastname: userData.lastname,
        username: userData.username,
        email: userData.email,
      });
      setMessage({ text: 'Profile updated successfully', isError: false });
    },
    onError: (error: Error) => {
      setMessage({ text: error.message || 'Failed to update profile', isError: true });
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage(null);

    const changes: Partial<typeof formData> = {};
    if (formData.firstname !== user?.firstname) changes.firstname = formData.firstname;
    if (formData.lastname !== user?.lastname) changes.lastname = formData.lastname;
    if (formData.username !== user?.username) changes.username = formData.username;
    if (formData.email !== user?.email) changes.email = formData.email;

    if (Object.keys(changes).length === 0) {
      setMessage({ text: 'No changes to save', isError: true });
      return;
    }

    updateProfileMutation.mutate(changes);
  };

  return (
    <Card className="w-full">
      <h2 className="text-xl font-semibold mb-4">Personal Information</h2>
      <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
        {message && (
          <div
            className={`p-3 rounded ${message.isError ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-green-50 text-green-800 border border-green-200'}`}
          >
            {message.text}
          </div>
        )}
        <Input
          type="text"
          label="First Name"
          value={formData.firstname}
          onChange={(e) => setFormData({ ...formData, firstname: e.target.value })}
          fullWidth
        />
        <Input
          type="text"
          label="Last Name"
          value={formData.lastname}
          onChange={(e) => setFormData({ ...formData, lastname: e.target.value })}
          fullWidth
        />
        <Input
          type="text"
          label="Username"
          value={formData.username}
          onChange={(e) => setFormData({ ...formData, username: e.target.value })}
          fullWidth
        />
        <Input
          type="email"
          label="Email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          fullWidth
        />
        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={updateProfileMutation.isPending}
        >
          {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
        </Button>
      </form>
    </Card>
  );
}
