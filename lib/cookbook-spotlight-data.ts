import type { SupabaseClient } from "@supabase/supabase-js";
import type { RecipeSummary } from "@/types/recipe";
import type { SpotlightChange, SpotlightResult } from "@/lib/cookbook-spotlight";

const card = "recipe:recipes!inner(id,slug,title,description,image,category,userId:user_id,isPublic:is_public)";
type SpotlightRow = { recipe: RecipeSummary };

export async function readCookbookSpotlight(
  client: SupabaseClient,
  owner: string,
  signal?: AbortSignal,
): Promise<RecipeSummary | null> {
  const query = client
    .from("cookbook_spotlights")
    .select(card)
    .eq("user_id", owner)
    .eq("recipe.user_id", owner);
  const { data, error } = await (signal ? query.abortSignal(signal) : query)
    .maybeSingle()
    .returns<SpotlightRow | null>();
  if (error) throw error;
  return data?.recipe ?? null;
}

export async function changeCookbookSpotlight(
  client: SupabaseClient,
  owner: string,
  change: SpotlightChange,
): Promise<SpotlightResult> {
  if (change.kind === "automatic") {
    const { error } = await client.from("cookbook_spotlights").delete().eq("user_id", owner);
    if (error) throw error;
    return { kind: "automatic" };
  }

  let recipeId: string;
  if (change.kind === "surprise") {
    const { data, error } = await client.rpc("random_cookbook_recipe", {
      excluded_recipe_id: change.currentId ?? null,
    });
    if (error) throw error;
    if (!data || data === change.currentId) return { kind: "no-alternative" };
    recipeId = data;
  } else {
    recipeId = change.recipeId;
  }

  const { data, error } = await client
    .from("cookbook_spotlights")
    .upsert({ user_id: owner, recipe_id: recipeId }, { onConflict: "user_id" })
    .select(card)
    .single()
    .returns<SpotlightRow>();
  if (error) throw error;
  if (!data?.recipe) throw new Error("The chosen recipe isn't available.");
  return { kind: "selected", recipe: data.recipe };
}
