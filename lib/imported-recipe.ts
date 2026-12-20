import { CATEGORIES } from "@/lib/constants";
import { normalizeRecipeNotes } from "@/lib/recipe-notes";
import type { AIRecipeAnalysisResult } from "@/types/recipe";

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function text(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function lines(value: unknown): string[] {
  return Array.isArray(value)
    ? value
        .slice(0, 100)
        .map((item) => text(item, 1000))
        .filter(Boolean)
    : [];
}

function groups(value: unknown, field: "ingredients" | "instructions") {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 20).flatMap((item) => {
    const group = record(item);
    if (!group) return [];
    const items = lines(group[field]);
    return items.length > 0
      ? [{
          name: text(group.name, 100) || (field === "ingredients" ? "Ingredients" : "Instructions"),
          items,
        }]
      : [];
  });
}

/** Treat AI output as untrusted data; only copy supported recipe fields. */
export function parseImportedRecipe(
  content: string,
): AIRecipeAnalysisResult | null {
  let data: Record<string, unknown> | null;
  try {
    const json = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    data = record(JSON.parse(json));
  } catch {
    return null;
  }
  if (!data) return null;

  const title = text(data.title, 200);
  const ingredientGroups = groups(data.ingredientGroups, "ingredients").map(
    (group, index) => ({
      name: group.name,
      ingredients: group.items,
      sortOrder: index,
    }),
  );
  const instructionGroups = groups(data.instructionGroups, "instructions").map(
    (group, index) => ({
      name: group.name,
      instructions: group.items,
      sortOrder: index,
    }),
  );
  const ingredients = ingredientGroups.length
    ? ingredientGroups.flatMap((group) => group.ingredients)
    : lines(data.ingredients);
  const instructions = instructionGroups.length
    ? instructionGroups.flatMap((group) => group.instructions)
    : lines(data.instructions);
  if (!title || (!ingredients.length && !instructions.length)) return null;

  const category = CATEGORIES.find((value) => value === data.category) || "";
  return {
    title,
    description: text(data.description, 2000),
    notes: normalizeRecipeNotes(data.notes),
    ingredients,
    ingredientGroups,
    instructions,
    instructionGroups,
    prepTime: text(data.prepTime, 100),
    cookTime: text(data.cookTime, 100),
    servings:
      typeof data.servings === "number" &&
      Number.isFinite(data.servings) &&
      data.servings > 0
        ? String(data.servings)
        : text(data.servings, 100),
    category,
  };
}

