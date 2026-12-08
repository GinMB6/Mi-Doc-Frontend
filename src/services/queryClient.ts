import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 15 * 60_000,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      refetchOnMount: true,
      retry: false,
      structuralSharing: true,
    },
    mutations: {
      retry: false,
    },
  },
})

export function limpiarQueryCache(): void {
  void queryClient.cancelQueries()
  queryClient.clear()
}