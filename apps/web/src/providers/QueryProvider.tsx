import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/** Queries read the device, so they run offline, never go stale by themselves and are not retried. */
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { networkMode: "always", staleTime: Number.POSITIVE_INFINITY, retry: false },
      mutations: { networkMode: "always", retry: false },
    },
  });

const queryClient = createQueryClient();

export function QueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
