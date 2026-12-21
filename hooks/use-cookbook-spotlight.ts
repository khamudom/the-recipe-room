"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { recipeKeys } from "@/lib/recipe-keys";
import { supabase } from "@/lib/supabase";
import { changeCookbookSpotlight, readCookbookSpotlight } from "@/lib/cookbook-spotlight-data";
import type { SpotlightChange } from "@/lib/cookbook-spotlight";
import { getLibraryPage } from "@/lib/recipe-library";

const spotlightKey = (owner?: string) => [...recipeKeys.all, "spotlight", owner] as const;

export function useCookbookSpotlight(owner?: string) {
  return useQuery({
    queryKey: spotlightKey(owner),
    enabled: !!owner,
    queryFn: ({ signal }) => readCookbookSpotlight(supabase, owner!, signal),
    retry: false,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
}

export function useCookbookSpotlightChange(owner: string) {
  const client = useQueryClient();
  const key = spotlightKey(owner);
  return useMutation({
    networkMode: "always",
    onMutate: async () => { await client.cancelQueries({ queryKey: key }); },
    mutationFn: (change: SpotlightChange) => changeCookbookSpotlight(supabase, owner, change),
    onSuccess: (result) => {
      if (result.kind === "no-alternative") return;
      client.setQueryData(key, result.kind === "selected" ? result.recipe : null);
      void client.invalidateQueries({ queryKey: key });
    },
  });
}

/** Reuse the owner's library search with independent, paginated picker results. */
export function useSpotlightRecipes(owner: string, term: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: [...recipeKeys.lists(), "spotlight-picker", owner, term],
    queryFn: ({ pageParam, signal }) => getLibraryPage(
      { term, sort: "newest", category: "", page: pageParam, visibility: "owned" },
      signal,
    ),
    enabled,
    initialPageParam: 1,
    getNextPageParam: (last, pages) => last.items.length &&
      pages.reduce((total, page) => total + page.items.length, 0) < last.count
      ? pages.length + 1
      : undefined,
    staleTime: 30_000,
    refetchOnMount: true,
    retry: false,
  });
}
