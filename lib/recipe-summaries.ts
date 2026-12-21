import { supabase } from "@/lib/supabase";
import type { RecipeSummary } from "@/types/recipe";

export type RecipeSummaryRow = Omit<RecipeSummary, "userId" | "isPublic"> & {
  user_id?: string; is_public?: boolean;
};
export function mapRecipeSummary(row: RecipeSummaryRow): RecipeSummary {
  const { user_id, is_public, ...card } = row;
  return { ...card, userId: user_id, isPublic: is_public };
}

// Fetch only current, readable cards and restore the caller's recency order.
export async function loadRecipeSummaries(ids: string[]) {
  const { data, error } = await supabase
    .from("recipes")
    .select("id,title,slug,image,description,category,user_id,is_public")
    .in("id", ids)
    .returns<RecipeSummaryRow[]>();
  if (error) throw error;
  const byId = new Map(data.map((row) => [row.id, mapRecipeSummary(row)]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}
