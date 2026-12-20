import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveCookbookSpotlight } from "../lib/cookbook-spotlight.ts";
import { changeCookbookSpotlight, readCookbookSpotlight } from "../lib/cookbook-spotlight-data.ts";

const recipe = (id, image) => ({ id, title: id, slug: id, image });
const newest = recipe("newest");
const photographed = recipe("photographed", "photo.webp");
const older = recipe("older");
const featured = recipe("featured");
const defaults = { member: true, firstPage: [newest, photographed], recent: [newest, photographed], featured: [featured] };

test("a pinned recipe takes priority even when outside the recent shelf", () => {
  assert.deepEqual(resolveCookbookSpotlight({ ...defaults, pinned: older }), { recipe: older, personal: true });
});

test("automatic spotlight prefers the first recent recipe with an image", () => {
  assert.deepEqual(resolveCookbookSpotlight({ ...defaults, pinned: null }), { recipe: photographed, personal: true });
  assert.deepEqual(resolveCookbookSpotlight({ ...defaults, firstPage: [newest], recent: [newest] }), { recipe: newest, personal: true });
});

test("guests and empty cookbooks use featured recipes", () => {
  assert.deepEqual(resolveCookbookSpotlight({ ...defaults, member: false, pinned: older }), { recipe: featured, personal: false });
  assert.deepEqual(resolveCookbookSpotlight({ ...defaults, recent: [], firstPage: [] }), { recipe: featured, personal: false });
  assert.deepEqual(resolveCookbookSpotlight({ ...defaults, member: false, featured: [] }), { recipe: undefined, personal: false });
});

function mockClient(results = []) {
  const calls = [];
  const builder = {
    then(resolve, reject) { return Promise.resolve(results.shift()).then(resolve, reject); },
  };
  for (const method of ["select", "eq", "maybeSingle", "returns", "abortSignal", "delete", "upsert", "single"]) {
    builder[method] = (...args) => { calls.push([method, ...args]); return builder; };
  }
  return {
    calls,
    client: {
      from(table) { calls.push(["from", table]); return builder; },
      rpc(name, args) { calls.push(["rpc", name, args]); return Promise.resolve(results.shift()); },
    },
  };
}

test("read is scoped to the signed-in owner's recipe and supports cancellation", async () => {
  const { client, calls } = mockClient([{ data: { recipe: older }, error: null }]);
  const signal = new AbortController().signal;
  assert.equal(await readCookbookSpotlight(client, "owner", signal), older);
  assert.deepEqual(calls.filter(([method]) => method === "eq"), [["eq", "user_id", "owner"], ["eq", "recipe.user_id", "owner"]]);
  assert.ok(calls.some(([method, value]) => method === "abortSignal" && value === signal));
  const empty = mockClient([{ data: null, error: null }]);
  assert.equal(await readCookbookSpotlight(empty.client, "owner"), null);
});

test("selection upserts one preference per account and returns the chosen card", async () => {
  const { client, calls } = mockClient([{ data: { recipe: older }, error: null }]);
  assert.deepEqual(await changeCookbookSpotlight(client, "owner", { kind: "choose", recipeId: older.id }), { kind: "selected", recipe: older });
  assert.deepEqual(calls.find(([method]) => method === "upsert"), ["upsert", { user_id: "owner", recipe_id: older.id }, { onConflict: "user_id" }]);
});

test("surprise excludes the current recipe and pins its replacement", async () => {
  const { client, calls } = mockClient([{ data: older.id, error: null }, { data: { recipe: older }, error: null }]);
  assert.deepEqual(await changeCookbookSpotlight(client, "owner", { kind: "surprise", currentId: newest.id }), { kind: "selected", recipe: older });
  assert.deepEqual(calls[0], ["rpc", "random_cookbook_recipe", { excluded_recipe_id: newest.id }]);
  assert.equal(calls.find(([method]) => method === "upsert")[1].recipe_id, older.id);
  for (const data of [null, newest.id]) {
    const noOther = mockClient([{ data, error: null }]);
    assert.deepEqual(await changeCookbookSpotlight(noOther.client, "owner", { kind: "surprise", currentId: newest.id }), { kind: "no-alternative" });
    assert.equal(noOther.calls.length, 1);
  }
});

test("reset removes only the account's preference", async () => {
  const { client, calls } = mockClient([{ data: null, error: null }]);
  assert.deepEqual(await changeCookbookSpotlight(client, "owner", { kind: "automatic" }), { kind: "automatic" });
  assert.deepEqual(calls, [["from", "cookbook_spotlights"], ["delete"], ["eq", "user_id", "owner"]]);
});

test("database errors propagate instead of claiming that a selection succeeded", async () => {
  const error = new Error("permission denied");
  const read = mockClient([{ error }]);
  await assert.rejects(readCookbookSpotlight(read.client, "owner"), /permission denied/);
  for (const change of [{ kind: "choose", recipeId: older.id }, { kind: "surprise", currentId: newest.id }, { kind: "automatic" }]) {
    const { client } = mockClient([{ error }]);
    await assert.rejects(changeCookbookSpotlight(client, "owner", change), /permission denied/);
  }
});
