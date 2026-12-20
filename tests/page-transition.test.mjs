import { test } from "node:test";
import assert from "node:assert/strict";
import { entersFromLeft, isRecipeDetailPath } from "../lib/page-transition.ts";

const recipe = "/recipe/stuffed-bell-peppers";

test("recipe details slide in from the right from every recipe list", () => {
  for (const source of [
    "/", "/my-recipes", "/search", "/favorites", "/collections/sunday",
    "/category/dinner", "/recently-viewed", "/history", "/shopping-list", "/journal",
  ]) {
    assert.equal(entersFromLeft(source, recipe, null), false);
    // Reopening a recipe immediately after returning to the list.
    assert.equal(entersFromLeft(source, recipe, recipe), false);
  }
});

test("back navigation and the cookbook navigation keep their existing direction", () => {
  assert.equal(entersFromLeft(recipe, "/category/dinner", "/category/dinner"), true);
  assert.equal(entersFromLeft(recipe, "/", "/"), true);
  assert.equal(entersFromLeft(`${recipe}/edit`, recipe, null), true);
  assert.equal(entersFromLeft("/profile", "/my-recipes", null), true);
  assert.equal(entersFromLeft("/my-recipes", "/profile", null), false);
});

test("categories slide in from the right when opened or reopened from home", () => {
  for (const category of ["/category/appetizer", "/category/dinner", "/category/dessert"]) {
    assert.equal(entersFromLeft("/", category, null), false);
    assert.equal(entersFromLeft("/", category, category), false);
    assert.equal(entersFromLeft(category, "/", "/"), true);
    assert.equal(entersFromLeft(recipe, category, category), true);
  }
});

test("recipe detail matching excludes editor and other routes", () => {
  assert.equal(isRecipeDetailPath(recipe), true);
  assert.equal(isRecipeDetailPath(`${recipe}/`), true);
  assert.equal(isRecipeDetailPath(`${recipe}/edit`), false);
  assert.equal(isRecipeDetailPath("/recipe"), false);
  assert.equal(isRecipeDetailPath("/category/dinner"), false);
});
