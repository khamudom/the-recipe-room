import { supabase } from "@/lib/supabase";
import type { RecipeSummary } from "@/types/recipe";

export const pageSize = 24;
export const sortOptions = [
  { value: "newest", labelKey: "sortRecentlyAdded" },
  { value: "title", labelKey: "sortAlphabetical" },
  { value: "cooked", labelKey: "sortRecentlyCooked" },
  { value: "rating", labelKey: "sortHighestRated" },
] as const;
export type LibraryPage = { count: number; items: RecipeSummary[] };
export type LibraryFilter = {
  term: string;
  category: string;
  sort: (typeof sortOptions)[number]["value"];
  page: number;
  visibility?: "all" | "mine" | "public" | "owned";
};

export async function getLibraryPage(
  filter: LibraryFilter,
  signal: AbortSignal,
): Promise<LibraryPage> {
  const { data, error } = await supabase
    .rpc("visible_recipe_page", {
      search_term: filter.term,
      category_filter: filter.category,
      sort_by: filter.sort,
      page_number: filter.page,
      visibility_filter: filter.visibility ?? "all",
    })
    .abortSignal(signal);
  if (error) throw error;
  return data;
}
