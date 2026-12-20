import { test } from "node:test";
import assert from "node:assert/strict";
import { formatShortRecipeTime } from "../lib/recipe-time.ts";

test("recipe card times use a consistent min abbreviation", () => {
  for (const [input, expected] of [
    ["10 minutes", "10 min"],
    ["1 minute", "1 min"],
    ["15 min", "15 min"],
    ["20 MINS.", "20 min"],
    ["8-10 minutes", "8-10 min"],
    ["10min", "10 min"],
    ["0", "0 min"],
    ["15", "15 min"],
    ["8–10", "8–10 min"],
    ["1 hour 30 minutes", "1 hour 30 min"],
    ["2 hours", "2 hours"],
    ["overnight", "overnight"],
    [" ", ""],
    [undefined, ""],
    [null, ""],
  ]) assert.equal(formatShortRecipeTime(input), expected);
});
