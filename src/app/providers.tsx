'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';

// refetchOnWindowFocus keeps volatile data fresh: re-entering the tab or route
// re-pulls the latest server state (e.g. a guest that just confirmed via their
// public invitation). staleTime 0 means a focus event always triggers a refetch.
export const queryClientOptions = {
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
      staleTime: 0,
      retry: 1,
    },
  },
} as const;

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient(queryClientOptions));
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
