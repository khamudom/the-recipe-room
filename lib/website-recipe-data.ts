import { CATEGORIES } from "@/lib/constants";
import { mergeRecipeNotes } from "@/lib/recipe-notes";
import type { AIRecipeAnalysisResult, InstructionGroup } from "@/types/recipe";
import { normalizeRecipeWebsiteUrl } from "@/lib/recipe-website-url";

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

const ENTITIES: Record<string, string> = {
  amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ",
  frac12: "½", frac14: "¼", frac34: "¾", deg: "°", ndash: "–", mdash: "—",
};

function plainText(value: unknown, limit = 1000): string {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, " ").replace(/&(#x[\da-f]+|#\d+|[a-z][a-z0-9]*);/gi, (original, entity: string) => {
    if (entity.startsWith("#")) {
      const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : "";
    }
    return ENTITIES[entity.toLowerCase()] ?? original;
  }).replace(/\s+/g, " ").trim().slice(0, limit);
}

function types(value: unknown): string[] {
  return (Array.isArray(value) ? value : [value]).filter((item): item is string => typeof item === "string").map((item) => item.split(/[\/#]/).at(-1) || "");
}

function readRecipeNodes(value: unknown, nodes: Record<string, unknown>[], depth = 0) {
  if (depth > 12 || nodes.length >= 20) return;
  if (Array.isArray(value)) {
    for (const item of value.slice(0, 100)) readRecipeNodes(item, nodes, depth + 1);
    return;
  }
  const item = record(value);
  if (!item) return;
  if (types(item["@type"]).includes("Recipe")) nodes.push(item);
  else {
    readRecipeNodes(item.mainEntity, nodes, depth + 1);
    readRecipeNodes(item["@graph"], nodes, depth + 1);
  }
}

/** ISO 8601 durations become human-readable values used by the editor. */
export function formatWebsiteDuration(value: unknown): string {
  const raw = plainText(value, 100);
  if (!raw) return "";
  if (!raw.startsWith("P")) return raw;
  const match = raw.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i);
  if (!match || !match.slice(1).some((part) => part !== undefined)) return "";
  const [, days, hours, minutes, seconds] = match;
  const result = [days && Number(days) > 0 && `${Number(days)} day${Number(days) === 1 ? "" : "s"}`, hours && Number(hours) > 0 && `${Number(hours)} hr`, minutes && Number(minutes) > 0 && `${Number(minutes)} min`, seconds && Number(seconds) > 0 && `${Number(seconds)} sec`].filter(Boolean).join(" ");
  return result || "0 min";
}

function recipeCategory(value: unknown): string {
  for (const raw of (Array.isArray(value) ? value : [value])) {
    const name = plainText(raw).toLowerCase();
    const exact = CATEGORIES.find((category) => category.toLowerCase() === name);
    if (exact) return exact;
    if (/\b(main (courses?|dish(?:es)?)|entrée|entree|supper)\b/.test(name)) return "Dinner";
    if (/\b(drink|cocktail|smoothie)\b/.test(name)) return "Beverage";
    if (/\b(starter|hors d'oeuvre)\b/.test(name)) return "Appetizer";
  }
  return "";
}

function recipeYield(value: unknown): string {
  const values = (Array.isArray(value) ? value : [value]).map((item) => typeof item === "number" && Number.isFinite(item) && item > 0 ? String(item) : plainText(item, 100)).filter(Boolean);
  // Prefer an explicit serving count; retain an item yield when no count exists.
  return values.find((item) => /^\d+(?:\s*[-–]\s*\d+)?$/.test(item)) || values.find((item) => /\bserv(?:es|ings?)\b/i.test(item)) || values[0] || "";
}

function instructionGroups(value: unknown): InstructionGroup[] {
  const groups: InstructionGroup[] = [];
  function add(name: string, lines: string[]) {
    if (!lines.length || groups.length >= 30) return;
    const last = groups.at(-1);
    if (last?.name === name) last.instructions.push(...lines);
    else groups.push({ name, instructions: lines, sortOrder: groups.length });
  }
  function visit(item: unknown, name = "Instructions", depth = 0) {
    if (depth > 10 || groups.length >= 30) return;
    if (Array.isArray(item)) {
      for (const entry of item.slice(0, 150)) visit(entry, name, depth + 1);
    } else if (typeof item === "string") {
      const lines = item.replace(/<\/(?:li|p)>|<br\s*\/?>/gi, "\n").split(/\r?\n/).slice(0, 150).map((line) => plainText(line)).filter(Boolean);
      add(name, lines);
    } else {
      const object = record(item);
      if (!object) return;
      if (types(object["@type"]).includes("HowToSection")) {
        visit(object.itemListElement, plainText(object.name, 100) || name, depth + 1);
      } else if (object.text) visit(object.text, name, depth + 1);
      else if (object.itemListElement) visit(object.itemListElement, name, depth + 1);
      else if (object.item) visit(object.item, name, depth + 1);
    }
  }
  visit(value);
  let remaining = 150;
  return groups.flatMap((group) => {
    const instructions = group.instructions.slice(0, remaining);
    remaining -= instructions.length;
    return instructions.length ? [{ ...group, instructions }] : [];
  });
}

/** Use only explicitly supplied nutrition metadata; do not calculate or infer amounts. */
function nutritionNotes(value: unknown): string {
  const nutrition = record(value);
  if (!nutrition) return "";
  const fields = [
    ["servingSize", "Serving size"],
    ["calories", "Calories"],
    ["carbohydrateContent", "Carbohydrates"],
    ["fiberContent", "Dietary fiber"],
    ["sugarContent", "Sugars"],
    ["proteinContent", "Protein"],
    ["fatContent", "Total fat"],
    ["saturatedFatContent", "Saturated fat"],
    ["transFatContent", "Trans fat"],
    ["unsaturatedFatContent", "Unsaturated fat"],
    ["cholesterolContent", "Cholesterol"],
    ["sodiumContent", "Sodium"],
    ["potassiumContent", "Potassium"],
    ["calciumContent", "Calcium"],
    ["ironContent", "Iron"],
    ["vitaminCContent", "Vitamin C"],
  ] as const;
  const lines = fields.flatMap(([key, label]) => {
    const raw = nutrition[key];
    const amount = typeof raw === "number" && Number.isFinite(raw)
      ? String(raw)
      : plainText(raw, 150);
    return amount ? [label + ": " + amount] : [];
  });
  return lines.length ? ["Nutrition Facts", ...lines].join("\n") : "";
}

function supplementalNotes(node: Record<string, unknown>): string {
  // Some publishers supply recipe notes in nonstandard, explicit metadata.
  const note = node.recipeNotes ?? node.notes;
  const lines = (Array.isArray(note) ? note.slice(0, 30) : [note]).map((item) => plainText(item, 4000)).filter(Boolean);
  return mergeRecipeNotes([...lines, nutritionNotes(node.nutrition)]);
}

function asRecipe(node: Record<string, unknown>): AIRecipeAnalysisResult | null {
  const title = plainText(node.name, 200);
  const rawIngredients = node.recipeIngredient ?? node.ingredients;
  const ingredients = (Array.isArray(rawIngredients) ? rawIngredients : typeof rawIngredients === "string" ? rawIngredients.split(/\r?\n/) : []).slice(0, 150).map((line) => plainText(line)).filter(Boolean);
  const steps = instructionGroups(node.recipeInstructions);
  const instructions = steps.flatMap((group) => group.instructions);
  if (!title || !ingredients.length || !instructions.length) return null;
  return {
    title, description: plainText(node.description, 2000),
    notes: supplementalNotes(node),
    ingredients, ingredientGroups: [{ name: "Ingredients", ingredients, sortOrder: 0 }],
    instructions, instructionGroups: steps,
    prepTime: formatWebsiteDuration(node.prepTime), cookTime: formatWebsiteDuration(node.cookTime),
    servings: recipeYield(node.recipeYield), category: recipeCategory(node.recipeCategory),
  };
}

export function extractWebsiteRecipe(html: string, pageUrl: string): AIRecipeAnalysisResult | null {
  const nodes: Record<string, unknown>[] = [];
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (!/(?:^|\s)type\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json'|application\/ld\+json(?=\s|$))/i.test(match[1])) continue;
    try {
      readRecipeNodes(JSON.parse(match[2].trim()), nodes);
    } catch { /* Ignore invalid metadata and check other scripts. */ }
  }
  const candidates = nodes.flatMap((node) => {
    const recipe = asRecipe(node);
    return recipe ? [{ node, recipe }] : [];
  });
  if (candidates.length === 1) return candidates[0].recipe;
  const matching = candidates.filter(({ node }) => {
    const entity = record(node.mainEntityOfPage);
    return [node.url, node["@id"], node.mainEntityOfPage, entity?.["@id"]].some((value) => normalizeRecipeWebsiteUrl(value) === pageUrl);
  });
  if (matching.length === 1) return matching[0].recipe;
  if (candidates.length > 1) {
    // Identical recipe entries are common in duplicated JSON-LD scripts.
    const unique = new Set(candidates.map(({ recipe }) => JSON.stringify(recipe)));
    if (unique.size === 1) return candidates[0].recipe;
    throw new Error("This page contains multiple recipes. Use a link to a single recipe, or paste its text.");
  }
  return null;
}

/** Bounded visible content for AI fallback on permitted sites without JSON-LD. */
export function websiteRecipeText(html: string): string {
  let content = html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|iframe|svg|nav|footer|header|aside|form)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ");
  const main = content.match(/<main\b[^>]*>([\s\S]*?)<\/main\s*>/i) || content.match(/<article\b[^>]*>([\s\S]*?)<\/article\s*>/i);
  if (main) content = main[1];
  const lines = content.replace(/<\/(?:p|div|li|h[1-6]|section|tr)>|<br\s*\/?>/gi, "\n").split(/\r?\n/).map((line) => plainText(line, 2000)).filter(Boolean).join("\n");
  if (lines.length <= 32_000) return lines;
  const ingredients = lines.search(/^ingredients\b/im);
  if (ingredients >= 0) return lines.slice(0, 4500) + "\n" + lines.slice(ingredients, ingredients + 27_000);
  return lines.slice(0, 32_000);
}
