import type { Recipe } from "@/types/recipe";

const clean = (lines: string[]) =>
  lines.map((line) => line.trim()).filter(Boolean);

export function recipeMethod(recipe: Recipe) {
  const groupedIngredients = recipe.ingredientGroups
    ?.map((group) => ({ ...group, ingredients: clean(group.ingredients) }))
    .filter((group) => group.ingredients.length);
  const ingredients = groupedIngredients?.length
    ? groupedIngredients
    : [{ name: "", ingredients: clean(recipe.ingredients ?? []) }];
  const groupedSteps = recipe.instructionGroups
    ?.map((group) => ({ ...group, instructions: clean(group.instructions) }))
    .filter((group) => group.instructions.length);
  const instructions = groupedSteps?.length
    ? groupedSteps
    : [{ name: "", instructions: clean(recipe.instructions ?? []) }];
  return { ingredients, instructions };
}
