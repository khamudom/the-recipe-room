// Left-to-right order in the cookbook navigation, including guest alternatives.
const navigationOrder = new Map([
  ["/", 0],
  ["/my-recipes", 1],
  ["/search", 1],
  ["/add", 2],
  ["/collections", 3],
  ["/profile", 4],
  ["/auth/signin", 4],
]);

export function isRecipeDetailPath(path: string) {
  return /^\/recipe\/[^/]+\/?$/.test(path);
}

function isCategoryPath(path: string) {
  return /^\/category\/[^/]+\/?$/.test(path);
}

export function entersFromLeft(from: string, to: string, lastPath: string | null) {
  // Opening (or reopening) a recipe is forward navigation, regardless of the
  // depth of the originating list. Returning from its editor is backward.
  if (isRecipeDetailPath(to)) {
    return from.replace(/\/$/, "") === `${to.replace(/\/$/, "")}/edit`;
  }

  // The home category links always open forward, even if the visitor just
  // returned from that category. Returning from a recipe remains backward.
  if (isCategoryPath(to)) {
    return isRecipeDetailPath(from) || (from !== "/" && to === lastPath);
  }

  const previous = navigationOrder.get(from);
  const next = navigationOrder.get(to);
  if (previous !== undefined && next !== undefined) return next < previous;

  const depth = (path: string) => path.split("/").filter(Boolean).length;
  return to === lastPath || depth(to) < depth(from);
}
