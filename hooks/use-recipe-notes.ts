"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";
import { recipeKeys } from "@/lib/recipe-keys";
import type { RecipeSummary } from "@/types/recipe";

export const noteLimit = 4000;
export type NoteRecipe = Pick<RecipeSummary, "id" | "title" | "slug" | "image">;
export type JournalEntry = {
  id: string;
  body: string;
  written: string;
  recipe: NoteRecipe;
};
type Change =
  | { kind: "add"; recipeId: string; body: string }
  | { kind: "edit"; id: string; body: string }
  | { kind: "remove"; id: string };
export const noteKey = (owner?: string) =>
  [...recipeKeys.all, "notes", owner] as const;

export function useRecipeNotes(recipeId?: string, cooking = false) {
  const { user } = useAuth();
  const owner = user?.id;
  return useQuery({
    queryKey: [...noteKey(owner), cooking, recipeId],
    enabled: !!owner,
    queryFn: async () => {
      const entries: JournalEntry[] = [];
      const date = cooking ? "cooked_on" : "created_at";
      const columns = cooking
        ? "id,body:note,written:cooked_on"
        : "id,body,written:created_at";
      for (;;) {
        const query = supabase
          .from(cooking ? "recipe_cooks" : "recipe_notes")
          .select(
            columns +
              (recipeId
                ? ",recipe:recipes!inner(id,title,slug)"
                : ",recipe:recipes!inner(id,title,slug,image)"),
            { count: "exact" },
          )
          .eq("user_id", owner!)
          .order(date, { ascending: false });
        if (recipeId) query.eq("recipe_id", recipeId);
        if (cooking)
          query.neq("note", "").order("created_at", { ascending: false });
        const { data, error, count } = await query
          .order("id", { ascending: false })
          .range(entries.length, entries.length + 99)
          .returns<JournalEntry[]>();
        if (error) throw error;
        entries.push(...data);
        if (!data.length || count === null || entries.length >= count)
          return entries;
      }
    },
  });
}

export function useChangeNote() {
  const { user } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (change: Change) => {
      if (!user) throw new Error("Sign in to save a private note.");
      const user_id = user.id;
      const table = supabase.from("recipe_notes");
      const query =
        change.kind === "add"
          ? table.insert({
              user_id,
              recipe_id: change.recipeId,
              body: change.body.trim(),
            })
          : (change.kind === "edit"
              ? table.update({ body: change.body.trim() })
              : table.delete()
            ).match({ user_id, id: change.id });
      const { error } = await query.select("id").single();
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: noteKey(user?.id) }),
  });
}
