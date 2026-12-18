import { test } from "node:test";
import assert from "node:assert/strict";
import { shoppingTotals, scaleIngredient, scaleInstruction, servingBase, shoppingSource, shoppingAmounts } from "../lib/recipe-scaling.ts";

test("recognizes servings and uses a rounded midpoint for ranges", () => {
  assert.deepEqual(servingBase("Serves 4"), { count: 4, range: false });
  assert.deepEqual(servingBase("4–6 people"), { count: 5, range: true });
  assert.equal(servingBase("2 to 3 servings").count, 3);
  for (const value of ["", "0", "1 loaf", "6-2", "family size"]) {
    assert.equal(servingBase(value), null);
  }
});

test("scales the leading quantity without changing later numbers", () => {
  for (const [input, factor, expected] of [
    ["1½ teaspoons ginger", 2, "3 teaspoons ginger"],
    ["1 1/2 cups flour", 0.5, "3/4 cup flour"],
    ["1-1/2 cups flour", 2, "3 cups flour"],
    ["¼ cup water", 0.5, "1/8 cup water"],
    ["1/3 cup rice", 3, "1 cup rice"],
    ["1 tablespoon oil", 2, "2 tablespoons oil"],
    ["2–3 cloves garlic", 1.5, "3–4 1/2 cloves garlic"],
    ["1/2 to 1 tsp salt", 2, "1 to 2 tsp salt"],
    ["0.5kg flour", 2, "1kg flour"],
    ["1,000 g flour", 0.5, "500 g flour"],
    ["2 (14 oz) cans tomatoes", 2, "4 (14 oz) cans tomatoes"],
    ["3 carrots, in 1-inch pieces", 2, "6 carrots, in 1-inch pieces"],
  ]) {
    assert.equal(scaleIngredient(input, factor), expected);
    assert.equal(scaleIngredient(input, 1), input);
  }
});

test("keeps ambiguous, non-quantity, or invalid amounts intact", () => {
  for (const input of ["Salt to taste", "1/0 cup", "2% milk", "1-inch slice", "1,5 g salt", "200°C"]) {
    assert.equal(scaleIngredient(input, 2), input);
  }
});

test("scales ingredients throughout a step while keeping heat and timing", () => {
  const lines = ["3 large eggs", "2 carrots", "6 pork chops", "1 cup milk"];
  for (const [input, expected] of [
    ["Mix 1½ cups flour, 2 eggs and 1/4 tsp salt. Bake at 350°F for 20–25 minutes.",
     "Mix 3 cups flour, 4 eggs and 1/2 tsp salt. Bake at 350°F for 20–25 minutes."],
    ["Add 250ml water and 2 carrots. Simmer 1 1/2 hours at 90 C.",
     "Add 500ml water and 4 carrots. Simmer 1 1/2 hours at 90 C."],
    ["Sear 6 pork chops for 3–4 minutes per side, until 145 °F.",
     "Sear 12 pork chops for 3–4 minutes per side, until 145 °F."],
    ["Step 2: Whisk 1 to 2 tablespoons oil into ½ cup milk for 30 seconds.",
     "Step 2: Whisk 2 to 4 tablespoons oil into 1 cup milk for 30 seconds."],
    ["Add 1–2 cloves of garlic and 0.5 kg tomatoes.",
     "Add 2–4 cloves of garlic and 1 kg tomatoes."],
  ]) {
    assert.equal(scaleInstruction(input, 2, lines), expected);
    assert.equal(scaleInstruction(input, 1, lines), input);
  }
  assert.equal(scaleInstruction("Add 2 cups milk and wait 10 min.", 0.5, lines),
    "Add 1 cup milk and wait 10 min.");
});

