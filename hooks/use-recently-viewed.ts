"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { recipeKeys } from "@/lib/recipe-keys";
import { loadRecipeSummaries } from "@/lib/recipe-summaries";
import { supabase } from "@/lib/supabase";
import type { Recipe, RecipeSummary } from "@/types/recipe";

export const viewedLimit = 30;
const key = (owner: string) =>
  [...recipeKeys.all, "recently-viewed", owner] as const;
const storageKey = (owner: string) => "recipe-room:views:v1:" + owner;
const changed = "recipe-room:views-imported";
function snapshot(owner: string) {
  try {
    return localStorage.getItem(storageKey(owner));
  } catch {
    return null;
  }
}
function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(changed, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(changed, refresh);
  };
}
function legacyIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed))
      return [
        ...new Set(
          parsed.filter(
            (id): id is string =>
              typeof id === "string" && /^[a-f0-9-]{36}$/i.test(id),
          ),
        ),
      ].slice(0, viewedLimit);
  } catch {
    /* Unreadable browser history must not prevent account access. */
  }
  return [];
}

async function trim(owner: string) {
  const { data, error } = await supabase
    .from("recipe_views")
    .select("recipe_id,viewed_at")
    .eq("user_id", owner)
    .order("viewed_at", { ascending: false })
    .order("recipe_id")
    .range(viewedLimit, viewedLimit * 2 - 1);
  if (error) throw error;
  if (!data.length) return;
  // Never delete an older row if another device has since reopened it.
  const result = await supabase
    .from("recipe_views")
    .delete()
    .eq("user_id", owner)
    .in(
      "recipe_id",
      data.map((row) => row.recipe_id),
    )
    .lte("viewed_at", data[0].viewed_at);
  if (result.error) throw result.error;
}

async function recordView({
  owner,
  id,
  time,
}: {
  owner: string;
  id: string;
  time: string;
}) {
  // Only viewed_at can be updated. A merge upsert would require changing both keys.
  const { data, error } = await supabase
    .from("recipe_views")
    .upsert(
      { user_id: owner, recipe_id: id, viewed_at: time },
      { onConflict: "user_id,recipe_id", ignoreDuplicates: true },
    )
    .select("recipe_id");
  if (error) throw error;
  if (data.length) return trim(owner);
  const update = await supabase
    .from("recipe_views")
    .update({ viewed_at: time })
    .eq("user_id", owner)
    .eq("recipe_id", id)
    .lt("viewed_at", time);
  if (update.error) throw update.error;
}

// Record visible detail pages only, never a prefetched card or an edit form.
export function useRecordView(recipe: Recipe) {
  const { user, loading } = useAuth();
  const owner = user?.id;
  const visible = recipe.isPublic || recipe.userId === owner;
  const id = recipe.id;
  const client = useQueryClient();
  const last = useRef<string | null>(null);
  const { mutate, isError } = useMutation({
    mutationFn: recordView,
    retry: 1,
    scope: { id: "views:" + owner },
    onSuccess: (_, view) =>
      client.invalidateQueries({ queryKey: key(view.owner) }),
  });
  useEffect(() => {
    if (loading || !owner || !visible || !id) return;
    const record = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", record);
      if (last.current === owner + ":" + id) return;
      last.current = owner + ":" + id;
      mutate({ owner, id, time: new Date().toISOString() });
    };
    document.addEventListener("visibilitychange", record);
    record();
    return () => document.removeEventListener("visibilitychange", record);
  }, [loading, owner, visible, id, mutate]);
  return isError;
}

async function importViews(owner: string, ids: string[]) {
  const readable = await loadRecipeSummaries(ids);
  // Old lists contain IDs only. Preserve their order behind dated account visits.
  const earliest = await supabase
    .from("recipe_views")
    .select("viewed_at")
    .eq("user_id", owner)
    .order("viewed_at")
    .limit(1);
  if (earliest.error) throw earliest.error;
  const base = earliest.data.length
    ? Date.parse(earliest.data[0].viewed_at)
    : Date.now();
  if (readable.length) {
    const { error } = await supabase.from("recipe_views").upsert(
      readable.map((recipe, index) => ({
        user_id: owner,
        recipe_id: recipe.id,
        viewed_at: new Date(base - index - 1).toISOString(),
      })),
      { onConflict: "user_id,recipe_id", ignoreDuplicates: true },
    );
    if (error) throw error;
    await trim(owner);
  }
  localStorage.removeItem(storageKey(owner));
  window.dispatchEvent(new Event(changed));
}

type Action =
  | { kind: "remove"; id: string }
  | { kind: "clear" }
  | { kind: "import"; ids: string[] };
export function useRecentlyViewed(owner: string) {
  const client = useQueryClient();
  const raw = useSyncExternalStore(
    subscribe,
    () => snapshot(owner),
    () => null,
  );
  const ids = legacyIds(raw);
  const query = useQuery({
    queryKey: key(owner),
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from("recipe_views")
        .select(
          "recipe:recipes!inner(id,title,slug,image,description,category,userId:user_id,isPublic:is_public)",
        )
        .eq("user_id", owner)
        .order("viewed_at", { ascending: false })
        .order("recipe_id")
        .limit(viewedLimit)
        .abortSignal(signal)
        .returns<{ recipe: RecipeSummary }[]>();
      if (error) throw error;
      return data.map((row) => row.recipe);
    },
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
    staleTime: 0,
    retry: 1,
  });
  const change = useMutation({
    scope: { id: "views:" + owner },
    mutationFn: async (action: Action) => {
      if (action.kind === "import") return importViews(owner, action.ids);
      let request = supabase.from("recipe_views").delete().eq("user_id", owner);
      if (action.kind === "remove")
        request = request.eq("recipe_id", action.id);
      const { error } = await request;
      if (error) throw error;
    },
    onSettled: () => client.invalidateQueries({ queryKey: key(owner) }),
  });
  return {
    recipes: query.data ?? [],
    hasHistory: !!query.data?.length,
    remove: (id?: string) =>
      change.mutate(id ? { kind: "remove", id } : { kind: "clear" }),
    failed: change.isError,
    saving: change.isPending,
    importHistory: ids.length
      ? () => change.mutate({ kind: "import", ids })
      : undefined,
    pending: query.isPending,
    error: query.isError,
    retry: query.refetch,
  };
}
