import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { MAX_RECIPE_NOTES_LENGTH, mergeRecipeNotes, normalizeRecipeNotes } from "../lib/recipe-notes.ts";

const mockModule = (source) => `data:text/javascript,${encodeURIComponent(source)}`;
const aiUrl = mockModule(`
export const model = { responses: [], requests: [] };
export default class OpenAI {
  chat = { completions: { create: async (request) => {
    model.requests.push(request);
    return { choices: [{message:{content: JSON.stringify(model.responses.shift())}}] };
  } } };
}`);
const nextUrl = mockModule(`export const NextResponse = {json: (data, options) => Response.json(data, options)}; export class NextRequest {}`);
const hooks = registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier === "next/server") return { url: nextUrl, shortCircuit: true };
  if (specifier === "openai") return { url: aiUrl, shortCircuit: true };
  if (specifier.startsWith("@/lib/")) return { url: new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, shortCircuit: true };
  if (specifier.startsWith("./") && context.parentURL?.includes("/lib/") && !specifier.endsWith(".ts")) return { url: new URL(specifier + ".ts", context.parentURL).href, shortCircuit: true };
  return nextResolve(specifier, context);
} });
const { POST } = await import("../app/api/analyze-recipe/route.ts");
const { recipeText } = await import("../lib/recipe-share.ts");
hooks.deregister();
const { model } = await import(aiUrl);

test("notes preserve paragraph boundaries, reject non-text and stay bounded", () => {
  assert.equal(normalizeRecipeNotes("  Chef notes\r\n\r\nNutrition Facts\r\nProtein 8 g  "), "Chef notes\n\nNutrition Facts\nProtein 8 g");
  assert.equal(normalizeRecipeNotes({body: "not a string"}), "");
  assert.equal(normalizeRecipeNotes("x".repeat(MAX_RECIPE_NOTES_LENGTH + 1)).length, MAX_RECIPE_NOTES_LENGTH);
  assert.equal(mergeRecipeNotes(["Tip A", " Tip A ", "", "Nutrition Facts\nFat: 5 g"]), "Tip A\n\nNutrition Facts\nFat: 5 g");
});

test("shared recipe text contains recipe-level notes but excludes private journal entries", () => {
  const text = recipeText({ title: "Soup", ingredients: ["Water"], instructions: ["Simmer"], notes: "Tip: serve hot.", privateNote: "Secret journal entry" });
  assert.match(text, /Recipe Notes\nTip: serve hot\./);
  assert.doesNotMatch(text, /Secret journal entry/);
  assert.doesNotMatch(recipeText({title: "Soup"}), /Recipe Notes/);
});

test("photo imports preserve supplemental notes, including a separate nutrition image, and deduplicate overlapping scans", async () => {
  const previous = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "test-only";
  try {
    const base = { title: "Soup", description: "", ingredients: ["water"], instructions: ["Simmer."], servings: "2", category: "Dinner", notes: "Cook's tip\nServe warm." };
    model.responses = [base, { ...base, ingredients: [], instructions: [], notes: "Nutrition Facts\nProtein: 5 g" }, base];
    model.requests.length = 0;
    const result = await POST(new Request("http://localhost", { method: "POST", body: JSON.stringify({imageData:["data:image/png;base64,a","data:image/png;base64,b","data:image/png;base64,c"]}) }));
    assert.equal(result.status, 200);
    assert.equal((await result.json()).recipe.notes, "Cook's tip\nServe warm.\n\nNutrition Facts\nProtein: 5 g");
    assert.match(model.requests[0].messages[1].content[0].text, /never estimate, calculate, infer/);
    model.responses = [base];
    const single = await POST(new Request("http://localhost", { method: "POST", body: JSON.stringify({imageData:"data:image/png;base64,a"}) }));
    assert.equal((await single.json()).recipe.notes, base.notes);
  } finally {
    if (previous === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previous;
  }
});
