"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useQueryClient } from "@tanstack/react-query";

export function ReactQueryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState(() => {
    const client = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 5 * 60 * 1000, // 5 minutes
          gcTime: 10 * 60 * 1000, // 10 minutes
          retry: 3,
          refetchOnWindowFocus: false,
          refetchOnReconnect: true,
          refetchOnMount: false,
        },
      },
    });

    return client;
  });

  return (
    <QueryClientProvider client={queryClient}>
      <ReactQueryAuthSync />
      {children}
    </QueryClientProvider>
  );
}

function ReactQueryAuthSync() {
  const queryClient = useQueryClient();
  useEffect(() => {
    let previousOwner: string | null | undefined;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const owner = session?.user.id ?? null;
      if (previousOwner !== undefined && owner !== previousOwner) {
        // Drop all account data on identity change (including switching accounts).
        queryClient.clear();
      }
      previousOwner = owner;
    });
    return () => {
      listener?.subscription.unsubscribe();
    };
  }, [queryClient]);
  return null;
}
