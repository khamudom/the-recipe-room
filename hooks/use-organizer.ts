"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { recipeKeys } from "@/lib/recipe-keys";
import { supabase } from "@/lib/supabase";
import type { RecipeSummary } from "@/types/recipe";

type CollectionFields = { name: string; description: string };
export type Collection = CollectionFields & {
  id: string;
  recipes: RecipeSummary[];
};
type Entry = { recipe: RecipeSummary };
type Change =
  | { kind: "save"; id?: string; fields: CollectionFields }
  | { kind: "delete"; id: string }
  | {
      kind: "toggle";
      recipeId: string;
      collectionId?: string;
      remove: boolean;
    };

const key = (user?: string) => [...recipeKeys.all, "organizer", user];
const card = "recipe:recipes!inner(id,slug,title,description,image,category,userId:user_id,isPublic:is_public)";

// Read in stable batches even when the project's API row cap is below our page size.
async function readRows<T>(
  owner: string,
  table: string,
  columns: string,
  order: string,
) {
  const rows: T[] = [];
  for (;;) {
    const request = supabase
      .from(table)
      .select(columns, { count: "exact" })
      .eq("user_id", owner)
      .order("created_at", { ascending: false })
      .order(order);
    if (table === "collection_recipes") request.order("collection_id");
    const { data, error, count } = await request
      .range(rows.length, rows.length + 199)
      .returns<T[]>();
    if (error) throw error;
    rows.push(...data);
    if (!data.length || count === null || rows.length >= count) return rows;
  }
}

async function loadOrganizer(owner: string) {
  try {
    const books = await readRows<CollectionFields & { id: string }>(
      owner,
      "recipe_collections",
      "id,name,description",
      "id",
    );
    const [favorites, members] = await Promise.all([
      readRows<Entry>(owner, "recipe_favorites", card, "recipe_id"),
      books.length
        ? readRows<Entry & { collection_id: string }>(
            owner,
            "collection_recipes",
            "collection_id," + card,
            "recipe_id",
          )
        : [],
    ]);
    const collections: Collection[] = books.map((book) => ({
      ...book,
      recipes: [],
    }));
    const byId = new Map(collections.map((book) => [book.id, book]));
    for (const row of members)
      byId.get(row.collection_id)?.recipes.push(row.recipe);
    return {
      collections,
      favorites: favorites.map((row) => row.recipe),
      favoriteIds: new Set(favorites.map((row) => row.recipe.id)),
    };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error.code === "PGRST205" || error.code === "42P01")
    )
      return null;
    throw error;
  }
}

export function useOrganizer() {
  const { user } = useAuth();
  const owner = user?.id;
  return useQuery({
    queryKey: key(owner),
    enabled: !!owner,
    queryFn: () => loadOrganizer(owner!),
    staleTime: 60000,
    retry: false,
  });
}

async function changeOrganizer(user_id: string, change: Change) {
  const books = supabase.from("recipe_collections");
  if (change.kind === "save") {
    const query = change.id
      ? books.update(change.fields).match({ user_id, id: change.id })
      : books.insert({ user_id, ...change.fields });
    const { error } = await query.select("id").single();
    if (error) throw error;
  } else if (change.kind === "delete") {
    const { error } = await books
      .delete()
      .match({ user_id, id: change.id })
      .select("id")
      .single();
    if (error) throw error;
  } else {
    const { collectionId, recipeId } = change;
    const table = supabase.from(
      collectionId ? "collection_recipes" : "recipe_favorites",
    );
    const row = {
      user_id,
      recipe_id: recipeId,
      ...(collectionId ? { collection_id: collectionId } : {}),
    };
    const { error } = await (change.remove
      ? table.delete().match(row)
      : table.insert(row));
    if (error && !(error.code === "23505" && !change.remove)) throw error;
  }
}

export function useOrganizerChange() {
  const client = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (change: Change) => {
      if (!user) throw new Error("Sign in to save changes");
      return changeOrganizer(user.id, change);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key(user?.id) }),
  });
}
