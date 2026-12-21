"use client";

import { useInfiniteQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { database } from "@/lib/database";
import { supabase } from "@/lib/supabase";
import { ERROR_MESSAGES } from "@/lib/constants";
import type { Recipe, RecipeSummary } from "@/types/recipe";
import { recipeKeys } from "@/lib/recipe-keys";
import { useAuth } from "@/lib/auth-context";
import { mapRecipeSummary } from "@/lib/recipe-summaries";

export { recipeKeys };

export function useRecipeScope() {
  const { user, loading } = useAuth();
  return { owner: user && !user.is_anonymous ? user.id : null, ready: !loading };
}


// Hook to get all recipes
export function useRecipes() {
  const { owner, ready } = useRecipeScope();
  return useQuery({
    enabled: ready,
    queryKey: [...recipeKeys.lists(), owner],
    queryFn: async () => {
      const data = await database.getRecipes(supabase);
      return data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

// Hook to get featured recipes
export function useFeaturedRecipes() {
  const { owner, ready } = useRecipeScope();
  return useQuery({
    enabled: ready,
    queryKey: [...recipeKeys.featured(), owner],
    queryFn: async () => {
      const data = await database.getFeaturedRecipes(supabase);
      return data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
  });
}

// Hook to get a single recipe
export function useRecipe(id: string) {
  const { owner, ready } = useRecipeScope();
  return useQuery({
    enabled: ready && !!id,
    queryKey: [...recipeKeys.detail(id), owner],
    queryFn: () => database.getRecipe(supabase, id),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: true,
  });
}

// Hook to get a single recipe by slug
export function useRecipeBySlug(slug: string) {
  const { owner, ready } = useRecipeScope();
  return useQuery({
    enabled: ready && !!slug,
    queryKey: [...recipeKeys.detail(slug), owner],
    queryFn: () => database.getRecipeBySlug(supabase, slug),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: true,
  });
}

// Hook to search recipes
export function useSearchRecipes(query: string) {
  const { owner, ready } = useRecipeScope();
  return useQuery({
    enabled: ready && !!query.trim(),
    queryKey: [...recipeKeys.search(query), owner],
    queryFn: () => database.searchRecipes(supabase, query),
    staleTime: 2 * 60 * 1000, // 2 minutes for search results
    gcTime: 5 * 60 * 1000,
  });
}

// Hook to get recipes by category
export function useRecipesByCategory(category: string) {
  const { owner, ready } = useRecipeScope();
  return useQuery({
    enabled: ready && !!category,
    queryKey: [...recipeKeys.category(category), owner],
    queryFn: () => database.getRecipesByCategory(supabase, category),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

// User-aware recipes by category hook for correct cache per user
export function useRecipesByCategoryWithUser(category: string) {
  const { owner, ready } = useRecipeScope();
  return useQuery({
    enabled: ready && !!category,
    queryKey: [...recipeKeys.category(category), owner],
    queryFn: () => database.getRecipesByCategory(supabase, category),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

// Hook to create a recipe
export function useCreateRecipe(options?: {
  onSuccess?: (recipe: Recipe) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      recipe: Omit<Recipe, "id" | "createdAt" | "userId" | "slug">
    ) => database.createRecipe(supabase, recipe),
    onSuccess: async (newRecipe) => {
      await refreshRecipeVisibility(queryClient);
      options?.onSuccess?.(newRecipe);
    },
    onError: (error) => {
      console.error("Error creating recipe:", error);
      throw new Error(ERROR_MESSAGES.CREATE_RECIPE);
    },
  });
}

// Hook to update a recipe
export function useUpdateRecipe(options?: {
  onSuccess?: (recipe: Recipe) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      recipe,
    }: {
      id: string;
      recipe: Partial<Omit<Recipe, "id" | "createdAt" | "userId" | "slug">>;
    }) => database.updateRecipe(supabase, id, recipe),
    onSuccess: async (updatedRecipe) => {
      await refreshRecipeVisibility(queryClient);
      options?.onSuccess?.(updatedRecipe);
    },
    onError: (error) => {
      console.error("Error updating recipe:", error);
      throw new Error(ERROR_MESSAGES.UPDATE_RECIPE);
    },
  });
}

// Evict stale inactive cards and refresh every visible recipe surface after removal.
export async function refreshRecipeVisibility(client: ReturnType<typeof useQueryClient>) {
  await Promise.all([
    client.cancelQueries({ queryKey: recipeKeys.all }),
    client.cancelQueries({ queryKey: ["category-counts"] }),
  ]);
  client.removeQueries({ queryKey: recipeKeys.all, type: "inactive" });
  client.removeQueries({ queryKey: ["category-counts"], type: "inactive" });
  await Promise.all([
    client.invalidateQueries({ queryKey: recipeKeys.all }),
    client.invalidateQueries({ queryKey: ["category-counts"] }),
  ]);
}

export function useDeleteRecipe() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => database.deleteRecipe(supabase, id),
    onSuccess: () => refreshRecipeVisibility(client),
  });
}

export function useHiddenRecipes(owner: string) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: [...recipeKeys.all, "hidden-count", owner],
    enabled: !!owner,
    queryFn: async () => {
      const { count, error } = await supabase.from("hidden_recipes")
        .select("recipe_id", { count: "exact", head: true }).eq("user_id", owner);
      if (error) throw error;
      return count ?? 0;
    },
  });
  const restore = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("hidden_recipes").delete().eq("user_id", owner);
      if (error) throw error;
    },
    onSuccess: () => refreshRecipeVisibility(client),
  });
  return { query, restore };
}

// Hook to get category recipe counts efficiently
export function useCategoryCounts() {
  const { owner, ready } = useRecipeScope();
  return useQuery({
    enabled: ready,
    queryKey: ["category-counts", owner],
    queryFn: async () => {
      const response = await fetch("/api/category-recipe-counts", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch category counts");
      }
      return response.json() as Promise<Record<string, number>>;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
}

// User-aware recipes hook for correct cache per user
export function useRecipesWithUser() {
  const { owner, ready } = useRecipeScope();
  return useQuery({
    enabled: ready,
    queryKey: [...recipeKeys.all, owner],
    queryFn: () => database.getRecipes(supabase),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useCookbookCount(owner?: string) {
  return useQuery({
    queryKey: [...recipeKeys.lists(), "count", owner],
    enabled: !!owner,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("recipes")
        .select("id", { count: "exact", head: true })
        .eq("user_id", owner!)
        .eq("is_public", false);
      if (error) throw error;
      return count;
    },
  });
}

// Home only needs card fields. Keep public and personal shelves in distinct caches.
export function useCookbookShelf(owner: string | undefined, enabled: boolean, ownedOnly = false) {
  return useInfiniteQuery({
    queryKey: [...recipeKeys.lists(), "shelf", owner ?? "public", ownedOnly],
    enabled,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const limit = 12;
      const query = supabase
        .from("recipes")
        .select("id,slug,title,description,image,category,user_id,is_public", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id")
        .range(pageParam, pageParam + limit - 1);
      const { data, count, error } = await (owner && ownedOnly
        ? query.eq("user_id", owner)
        : query);
      if (error) throw error;
      const items: RecipeSummary[] = data.map(mapRecipeSummary);
      const offset = pageParam + items.length;
      return {
        items,
        count,
        next: items.length && count !== null && offset < count ? offset : undefined,
      };
    },
    getNextPageParam: (page) => page.next,
  });
}
