// Only treat a count or a serving range as a yield. "1 loaf" isn't one serving.
export function servingBase(value: string) {
  const match = String(value ?? "").trim().match(
    /^(?:serves?\s+|makes\s+)?(\d+)(?:\s*(?:[-–—]|to)\s*(\d+))?(?:\s+(?:servings?|people|portions?|persons?))?$/i,
  );
  if (!match) return null;
  const low = Number(match[1]);
  const high = Number(match[2] ?? low);
  if (!low || high < low || !Number.isSafeInteger(high)) return null;
  return { count: Math.round((low + high) / 2), range: high !== low };
}

const fractions: Record<string, number> = {
  "¼": 1/4, "½": 1/2, "¾": 3/4, "⅓": 1/3, "⅔": 2/3,
  "⅛": 1/8, "⅜": 3/8, "⅝": 5/8, "⅞": 7/8, "⅙": 1/6, "⅚": 5/6,
  "⅕": 1/5, "⅖": 2/5, "⅗": 3/5, "⅘": 4/5,
};
const glyph = "[" + Object.keys(fractions).join("") + "]";
const amount = String.raw`(?:\d+[\s-]+\d+\s*[/⁄]\s*\d+|\d+\s*[/⁄]\s*\d+|(?:\d+\s*)?${glyph}|\d*\.\d+|\d{1,3}(?:,\d{3})+|\d+)`;
const amountRange = String.raw`(${amount})(?:(\s*(?:[-–—]|to)\s*)(${amount}))?`;
const quantity = new RegExp(
  String.raw`^(\s*(?:[-•*]\s+)?(?:(?:about|approximately|scant|heaping)\s+)?)${amountRange}`,
  "i",
);

function parseAmount(value: string) {
  const last = value.slice(-1);
  if (fractions[last]) return Number(value.slice(0, -1)) + fractions[last];
  const fraction = value.match(/^(?:(\d+)[\s-]+)?(\d+)\s*[/⁄]\s*(\d+)$/);
  if (fraction) {
    return Number(fraction[1] ?? 0) + Number(fraction[2]) / Number(fraction[3]);
  }
  return Number(value.replaceAll(",", ""));
}

function formatAmount(value: number) {
  const whole = Math.floor(value);
  for (let denominator = 1; denominator <= 16; denominator++) {
    const numerator = Math.round((value - whole) * denominator);
    if (Math.abs(whole + numerator / denominator - value) < 1e-9) {
      if (denominator === 1) return String(whole + numerator);
      return (whole ? whole + " " : "") + numerator + "/" + denominator;
    }
  }
  return String(Number(value.toFixed(3)) || Number(value.toPrecision(2)));
}

const unitName = /^(\s+)(cups?|tablespoons?|teaspoons?|pounds?|ounces?|grams?|kilograms?|milliliters?|liters?|cloves?|eggs?|slices?|cans?|sticks?|sprigs?|stalks?|sheets?|packets?)\b/i;

function agreeUnit(text: string, amount: number) {
  return text.replace(unitName, (_, space, word) =>
    space + word.replace(/s$/i, "") + (amount > 1 ? "s" : ""),
  );
}

