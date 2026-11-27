import { httpBatchLink, httpLink, splitLink } from "@trpc/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import superjson from "superjson";
import { apiUrl } from "@/lib/api-url";
import { takeHeroPrefetch } from "@/lib/hero-prefetch";
import { trpc } from "./trpcClient";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Catalog data changes slowly; avoid refetch storms on focus/remount.
      staleTime: 5 * 60_000,
      gcTime: 30 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
const linkOptions = {
  url: `${apiUrl}/api/trpc`,
  transformer: superjson,
  fetch(input: RequestInfo | URL, init?: RequestInit) {
    const prefetched = takeHeroPrefetch(String(input));
    if (prefetched) return prefetched;
    return globalThis.fetch(input, {
      ...(init ?? {}),
      credentials: "include",
    });
  },
};

const trpcClient = trpc.createClient({
  links: [
    // Queries marked `context: { skipBatch: true }` (the home hero) get their own
    // request, so they are not held back by the slowest query in a batch.
    splitLink({
      condition: (op) => op.context.skipBatch === true,
      true: httpLink(linkOptions),
      false: httpBatchLink(linkOptions),
    }),
  ],
});

export function TRPCProvider({ children }: { children: ReactNode }) {
  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
}
