import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { isPersonalRecipe, recipeRemovalKind } from "../lib/recipe-visibility.ts";

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/lib/")) return { url: new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, shortCircuit: true };
    if (specifier.startsWith("./") && context.parentURL?.startsWith(new URL("../lib/", import.meta.url).href) && !specifier.endsWith(".ts")) {
      return { url: new URL(specifier + ".ts", context.parentURL).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  }
});
const { database } = await import("../lib/database.ts");
const { publicRecipeUrl } = await import("../lib/recipe-share.ts");
hooks.deregister();

const personal = { userId: "member", isPublic: false };
const catalogue = { userId: "editor", isPublic: true };
test("badges and removal distinguish owner, public and guest", () => {
  assert.equal(isPersonalRecipe(personal, "member"), true);
  assert.equal(isPersonalRecipe(personal, "other"), false);
  assert.equal(isPersonalRecipe(catalogue, "editor"), false);
  assert.equal(isPersonalRecipe(personal, undefined), false);
  assert.equal(recipeRemovalKind(personal, "member"), "delete");
  assert.equal(recipeRemovalKind(personal, "other"), null);
  assert.equal(recipeRemovalKind(catalogue, "member"), "hide");
  assert.equal(recipeRemovalKind(catalogue, "editor"), "hide");
  assert.equal(recipeRemovalKind(catalogue, undefined), null);
});
test("sharing uses explicit visibility, never legacy editorial flags", () => {
  assert.match(publicRecipeUrl({ ...catalogue, slug: "soup" }), /\/recipe\/soup$/);
  assert.equal(publicRecipeUrl({ ...personal, slug: "private", byAdmin: true, featured: true }), null);
});
function mockClient(recipe, user = {id: "member"}, failDelete = false) {
  const operations = [];
  return {
    operations,
    auth: { getUser: async () => ({data: {user}}) },
    from(table) {
      let operation = "read";
      const chain = {
        select() { return chain; },
        eq() { return chain; },
        delete() { operation = "delete"; operations.push(["delete", table]); return chain; },
        insert(row) { operations.push(["insert", table, row]); return Promise.resolve({error: null}); },
        single: async () => operation === "delete" && failDelete
          ? {error: {code: "PGRST116"}}
          : {data: recipe, error: null},
      };
      return chain;
    },
    storage: { from: (bucket) => ({ remove: async (paths) => {
      operations.push(["remove", bucket, paths]); return {error: null};
    } }) },
  };
}
test("removing public recipes only inserts an account exclusion, even for their author", async () => {
  for (const owner of ["editor", "member"]) {
    const db = mockClient({id: "id", user_id: owner, is_public: true, image_path: "public.jpg"});
    await database.deleteRecipe(db, "id");
    assert.deepEqual(db.operations, [["insert", "hidden_recipes", {recipe_id:"id"}]]);
  }
});
test("private deletion uses parent cascade and cleans up storage only after confirmed deletion", async () => {
  const row = {id:"id", user_id:"member", is_public:false, image_path:"mine.jpg"};
  const db = mockClient(row);
  await database.deleteRecipe(db, "id");
  assert.deepEqual(db.operations, [["delete", "recipes"], ["remove", "recipe-images", ["mine.jpg"]]]);
  const blocked = mockClient(row, {id:"member"}, true);
  await assert.rejects(database.deleteRecipe(blocked, "id"), /Failed to delete/);
  assert.deepEqual(blocked.operations, [["delete", "recipes"]]);
});
test("other members, guests and anonymous sessions cannot remove private recipes", async () => {
  for (const user of [{id:"other"}, null, {id:"member", is_anonymous:true}]) {
    const db = mockClient({id:"id",user_id:"member",is_public:false}, user);
    await assert.rejects(database.deleteRecipe(db, "id"));
    assert.deepEqual(db.operations, []);
  }
});
