import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { isRecipeAdministrator } from "../lib/admin-access.ts";

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/lib/")) {
      return { url: new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, shortCircuit: true };
    }
    if (specifier.startsWith("./") && context.parentURL?.startsWith(new URL("../lib/", import.meta.url).href) && !specifier.endsWith(".ts")) {
      return { url: new URL(specifier + ".ts", context.parentURL).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  }
});
const { adminRecipePayload, listAdminRecipes, readAdminRecipe, saveAdminRecipe, deleteAdminRecipe } = await import("../lib/admin-recipes.ts");
hooks.deregister();

const recipe = {
  title: " Tomato Soup ", description: "Soup", notes: "Serve hot",
  ingredients: ["Tomatoes"], instructions: ["Cook"], servings: "2",
  category: "Dinner", featured: true, featuredOrder: 3,
  ingredientGroups: [{name:"Soup", ingredients:["Tomatoes"]}],
  instructionGroups: [{name:"Stove", instructions:["Cook"]}],
  isPublic: false, byAdmin: false, userId:"forged-owner", slug:"forged-slug",
};

test("only the configured non-anonymous user is shown Admin access", () => {
  const prior = process.env.NEXT_PUBLIC_ADMIN_USER_ID;
  process.env.NEXT_PUBLIC_ADMIN_USER_ID = "publisher";
  try {
    assert.equal(isRecipeAdministrator({id:"publisher"}), true);
    assert.equal(isRecipeAdministrator({id:"member", user_metadata:{role:"admin"}}), false);
    assert.equal(isRecipeAdministrator({id:"publisher", is_anonymous:true}), false);
    assert.equal(isRecipeAdministrator(null), false);
  } finally {
    if (prior === undefined) delete process.env.NEXT_PUBLIC_ADMIN_USER_ID;
    else process.env.NEXT_PUBLIC_ADMIN_USER_ID = prior;
  }
});
test("editor payload preserves content and never includes owner, slug or visibility", () => {
  const payload = adminRecipePayload(recipe);
  assert.equal(payload.recipe.title, "Tomato Soup");
  assert.equal(payload.recipe.notes, "Serve hot");
  assert.equal(payload.recipe.featured_order, 3);
  assert.equal(payload.recipe.user_id, undefined);
  assert.equal(payload.recipe.slug, undefined);
  assert.equal(payload.recipe.is_public, undefined);
  assert.equal(payload.recipe.by_admin, undefined);
  assert.deepEqual(payload.ingredientGroups, recipe.ingredientGroups);
  assert.deepEqual(payload.instructionGroups, recipe.instructionGroups);
  assert.equal(adminRecipePayload({...recipe, featured:false}).recipe.featured_order, null);
  assert.equal(adminRecipePayload({...recipe, featuredOrder:undefined}).recipe.featured_order, null);
});
function mock(data, error = null) {
  const calls = [];
  return {
    calls,
    rpc(name, params) {
      calls.push({name, params});
      const result = Promise.resolve({data,error});
      result.abortSignal = () => result;
      return result;
    },
  };
}
test("catalogue reads use dedicated RPC and preserve hidden status", async () => {
  const db = mock({count:1,items:[{id:"recipe",hiddenByMe:true}]});
  assert.equal((await listAdminRecipes(db,{term:"Soup",category:"Dinner",featured:true,page:2},new AbortController().signal)).items[0].hiddenByMe,true);
  assert.deepEqual(db.calls[0], {name:"admin_public_recipes",params:{operation:"list",search_term:"Soup",category_filter:"Dinner",featured_only:true,page_number:2}});
  const detail = mock({id:"recipe",user_id:"another",is_public:true,ingredientGroups:[{name:"Soup",ingredients:["Tomatoes"]}]});
  const result = await readAdminRecipe(detail,"recipe",new AbortController().signal);
  assert.equal(result.userId,"another");
  assert.equal(result.isPublic,true);
  assert.deepEqual(result.ingredientGroups[0].ingredients,["Tomatoes"]);
});
test("global mutations use only admin operations, not personal hide or table delete", async () => {
  const db = mock({id:"recipe"});
  assert.equal(await saveAdminRecipe(db,recipe),"recipe");
  assert.equal(await saveAdminRecipe(db,recipe,"recipe"),"recipe");
  await deleteAdminRecipe(db,"recipe");
  assert.deepEqual(db.calls.map(call => call.params.operation),["create","update","delete"]);
  assert.equal(db.calls[1].params.target_id,"recipe");
  assert.equal(db.calls[2].params.target_id,"recipe");
  assert.ok(db.calls.every(call => call.name === "admin_public_recipes"));
  await assert.rejects(deleteAdminRecipe(mock(null,{code:"42501"}),"recipe"), error=>error.code==="42501");
  await assert.rejects(deleteAdminRecipe(mock({id:"different"}),"recipe"), /not deleted/);
});
