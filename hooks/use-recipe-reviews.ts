"use client";

import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  useMutation,
} from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import type { Recipe } from "@/types/recipe";

export const reviewLimit = 2000;
type Content = { rating: number; body: string | null; shared: boolean };
type Review = Content & { id: string; created_at: string; local?: boolean };
type Summary = { ratings: number; reviews: number; average: number };
const columns = "id,rating,body,created_at,shared";
const pageSize = 6;

function localReview(key: string): Review | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const entry = JSON.parse(raw);
  if (
    !entry ||
    !Number.isInteger(entry.rating) ||
    entry.rating < 1 ||
    entry.rating > 5 ||
    (entry.body !== null && typeof entry.body !== "string") ||
    !Number.isFinite(Date.parse(entry.created_at))
  )
    throw new Error("Unreadable review");
  return { ...entry, id: key, shared: false, local: true };
}

export function useRecipeReviews(recipe: Recipe) {
  const { user, loading } = useAuth();
  const owner = user?.id;
  const client = useQueryClient();
  const shared = !!(recipe.byAdmin || recipe.featured);
  const key = ["recipe-reviews", recipe.id];
  const scope = [...key, owner, shared];
  const storage = "recipe-room:review:v1:" + owner + ":" + recipe.id;
  const mine = useQuery({
    queryKey: [...scope, "mine"],
    enabled: !!owner && !loading,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("recipe_reviews")
        .select(columns)
        .eq("recipe_id", recipe.id)
        .eq("user_id", owner!)
        .maybeSingle<Review>();
      if (error) throw error;
      if (data) return data;
      // A browser-only review can be saved explicitly. Never upload on read.
      try {
        return localReview(storage);
      } catch {
        return null;
      }
    },
  });
  const summary = useQuery({
    queryKey: [...scope, "summary"],
    enabled: shared && !loading,
    refetchOnMount: "always",
    staleTime: 30000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("recipe_rating_summary")
        .select("average,ratings,reviews")
        .eq("recipe_id", recipe.id)
        .maybeSingle<Summary>();
      if (error) throw error;
      return data;
    },
  });
  const feed = useInfiniteQuery({
    queryKey: [...scope, "written"],
    enabled: shared && !!summary.data?.reviews,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    staleTime: 30000,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase
        .from("recipe_reviews")
        .select(columns)
        .eq("recipe_id", recipe.id)
        .eq("shared", true)
        .not("body", "is", null)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(pageParam, pageParam + pageSize)
        .returns<Review[]>();
      if (error) throw error;
      return {
        rows: data.slice(0, pageSize),
        more: data.length > pageSize ? pageParam + pageSize : undefined,
      };
    },
    getNextPageParam: (page) => page.more,
  });
  const change = useMutation({
    mutationFn: async (value: Content | null) => {
      if (!owner || mine.data === undefined)
        throw new Error("Review unavailable");
      const existing = mine.data;
      if (!value && existing?.local) {
        localStorage.removeItem(storage);
        return;
      }
      const table = supabase.from("recipe_reviews");
      if (existing && !existing.local) {
        const request = value ? table.update(value) : table.delete();
        const { error } = await request
          .eq("id", existing.id)
          .eq("user_id", owner)
          .select("id")
          .single();
        if (error) throw error;
      } else {
        if (!value) throw new Error("Review not found");
        const { error } = await table
          .insert({ ...value, recipe_id: recipe.id })
          .select("id")
          .single();
        if (error) throw error;
        if (existing?.local) localStorage.removeItem(storage);
      }
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
    onError: () => client.invalidateQueries({ queryKey: key }),
  });
  return {
    owner,
    loading,
    shared,
    mine,
    summary,
    feed,
    change,
  };
}
export type Reviews = ReturnType<typeof useRecipeReviews>;
