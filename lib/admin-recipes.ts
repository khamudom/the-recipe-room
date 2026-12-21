import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeRecipe } from "@/lib/database";
import { normalizeInstagramUrl } from "@/lib/instagram-url";
import { normalizeRecipeWebsiteUrl } from "@/lib/recipe-website-url";
import { normalizeRecipeNotes } from "@/lib/recipe-notes";
import type { Recipe } from "@/types/recipe";

export const ADMIN_PAGE_SIZE = 24;
export type AdminRecipeCard = Pick<Recipe, "id" | "slug" | "title" | "category" | "image" | "featured" | "featuredOrder"> & {
  hiddenByMe: boolean;
};
export type AdminRecipeFilter = {
  term: string;
  category: string;
  featured: boolean;
  page: number;
};
export type AdminRecipePage = { count: number; items: AdminRecipeCard[] };
export type AdminRecipeFields = Omit<Recipe, "id" | "createdAt" | "userId" | "slug">;

/** Only editorial fields are sent; the SQL independently allowlists and authorizes writes. */
export function adminRecipePayload(recipe: AdminRecipeFields) {
  return {
    recipe: {
      title: recipe.title.trim(),
      description: recipe.description,
      notes: normalizeRecipeNotes(recipe.notes) || null,
      prep_time: recipe.prepTime || null,
      cook_time: recipe.cookTime || null,
      servings: recipe.servings,
      category: recipe.category,
      image: recipe.image || null,
      image_path: recipe.imagePath || null,
      instagram_url: normalizeInstagramUrl(recipe.instagramUrl) || null,
      source_url: normalizeRecipeWebsiteUrl(recipe.sourceUrl) || null,
      featured: !!recipe.featured,
      featured_order: recipe.featured ? recipe.featuredOrder ?? null : null,
    },
    ingredientGroups: recipe.ingredientGroups ?? [{ name: "Ingredients", ingredients: recipe.ingredients }],
    instructionGroups: recipe.instructionGroups ?? [{ name: "Instructions", instructions: recipe.instructions }],
  };
}

export async function listAdminRecipes(client: SupabaseClient, filter: AdminRecipeFilter, signal: AbortSignal): Promise<AdminRecipePage> {
  const { data, error } = await client.rpc("admin_public_recipes", {
    operation: "list",
    search_term: filter.term,
    category_filter: filter.category,
    featured_only: filter.featured,
    page_number: filter.page,
  }).abortSignal(signal);
  if (error) throw error;
  return data;
}

export async function readAdminRecipe(client: SupabaseClient, id: string, signal: AbortSignal): Promise<Recipe | null> {
  const { data, error } = await client.rpc("admin_public_recipes", {
    operation: "read",
    target_id: id,
  }).abortSignal(signal);
  if (error) throw error;
  return data ? normalizeRecipe(data) : null;
}

export async function saveAdminRecipe(client: SupabaseClient, recipe: AdminRecipeFields, id?: string) {
  const { data, error } = await client.rpc("admin_public_recipes", {
    operation: id ? "update" : "create",
    target_id: id ?? null,
    recipe_data: adminRecipePayload(recipe),
  });
  if (error) throw error;
  if (!data?.id) throw new Error("Public recipe was not saved");
  return data.id as string;
}

export async function deleteAdminRecipe(client: SupabaseClient, id: string) {
  const { data, error } = await client.rpc("admin_public_recipes", {
    operation: "delete",
    target_id: id,
  });
  if (error) throw error;
  if (data?.id !== id) throw new Error("Public recipe was not deleted");
}
