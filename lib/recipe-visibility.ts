import type { Recipe } from "@/types/recipe";

export function isPersonalRecipe(recipe: Partial<Pick<Recipe, "userId" | "isPublic">>, owner?: string) {
  return !!owner && recipe.userId === owner && !recipe.isPublic;
}

export function recipeRemovalKind(recipe: Pick<Recipe, "userId" | "isPublic">, owner?: string) {
  if (!owner) return null;
  if (recipe.isPublic) return "hide";
  return recipe.userId === owner ? "delete" : null;
}
