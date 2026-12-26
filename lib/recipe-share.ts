import type { Recipe } from "@/types/recipe";
import { recipeMethod } from "./recipe-method";
import { normalizeInstagramUrl } from "./instagram-url";
import { normalizeRecipeWebsiteUrl } from "./recipe-website-url";

// Use the cookbook's public address even from a local preview. Never pass along
// the current page's query string, fragment, or private recipe slug.
export function publicRecipeUrl(recipe: Recipe) {
  if (
    !recipe.isPublic ||
    !recipe.slug ||
    /^\.{1,2}$/.test(recipe.slug)
  )
    return null;
  return (
    "https://www.thereciperoom.net/recipe/" + encodeURIComponent(recipe.slug)
  );
}

// Explicitly include only the recipe itself, never the surrounding journal or account.
export interface RecipeTextLabels {
  serves: string;
  prep: string;
  cook: string;
  ingredients: string;
  instructions: string;
  recipeNotes: string;
  originalInstagramPost: string;
  originalRecipe: string;
}

const englishLabels: RecipeTextLabels = {
  serves: "Serves",
  prep: "Prep",
  cook: "Cook",
  ingredients: "Ingredients",
  instructions: "Instructions",
  recipeNotes: "Recipe Notes",
  originalInstagramPost: "Original Instagram post",
  originalRecipe: "Original recipe",
};

export function recipeText(recipe: Recipe, labels: RecipeTextLabels = englishLabels) {
  const { ingredients, instructions } = recipeMethod(recipe);
  const facts = [
    recipe.servings && labels.serves + " " + recipe.servings,
    recipe.prepTime && labels.prep + ": " + recipe.prepTime,
    recipe.cookTime && labels.cook + ": " + recipe.cookTime,
  ]
    .filter(Boolean)
    .join(" · ");
  const sections = [recipe.title, recipe.description?.trim(), facts];
  if (ingredients.some((group) => group.ingredients.length)) {
    sections.push(
      labels.ingredients + "\n" +
        ingredients
          .map((group) =>
            [
              group.name && group.name !== "Ingredients" ? group.name : "",
              ...group.ingredients.map((line) => "• " + line),
            ]
              .filter(Boolean)
              .join("\n"),
          )
          .join("\n\n"),
    );
  }
  let step = 0;
  if (instructions.some((group) => group.instructions.length)) {
    sections.push(
      labels.instructions + "\n" +
        instructions
          .map((group) =>
            [
              group.name && group.name !== "Instructions" ? group.name : "",
              ...group.instructions.map((line) => ++step + ". " + line),
            ]
              .filter(Boolean)
              .join("\n"),
          )
          .join("\n\n"),
    );
  }
  if (recipe.notes?.trim()) sections.push(labels.recipeNotes + "\n" + recipe.notes.trim());
  const source = normalizeInstagramUrl(recipe.instagramUrl);
  if (source) sections.push(labels.originalInstagramPost + ": " + source);
  const website = normalizeRecipeWebsiteUrl(recipe.sourceUrl);
  if (website) sections.push(labels.originalRecipe + ": " + website);
  return [...sections, "The Recipe Room"].filter(Boolean).join("\n\n");
}
