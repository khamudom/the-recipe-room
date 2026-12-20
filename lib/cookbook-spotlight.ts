import type { RecipeSummary } from "@/types/recipe";

/** Preserve the existing automatic cover rules and ignore pins for guests. */
export function resolveCookbookSpotlight({
  member, pinned, firstPage, recent, featured,
}: {
  member: boolean;
  pinned?: RecipeSummary | null;
  firstPage?: RecipeSummary[];
  recent: RecipeSummary[];
  featured: RecipeSummary[];
}): { recipe?: RecipeSummary; personal: boolean } {
  if (member && pinned) return { recipe: pinned, personal: true };
  if (member && recent.length) {
    return { recipe: firstPage?.find((item) => item.image) ?? recent[0], personal: true };
  }
  return { recipe: featured[0], personal: false };
}

export type SpotlightChange =
  | { kind: "choose"; recipeId: string }
  | { kind: "surprise"; currentId?: string }
  | { kind: "automatic" };

export type SpotlightResult =
  | { kind: "selected"; recipe: RecipeSummary }
  | { kind: "automatic" }
  | { kind: "no-alternative" };
