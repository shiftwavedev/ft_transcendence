import { QueryClient } from '@tanstack/react-query';

/**
 * TanStack Query client configuration
 *
 * Optimized configuration:
 * - No automatic retry (explicit error handling)
 * - Refetch disabled by default (controlled data)
 * - Short cache to avoid stale data
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
    },
    mutations: {
      retry: false,
    },
  },
});
