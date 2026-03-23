import type { AdminEditUserBody, AdminUserEntry } from '@ft-transcendence/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { api } from '../lib/api';
import type { PaginatedResult } from '../pages/admin-dashboard/AdminDashboardTables';

export function useAdminUsers(page: number, pageSize: number) {
  const queryClient = useQueryClient();

  const [editTarget, setEditTarget] = useState<AdminUserEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserEntry | null>(null);
  const [editForm, setEditForm] = useState<AdminEditUserBody>({});
  const [editError, setEditError] = useState<string | null>(null);

  const { data: usersResult } = useQuery<PaginatedResult<AdminUserEntry>>({
    queryKey: ['adminUsers', page],
    queryFn: () => api.getAdminUsers(pageSize, page * pageSize),
  });

  const editMutation = useMutation({
    mutationFn: ({ userId, body }: { userId: number; body: AdminEditUserBody }) =>
      api.editAdminUser(userId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
      setEditTarget(null);
      setEditError(null);
    },
    onError: (err: Error) => {
      setEditError(err.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (userId: number) => api.deleteAdminUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
      setDeleteTarget(null);
    },
  });

  const handleOpenEdit = (target: AdminUserEntry) => {
    setEditTarget(target);
    setEditError(null);
    setEditForm({
      username: target.username,
      email: target.email,
      firstname: target.firstname,
      lastname: target.lastname,
      role: target.role as 'user' | 'admin',
    });
  };

  const handleSubmitEdit = () => {
    if (!editTarget) return;
    editMutation.mutate({ userId: editTarget.id, body: editForm });
  };

  return {
    usersResult,
    editTarget,
    setEditTarget,
    deleteTarget,
    setDeleteTarget,
    editForm,
    setEditForm,
    editError,
    editMutation,
    deleteMutation,
    handleOpenEdit,
    handleSubmitEdit,
  };
}