// Leave package sizes, percentages, dimensions and preparation notes intact.
export function scaleIngredient(line: string, factor: number): string {
  if (factor === 1 || !Number.isFinite(factor) || factor <= 0) return line;
  const match = line.match(quantity);
  if (!match) return line;
  const [matched, prefix, first, separator, second] = match;
  const rest = line.slice(matched.length);
  if (/^(?:[.,]\d|\s*[%°"″/⁄]|\s*[-–—]?\s*(?:inch(?:es)?|cm|mm)\b|\s*in\.|[a-z]+\d)/i.test(rest)) return line;
  const start = parseAmount(first) * factor;
  const end = second ? parseAmount(second) * factor : start;
  if (!Number.isFinite(start) || !Number.isFinite(end)) return line;
  const scaled = formatAmount(start) + (second ? separator + formatAmount(end) : "");
  return prefix + scaled + agreeUnit(rest, end);
}

// Require an ingredient unit or a name from the recipe. In particular, a
// single "C" could be Celsius, so never interpret it as a cup here.
const instructionAmount = new RegExp(
  String.raw`(?<![\w/⁄.])${amountRange}\s*[a-z]+\b`,
  "gi",
);
const measure = /^(?:cups?|tbsps?|tsps?|kg|mg|g|ml|l|lbs?|oz|pints?|quarts?|qt|pt|gallons?|litres?|millilitres?|pinch(?:es)?|dashes?|handfuls?|bunch(?:es)?|jars?|bags?|cubes?)$/i;
const nonIngredient = /^(?:of|the|a|and|or|to|for|more|additional|extra|full|short|long|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|degrees?|celsius|fahrenheit|c|f|k|inch(?:es)?|in|cm|mm|times?|steps?|batches?|pieces?|parts?|portions?|servings?)$/i;
const equipmentOrRate = /^\s*(?:[-–]\s*)?(?:pans?|pots?|saucepans?|skillets?|dishes|dish|bowls?|tins?|molds?|trays?|at a time|each|per\b)\b/i;

export function scaleInstruction(
  text: string,
  factor: number,
  ingredientLines: string[] = [],
): string {
  if (factor === 1 || !Number.isFinite(factor) || factor <= 0) return text;

  return text.replace(instructionAmount, (matched, _first, _sep, _last, offset) => {
    const word = matched.match(/[a-z]+$/i)![0];
    const after = text.slice(offset + matched.length);
    if (nonIngredient.test(word) || equipmentOrRate.test(after)) return matched;
    // Also protect qualified durations such as "2 full minutes".
    if (/^\s+(?:minutes?|hours?|seconds?|degrees?|pans?|bowls?|pieces?)\b/i.test(after)) {
      return matched;
    }

    if (!measure.test(word) && !unitName.test(" " + word)) {
      // Counted ingredients such as "2 pork chops" or "3 carrots".
      const noun = word.toLowerCase().replace(/s$/, "");
      if (!ingredientLines.some((line) => {
        const name = line.replace(quantity, "").trim().toLowerCase();
        return name.split(/[,;(]/, 1)[0].split(/\s+/).some(
          (token) => token.replace(/s$/, "") === noun,
        );
      })) return matched;
    }
    return scaleIngredient(matched, factor);
  });
}

// Match only the part we can safely scale. Keep the position, descriptive
// text and package sizes so an edited recipe can't replace a different item.
export function shoppingSource(recipeId: string, position: string, line: string) {
  const match = line.match(quantity);
  const identity = match
    ? match[1] + "#" + agreeUnit(line.slice(match[0].length), 1)
    : line;
  return JSON.stringify([recipeId, position, identity]);
}

export function shoppingAmounts(
  recipeId: string,
  groups: { ingredients: string[] }[],
  factor: number,
) {
  const amounts = new Map<string, string>();
  groups.forEach((group, i) =>
    group.ingredients.forEach((line, j) => {
      const key = shoppingSource(recipeId, i + "-" + j, line);
      amounts.set(key, scaleIngredient(line, factor));
    }),
  );
  return amounts;
}

// Only convert within compatible measures. Never infer a weight from a volume.
const shoppingUnits = [
  ["g", 1, "g", "gram", "grams"],
  ["g", 1000, "kg", "kilogram", "kilograms"],
  ["ml", 1, "ml", "milliliter", "milliliters", "millilitre", "millilitres"],
  ["ml", 1000, "l", "liter", "liters", "litre", "litres"],
  ["oz", 1, "oz", "ounce", "ounces"],
  ["oz", 16, "lb", "lbs", "pound", "pounds"],
  ["spoon", 1, "teaspoon", "tsp", "tsps", "teaspoons"],
  ["spoon", 3, "tablespoon", "tbsp", "tbsps", "tablespoons"],
  ["cup", 1, "cup", "cups"],
] as const;

const countedFoods = /\b(eggs?|lemons?|limes?|carrots?|onions?|apples?|bananas?|potato(?:es)?|tomato(?:es)?|peppers?|cloves?|slices?|cans?|sticks?|sprigs?|stalks?|sheets?|packets?)$/i;

function shoppingMeasure(text: string) {
  const match = text.match(quantity);
  if (!match || match[1].replace(/^\s*[-•*]?\s*$/, "")) return;
  const low = parseAmount(match[2]);
  const high = match[4] ? parseAmount(match[4]) : low;
  if (!Number.isFinite(high) || !(low > 0 && high >= low)) return;
  const rest = text.slice(match[0].length);
  const words = rest.trim().toLowerCase().replace(/\s+/g, " ");
  const token = words.split(" ", 1)[0].replace(/\.$/, "");
  const unit = shoppingUnits.find(([, , ...names]) => names.some(name => name === token));
  let name = unit ? words.slice(words.indexOf(" ") + 1).replace(/^of /, "") : words;
  if (unit && !words.includes(" ")) return;
  if (!unit && (!/^\s/.test(rest) || /^(?:inches?|cm|mm|in\.)\b/.test(name))) return;
  if (!/^\p{L}/u.test(name)) return;
  if (!unit) {
    name = agreeUnit(" " + name, 1).trim().replace(countedFoods, word =>
      word.replace(/oes$/, "o").replace(/s$/, ""),
    );
  }
  const [family, multiplier, label] = unit ?? ["count", 1, ""];
  return { family, multiplier, label, name, low: low * multiplier, high: high * multiplier };
}

function totalText(measure: NonNullable<ReturnType<typeof shoppingMeasure>>) {
  const { low, high, multiplier, label, name } = measure;
  const amount = formatAmount(low / multiplier) +
    (low === high ? "" : "–" + formatAmount(high / multiplier));
  if (label) return amount + agreeUnit(" " + label, high / multiplier) + " " + name;
  const counted = high > 1 && countedFoods.test(name)
    ? name.replace(countedFoods, word => word + (word.endsWith("o") ? "es" : "s"))
    : name;
  return amount + agreeUnit(" " + counted, high);
}

// Keep the source rows intact for serving changes, per-recipe removal and sync.
export function shoppingTotals<T extends { text: string; bought: boolean; recipe?: { id: string } }>(
  items: T[],
) {
  type Line = { text: string; bought: boolean; sources: T[] };
  const lines: Line[] = [];
  const totals = new Map<string, { line: Line; measure: NonNullable<ReturnType<typeof shoppingMeasure>> }>();
  for (const item of items) {
    const measure = item.recipe && shoppingMeasure(item.text);
    const key = JSON.stringify([item.bought, measure?.family, measure?.name]);
    const existing = measure && totals.get(key);
    if (existing && measure) {
      const total = existing.measure;
      total.low += measure.low;
      total.high += measure.high;
      if (measure.multiplier < total.multiplier) {
        total.multiplier = measure.multiplier;
        total.label = measure.label;
      }
      existing.line.sources.push(item);
      existing.line.text = totalText(total);
    } else {
      const line = { text: item.text, bought: item.bought, sources: [item] };
      lines.push(line);
      if (measure) totals.set(key, { line, measure });
    }
  }
  return lines;
}