test("keeps unrelated numbers intact", () => {
  for (const text of [
    "Preheat to 180°C (350°F), gas mark 4. Cook for 10 to 15 minutes.",
    "Cut into ¾–1 inch thick chops. Chill 2 hours or overnight.",
    "Heat a 2 quart saucepan. Add broth 1 cup at a time.",
    "Use a 9 x 13 pan. Divide into 3 batches.",
    "Reserve 1/2 of the broth for the last 5 minutes.",
    "Refrigerate 20–30 minutes before cooking.",
    "Bake at 200C for 25min, then rest for 1½ hours.",
  ]) assert.equal(scaleInstruction(text, 2, ["2 cups of broth"]), text);
});

test("shopping list identity survives serving and unit changes", () => {
  const amounts = shoppingAmounts("dish", [
    { ingredients: ["1 cup milk", "2 eggs"] },
    { ingredients: ["¼ cup milk"] },
  ], 2);
  const lookup = (line, position = "0-0", id = "dish") =>
    amounts.get(shoppingSource(id, position, line));
  assert.equal(lookup("1/2 cup milk"), "2 cups milk");
  assert.equal(lookup("3 cups milk"), "2 cups milk");
  assert.equal(lookup("1 egg", "0-1"), "4 eggs");
  assert.equal(lookup("¼ cup milk", "1-0"), "1/2 cup milk");
  assert.equal(lookup("1 cup oil"), undefined);
  assert.equal(lookup("1 cup milk", "0-0", "other"), undefined);
  assert.equal(lookup("1 cup milk", "0-2"), undefined);
  assert.equal(lookup("milk"), undefined);
});

function ingredient(id, text, bought = false) {
  return { recipe: { id }, text, bought };
}

test("shared totals follow either recipe's servings without modifying sources", () => {
  for (const [a, b, expected] of [
    [1, 1, "1 1/2 cups flour"],
    [2, 1, "2 1/2 cups flour"],
    [2, 3, "3 1/2 cups flour"],
    [1, 3, "2 1/2 cups flour"],
    [1, 1, "1 1/2 cups flour"],
  ]) {
    const rows = [
      ingredient("bread", scaleIngredient("1 cup flour", a)),
      ingredient("cake", scaleIngredient("½ cup Flour", b)),
    ];
    const original = structuredClone(rows);
    assert.deepEqual(shoppingTotals(rows), [{ bought: false, text: expected, sources: original }]);
    assert.deepEqual(rows, original);
    assert.equal(shoppingTotals(rows.slice(1))[0].text, rows[1].text);
  }
});

test("compatible measures and counted ingredients add in either order", () => {
  for (const [first, second, total] of [
    ["1 tbsp oil", "1½ teaspoons oil", "4 1/2 teaspoons oil"],
    ["250g butter", "½ kilogram butter", "750 g butter"],
    ["1 litre milk", "100 ml milk", "1100 ml milk"],
    ["1 egg", "2 eggs", "3 eggs"],
    ["1 tomato", "2 tomatoes", "3 tomatoes"],
    ["1–2 cloves garlic", "3 cloves garlic", "4–5 cloves garlic"],
    ["1/3 cup of rice", "⅔ cup rice", "1 cup rice"],
  ]) {
    const rows = [ingredient("a", first), ingredient("b", second)];
    assert.deepEqual(shoppingTotals(rows).map(line => line.text), [total]);
    assert.deepEqual(shoppingTotals(rows.reverse()).map(line => line.text), [total]);
  }
});

test("bought, manual, incompatible and ambiguous entries stay separate", () => {
  const rows = [
    ingredient("a", "1 cup milk"),
    ingredient("b", "1 cup milk", true),
    { text: "1 cup milk", bought: false },
    ingredient("c", "1 g milk"),
    ingredient("d", "1 cup almond milk"),
    ingredient("e", "salt to taste"),
    ingredient("f", "salt to taste"),
    ingredient("g", "2% milk"),
    ingredient("h", "1% milk"),
  ];
  assert.equal(shoppingTotals(rows).length, rows.length);
  const bought = shoppingTotals(rows.slice(0, 2).map(row => ({...row, bought: true})));
  assert.equal(bought.length, 1);
  assert.equal(bought[0].bought, true);
  assert.equal(bought[0].text, "2 cups milk");
});
