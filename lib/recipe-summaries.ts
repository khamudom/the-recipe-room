import { supabase } from "@/lib/supabase";
import type { RecipeSummary } from "@/types/recipe";

// Fetch only current, readable cards and restore the caller's recency order.
export async function loadRecipeSummaries(ids: string[]) {
  const { data, error } = await supabase
    .from("recipes")
    .select("id,title,slug,image,description,category")
    .in("id", ids)
    .returns<RecipeSummary[]>();
  if (error) throw error;
  const byId = new Map(data.map((recipe) => [recipe.id, recipe]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}
