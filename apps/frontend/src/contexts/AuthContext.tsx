import type { RegisterInfos, UserProfile } from '@ft-transcendence/shared-types';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createContext, type ReactNode } from 'react';

import { api } from '../lib/api';
import { queryClient } from '../lib/queryClient';

interface AuthContextType {
  user: UserProfile | null | undefined;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: { username: string; password: string }) => Promise<void>;
  logout: () => void;
  register: (data: RegisterInfos) => Promise<void>;
  isLoggingIn: boolean;
  isLoggingOut: boolean;
  isRegistering: boolean;
}

/**
 * AuthContext for global authentication state
 *
 * Uses TanStack Query as single source of truth (no useState)
 * TanStack Query cache replaces local state completely
 */
export const AuthContext = createContext<AuthContextType | null>(null);

/**
 * AuthProvider component for authentication context
 *
 * Architecture:
 * - useQuery(['user']) to read user state from cache
 * - useMutation to modify cache (login/logout/register)
 * - queryClient.setQueryData to update cache directly
 *
 * Benefits:
 * - No state duplication (no useState)
 * - Automatic synchronization across components
 * - Automatic loading state management
 * - Persistent cache during session
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: user, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: api.getCurrentUser,
    staleTime: 10_000,
    refetchInterval: (query) => (query.state.data ? 10_000 : false),
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchOnMount: true,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: api.login,
    onSuccess: (userData) => {
      queryClient.setQueryData(['user'], userData);
    },
  });

  const registerMutation = useMutation({
    mutationFn: api.register,
    onSuccess: (userData) => {
      queryClient.setQueryData(['user'], userData);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      queryClient.setQueryData(['user'], null);
      queryClient.invalidateQueries();
    },
  });

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login: async (credentials) => {
      await loginMutation.mutateAsync(credentials);
    },
    logout: logoutMutation.mutate,
    register: async (data) => {
      await registerMutation.mutateAsync(data);
    },
    isLoggingIn: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    isRegistering: registerMutation.isPending,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
