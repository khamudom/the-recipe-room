"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { noteKey } from "./use-recipe-notes";
import { useAuth } from "@/lib/auth-context";
import { loadRecipeSummaries } from "@/lib/recipe-summaries";
import { recipeKeys } from "@/lib/recipe-keys";
import { supabase } from "@/lib/supabase";
import type { RecipeSummary } from "@/types/recipe";

type Details = { cooked_on: string; note: string };
export type Cook = Details & {
  id: string;
  recipe: Pick<RecipeSummary, "id" | "title" | "slug">;
};
type Change =
  | { kind: "add"; recipeId: string; details: Details }
  | { kind: "edit"; id: string; details: Details }
  | { kind: "remove"; id: string };
const key = (owner?: string) =>
  [...recipeKeys.all, "cooking-history", owner] as const;

function journal(owner: string, columns: string) {
  return supabase
    .from("recipe_cooks")
    .select(columns, { count: "exact" })
    .eq("user_id", owner)
    .order("cooked_on", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
}

// Keep notes and images out of the home and profile requests.
export function useCookedRecipes() {
  const { user } = useAuth();
  const owner = user?.id;
  return useQuery({
    queryKey: [...key(owner), "summary"],
    enabled: !!owner,
    staleTime: 60000,
    queryFn: async () => {
      const ids = new Set<string>();
      let offset = 0;
      for (;;) {
        const { data, error, count } = await journal(
          owner!,
          "recipe_id,recipes!inner(id)",
        )
          .range(offset, offset + 499)
          .returns<{ recipe_id: string }[]>();
        if (error) throw error;
        for (const entry of data) ids.add(entry.recipe_id);
        offset += data.length;
        if (!data.length || count === null || offset >= count) break;
      }
      return { ids: [...ids], total: offset };
    },
  });
}

export function useRecentDishes(ids: string[]) {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...key(user?.id), "recent", ids],
    enabled: !!user && ids.length > 0,
    queryFn: () => loadRecipeSummaries(ids),
  });
}

export function useCookingHistory(recipeId?: string) {
  const { user } = useAuth();
  const owner = user?.id;
  return useInfiniteQuery({
    queryKey: [...key(owner), "entries", recipeId],
    enabled: !!owner,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const query = journal(
        owner!,
        "id,cooked_on,note,recipe:recipes!inner(id,title,slug)",
      );
      if (recipeId) query.eq("recipe_id", recipeId);
      const size = recipeId ? 4 : 12;
      const { data, error, count } = await query
        .range(pageParam, pageParam + size - 1)
        .returns<Cook[]>();
      if (error) throw error;
      const offset = pageParam + data.length;
      return {
        entries: data,
        next:
          data.length && count !== null && offset < count ? offset : undefined,
      };
    },
    getNextPageParam: (page) => page.next,
  });
}

export function useChangeCook() {
  const { user } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (change: Change) => {
      if (!user) throw new Error("Cooking history unavailable");
      const user_id = user.id;
      const table = supabase.from("recipe_cooks");
      const request =
        change.kind === "add"
          ? table.insert({
              user_id,
              recipe_id: change.recipeId,
              ...change.details,
            })
          : (change.kind === "remove"
              ? table.delete()
              : table.update(change.details)
            ).match({ user_id, id: change.id });
      const { error } = await request.select("id").single();
      if (error) throw error;
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: key(user?.id) }),
        client.invalidateQueries({ queryKey: [...noteKey(user?.id), true] }),
      ]),
  });
}
