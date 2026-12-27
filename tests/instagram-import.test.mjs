import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { MAX_INSTAGRAM_SCREENSHOT_DATA_LENGTH, MAX_INSTAGRAM_SCREENSHOTS } from "../lib/instagram-screenshots.ts";
import { normalizeInstagramUrl } from "../lib/instagram-url.ts";

const mockModule = (source) => `data:text/javascript,${encodeURIComponent(source)}`;
const authUrl = mockModule(`
  export const auth = { user: null };
  export async function getCurrentUser() { return auth.user; }
`);
const openAIUrl = mockModule(`
  export const calls = [];
  export const model = { content: "" };
  export default class OpenAI {
    chat = { completions: { create: async (request) => {
      calls.push(request);
      return {choices: [{message: {content: model.content}}]};
    } } };
  }
`);
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/auth-helpers") return { url: authUrl, shortCircuit: true };
    if (specifier === "openai") return { url: openAIUrl, shortCircuit: true };
    if (specifier.startsWith("@/lib/")) {
      return { url: new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
const { POST } = await import("../app/api/import-instagram/route.ts");
const { database } = await import("../lib/database.ts");
const { parseImportedRecipe } = await import("../lib/imported-recipe.ts");
hooks.deregister();
const { auth } = await import(authUrl);
const { model, calls } = await import(openAIUrl);
const screenshot = "data:image/png;base64,aW1hZ2U=";
const url = "https://www.instagram.com/reel/ABC_12/?igsh=tracking";
const source = "https://www.instagram.com/reel/ABC_12/";
const modelRecipe = {
  title: "Crispy potatoes",
  description: "Golden baked potatoes.",
  ingredientGroups: [{name: "Potatoes", ingredients: ["2 potatoes", "1 tbsp olive oil"]}],
  instructionGroups: [{name: "Bake", instructions: ["Bake until golden."]}],
  category: "Side Dish",
  prepTime: "",
  cookTime: "",
  servings: "",
  instagramUrl: "https://example.com/fake-source",
  image: "https://example.com/fake-image",
};
function request(body) {
  return new Request("http://localhost/api/import-instagram", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("normalizes Instagram permalinks and strips tracking information", () => {
  assert.equal(normalizeInstagramUrl(url), source);
  assert.equal(normalizeInstagramUrl(" https://instagram.com/p/Test-123#fragment "), "https://www.instagram.com/p/Test-123/");
  assert.equal(normalizeInstagramUrl("https://www.instagram.com/chef/reel/ABC_12/"), source);
  assert.equal(normalizeInstagramUrl("https://www.instagram.com/share/reel/sharecode/?igsh=tracking"), "https://www.instagram.com/share/reel/sharecode/");
});

test("rejects unsafe, lookalike, or non-post URLs", () => {
  for (const value of [null, 123, "https://www.instagram.com/chef/", "https://www.instagram.com.evil.test/p/id/", "https://instagram.com@evil.test/p/id/", "https://evil.test@instagram.com/p/id/", "http://instagram.com/p/id/", "https://www.instagram.com:1234/p/id/", "javascript:alert(1)", "https://www.instagram.com/p/id/extra/", "https://instagram.com/p/%2F/"]) {
    assert.equal(normalizeInstagramUrl(value), null, String(value));
  }
});

test("parses named ingredient and instruction groups, without inventing missing fields", () => {
  const recipe = parseImportedRecipe("```json\n" + JSON.stringify(modelRecipe) + "\n```");
  assert.deepEqual(recipe.ingredients, ["2 potatoes", "1 tbsp olive oil"]);
  assert.deepEqual(recipe.ingredientGroups, [{name: "Potatoes", ingredients: recipe.ingredients, sortOrder: 0}]);
  assert.deepEqual(recipe.instructionGroups, [{name: "Bake", instructions: ["Bake until golden."], sortOrder: 0}]);
  assert.equal(recipe.prepTime, "");
  assert.equal(recipe.cookTime, "");
  assert.equal(recipe.servings, "");
  assert.equal(recipe.instagramUrl, undefined);
  assert.equal(recipe.image, undefined);
  assert.equal(parseImportedRecipe("not JSON"), null);
  assert.equal(parseImportedRecipe(JSON.stringify({title: "Not a recipe"})), null);
});

test("keeps a partial caption editable when instructions or category are missing", () => {
  const result = parseImportedRecipe(JSON.stringify({title: "Potatoes", ingredients: ["2 potatoes", 7, ""], category: "Invalid", servings: 2}));
  assert.deepEqual(result.ingredients, ["2 potatoes"]);
  assert.deepEqual(result.instructions, []);
  assert.equal(result.category, "");
  assert.equal(result.servings, "2");
});

test("requires authentication before reading the body or calling OpenAI", async () => {
  for (const user of [null, {id: "anonymous", is_anonymous: true}]) {
    auth.user = user;
    const req = request({ instagramUrl: url, screenshots: [screenshot] });
    assert.equal((await POST(req)).status, 401);
    assert.equal(req.bodyUsed, false);
    assert.equal(calls.length, 0);
  }
});

test("rejects invalid links and missing, remote, oversized, or excessive screenshots before calling AI", async () => {
  auth.user = {id: "member", is_anonymous: false};
  for (const body of [
    {instagramUrl: "https://evil.test", screenshots: [screenshot]},
    {instagramUrl: url, screenshots: []},
    {instagramUrl: url, screenshots: ["https://example.com/image.jpg"]},
    {instagramUrl: url, screenshots: [`data:image/png;base64,${"a".repeat(MAX_INSTAGRAM_SCREENSHOT_DATA_LENGTH)}`]},
    {instagramUrl: url, screenshots: Array(MAX_INSTAGRAM_SCREENSHOTS + 1).fill(screenshot)},
  ]) {
    assert.equal((await POST(request(body))).status, 400);
  }
  assert.equal(calls.length, 0);
});

test("uses only inline screenshots for extraction, preserving user-supplied attribution", async () => {
  auth.user = {id: "member", is_anonymous: false};
  model.content = JSON.stringify(modelRecipe);
  const response = await POST(request({instagramUrl: url, screenshots: [screenshot]}));
  assert.equal(response.status, 200);
  const {recipe} = await response.json();
  assert.equal(recipe.instagramUrl, source);
  assert.equal(recipe.title, modelRecipe.title);
  const userContent = calls.at(-1).messages.at(-1).content;
  assert.equal(userContent[1].type, "image_url");
  assert.equal(userContent[1].image_url.url, screenshot);
  assert.equal(JSON.stringify(calls.at(-1).messages).includes(url), false);
  assert.equal(recipe.image, undefined);
});

test("returns a recoverable error for non-recipe and invalid model output", async () => {
  model.content = "invalid JSON";
  assert.equal((await POST(request({instagramUrl: url, screenshots: [screenshot]}))).status, 422);
  model.content = JSON.stringify({title: "Not a recipe"});
  assert.equal((await POST(request({instagramUrl: url, screenshots: [screenshot]}))).status, 422);
});

function mockDatabase() {
  const writes = [];
  let row = { id: "recipe-id", slug: "crispy-potatoes", user_id: "member", title: modelRecipe.title };
  return {
    writes,
    auth: { getUser: async () => ({data: {user: {id: "member"}}}) },
    from(table) {
      const chain = {
        insert([values]) { writes.push(values); row = {...row, ...values}; return chain; },
        update(values) { writes.push(values); row = {...row, ...values}; return chain; },
        select() { return chain; },
        eq() { return chain; },
        single: async () => ({data: row, error: null}),
        order: async () => ({data: [], error: null}),
      };
      assert.ok(["recipes", "ingredient_groups", "instruction_groups"].includes(table));
      return chain;
    },
  };
}

test("create, retrieve, edit, and remove Instagram attribution without writing camelCase fields", async () => {
  const db = mockDatabase();
  const created = await database.createRecipe(db, {title: modelRecipe.title, instagramUrl: url});
  assert.equal(created.instagramUrl, source);
  assert.equal(db.writes[0].instagram_url, source);
  assert.equal("instagramUrl" in db.writes[0], false);
  assert.equal((await database.getRecipeBySlug(db, "crispy-potatoes")).instagramUrl, source);
  const updated = await database.updateRecipe(db, "recipe-id", {instagramUrl: "https://instagram.com/p/Updated/"});
  assert.equal(updated.instagramUrl, "https://www.instagram.com/p/Updated/");
  const removed = await database.updateRecipe(db, "recipe-id", {instagramUrl: ""});
  assert.equal(removed.instagramUrl, undefined);
  assert.equal(db.writes.at(-1).instagram_url, null);
  await assert.rejects(database.updateRecipe(db, "recipe-id", {instagramUrl: "https://example.com/"}), /invalid Instagram/i);
});

test("manual and photo recipe writes omit the new field until it is supplied", async () => {
  const db = mockDatabase();
  await database.createRecipe(db, {title: "Manual recipe"});
  await database.updateRecipe(db, "recipe-id", {title: "Edited recipe"});
  assert.ok(db.writes.every((write) => !("instagram_url" in write)));
});

test("website source is saved, retrieved and editable independently of Instagram source", async () => {
  const db = mockDatabase();
  const url = "https://recipes.example.com/dish/?utm_source=share";
  const sourceUrl = "https://recipes.example.com/dish/";
  const created = await database.createRecipe(db, {title: "Website recipe", sourceUrl: url});
  assert.equal(created.sourceUrl, sourceUrl);
  assert.equal(db.writes[0].source_url, sourceUrl);
  assert.equal("sourceUrl" in db.writes[0], false);
  assert.equal("instagram_url" in db.writes[0], false);
  assert.equal((await database.getRecipeBySlug(db, "crispy-potatoes")).sourceUrl, sourceUrl);
  await database.updateRecipe(db, "recipe-id", {sourceUrl: ""});
  assert.equal(db.writes.at(-1).source_url, null);
  await assert.rejects(database.updateRecipe(db, "recipe-id", {sourceUrl: "javascript:alert(1)"}), /invalid recipe website/i);
});

test("recipe notes and nutritional data from screenshots are retained as editable plain text", async () => {
  const notes = "Chef's tip\nChill before serving.\n\nNutrition Facts (per serving)\nCalories: 250\nProtein: 8 g";
  model.content = JSON.stringify({ ...modelRecipe, notes });
  auth.user = {id: "member", is_anonymous: false};
  const result = await POST(request({ instagramUrl: url, screenshots: [screenshot] }));
  assert.equal(result.status, 200);
  assert.equal((await result.json()).recipe.notes, notes);
  assert.match(calls.at(-1).messages[0].content, /never estimate, calculate, infer/);
  assert.equal(parseImportedRecipe(JSON.stringify({...modelRecipe, notes: {injected: true}})).notes, "");
  assert.equal(parseImportedRecipe(JSON.stringify(modelRecipe)).notes, "");
});

test("recipe notes are stored and retrieved on the recipe independently of the private journal", async () => {
  const db = mockDatabase();
  const notes = "From the Editor\nRest the dish.\n\nNutrition Facts\nCalories: 350";
  const created = await database.createRecipe(db, { title: "Recipe with notes", notes: "  " + notes + "  " });
  assert.equal(created.notes, notes);
  assert.equal(db.writes[0].notes, notes);
  assert.equal((await database.getRecipeBySlug(db, "crispy-potatoes")).notes, notes);
  const updated = await database.updateRecipe(db, "recipe-id", { notes: "Edited notes" });
  assert.equal(updated.notes, "Edited notes");
  assert.equal((await database.updateRecipe(db, "recipe-id", { notes: "" })).notes, undefined);
  assert.equal(db.writes.at(-1).notes, null);
  await assert.rejects(database.updateRecipe(db, "recipe-id", { notes: "x".repeat(8001) }), /invalid recipe notes/i);
  await assert.rejects(database.createFeaturedRecipe(db, { title: "Featured", notes }), /administrator/);
  const priorAdmin = process.env.NEXT_PUBLIC_ADMIN_USER_ID;
  process.env.NEXT_PUBLIC_ADMIN_USER_ID = "member";
  try {
    const featured = await database.createFeaturedRecipe(db, { title: "Featured", notes });
    assert.equal(featured.notes, notes);
    assert.equal(featured.isPublic, true);
  } finally {
    if (priorAdmin === undefined) delete process.env.NEXT_PUBLIC_ADMIN_USER_ID;
    else process.env.NEXT_PUBLIC_ADMIN_USER_ID = priorAdmin;
  }
});

test("ordinary members cannot publish or feature a recipe through create", async () => {
  const db = mockDatabase();
  const created = await database.createRecipe(db, {
    title: "Personal recipe", isPublic: true, featured: true, byAdmin: true,
  });
  assert.equal(created.isPublic, false);
  assert.equal(created.featured, false);
  assert.equal(db.writes[0].by_admin, false);
  assert.equal("isPublic" in db.writes[0], false);
  assert.equal("byAdmin" in db.writes[0], false);
});
