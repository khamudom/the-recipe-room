"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { shoppingSource } from "@/lib/recipe-scaling";
import type { Recipe } from "@/types/recipe";

export type ShoppingItem = {
  id: string;
  rowId?: string;
  position?: string;
  text: string;
  bought: boolean;
  recipe?: Pick<Recipe, "id" | "title" | "slug">;
};

function read(key: string): ShoppingItem[] {
  const items = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (
    !Array.isArray(items) ||
    !items.every(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.text === "string" &&
        typeof item.bought === "boolean" &&
        (!item.recipe ||
          (typeof item.recipe.id === "string" &&
            typeof item.recipe.slug === "string" &&
            typeof item.recipe.title === "string")),
    )
  )
    throw new Error("Invalid list");
  return items;
}

type Row = {
  id: string;
  recipe_id: string | null;
  ingredient_position: string | null;
  content: string;
  bought: boolean;
  recipe: ShoppingItem["recipe"] | null;
};

export const sourceKey = (id: string, position: string, text: string) =>
  JSON.stringify([id, position, text]);

export function listSource(item: ShoppingItem) {
  if (!item.recipe) return item.id;
  // Earlier browser lists kept the position only in the serialized key.
  const position = item.position ?? JSON.parse(item.id)[1];
  return shoppingSource(item.recipe.id, position, item.text);
}

async function loadList(owner: string, signal?: AbortSignal, recipeId?: string) {
  const items: ShoppingItem[] = [];
  const size = 500;
  for (let offset = 0; ; offset += size) {
    const request = supabase
      .from("shopping_list_items")
      .select(
        "id,recipe_id,ingredient_position,content,bought,recipe:recipes(id,title,slug)",
      )
      .eq("user_id", owner)
      .order("created_at")
      .order("id")
      .range(offset, offset + size - 1);
    if (recipeId) request.eq("recipe_id", recipeId);
    if (signal) request.abortSignal(signal);
    const { data, error } = await request.returns<Row[]>();
    if (error) throw error;
    for (const row of data) {
      items.push({
        id:
          row.recipe_id && row.ingredient_position
            ? sourceKey(row.recipe_id, row.ingredient_position, row.content)
            : row.id,
        rowId: row.id,
        text: row.content,
        bought: row.bought,
        recipe: row.recipe ?? undefined,
        position: row.ingredient_position ?? undefined,
      });
    }
    if (data.length < size) return items;
  }
}

// Write only changed rows. A stale tab must never replace another device's list.
async function save(
  owner: string,
  before: ShoppingItem[],
  after: ShoppingItem[],
) {
  const old = new Map(before.map((item) => [item.id, item]));
  const next = new Map(after.map((item) => [item.id, item]));
  const added = after.filter((item) => !old.has(item.id));
  if (added.length) {
    const { error } = await supabase.from("shopping_list_items").insert(
      added.map((item) => ({
        user_id: owner,
        recipe_id: item.recipe?.id ?? null,
        ingredient_position: item.position ?? null,
        content: item.text,
        bought: item.bought,
      })),
    );
    if (error) throw error;
  }
  for (const bought of [true, false]) {
    const changed = before.filter(
      (item) => item.bought !== bought && next.get(item.id)?.bought === bought,
    );
    if (changed.length) {
      const { data, error } = await supabase
        .from("shopping_list_items")
        .update({ bought })
        .eq("user_id", owner)
        .in(
          "id",
          changed.map((item) => item.rowId!),
        )
        .select("id");
      if (error || data.length !== changed.length)
        throw error ?? new Error("Item removed");
    }
  }
  const removed = before.filter((item) => !next.has(item.id));
  for (let i = 0; i < removed.length; i += 100) {
    let request = supabase
      .from("shopping_list_items")
      .delete()
      .eq("user_id", owner)
      .in(
        "id",
        removed.slice(i, i + 100).map((item) => item.rowId!),
      );
    if (removed.every((item) => item.bought))
      request = request.eq("bought", true);
    const { error } = await request;
    if (error) throw error;
  }
}

// Both callers are keyed by account. Guests keep an independent browser list.
export function useShoppingList(owner?: string) {
  const key = "recipe-room:shopping:v1:" + (owner ?? "guest");
  const [local, setLocal] = useState<ShoppingItem[]>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const query = useQuery({
    queryKey: ["shopping-list", owner],
    enabled: !!owner,
    queryFn: ({ signal }) => loadList(owner!, signal),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
    retry: 1,
  });
  const items = owner ? query.data : local;
  useEffect(() => {
    function refresh(event?: StorageEvent) {
      if (event?.key && event.key !== key) return;
      try {
        setLocal(read(key));
      } catch {
        setError(
          "Couldn’t read this browser’s list. Check your storage settings.",
        );
      }
    }
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [key]);

  async function change(edit: (current: ShoppingItem[]) => ShoppingItem[]) {
    if (!items || pending) return false;
    setError("");
    setPending(true);
    try {
      if (owner) {
        await save(owner, items, edit(items));
      } else {
        const next = edit(read(key));
        localStorage.setItem(key, JSON.stringify(next));
        setLocal(next);
      }
      return true;
    } catch {
      setError(
        owner
          ? "Couldn’t save all changes. Check your list and try again."
          : "Couldn’t save your changes. Check browser storage and try again.",
      );
      return false;
    } finally {
      if (owner) await query.refetch();
      setPending(false);
    }
  }

  // Offer the previous browser-only list once, without merging guest or other accounts.
  async function importLocal() {
    if (!owner || !local?.length || !items) return;
    const existing = new Set(items.map(listSource));
    const manual = items
      .filter((item) => !item.recipe)
      .map((item) => item.text);
    const incoming = local
      .filter((item) => {
        if (item.recipe) return !existing.has(listSource(item));
        const i = manual.indexOf(item.text);
        if (i < 0) return true;
        manual.splice(i, 1);
        return false;
      })
      .map((item) => ({
        ...item,
        position: item.recipe ? JSON.parse(item.id)[1] : undefined,
      }));
    if (await change((current) => [...current, ...incoming])) {
      localStorage.removeItem(key);
      setLocal([]);
    }
  }
  return {
    items,
    change,
    pending,
    error:
      error ||
      (owner && query.isError
        ? "Couldn’t refresh your shopping list. Reconnecting…"
        : ""),
    importLocal: owner && local?.length ? importLocal : undefined,
  };
}

// Only run on an explicit serving adjustment, never on opening a recipe.
export function useShoppingAmounts(owner: string | undefined, recipeId: string) {
  const client = useQueryClient();
  return useMutation({
    scope: { id: JSON.stringify(["shopping-amounts", owner, recipeId]) },
    mutationFn: async (amounts: Map<string, string>) => {
      const key = "recipe-room:shopping:v1:guest";
      const items = owner ? await loadList(owner, undefined, recipeId) : read(key);
      const changes = [];
      for (const item of items) {
        if (item.recipe?.id !== recipeId) continue;
        const amount = amounts.get(listSource(item));
        if (!amount || amount === item.text) continue;
        changes.push({ id: item.rowId, previous: item.text, amount });
        if (!owner) {
          item.position ??= JSON.parse(item.id)[1];
          item.text = amount;
          item.id = sourceKey(recipeId, item.position!, amount);
        }
      }
      if (!changes.length) return 0;
      if (!owner) {
        localStorage.setItem(key, JSON.stringify(items));
        return changes.length;
      }
      const { data, error } = await supabase.rpc("sync_shopping_amounts", {
        dish: recipeId,
        changes,
      });
      if (error) throw error;
      if (data !== changes.length) throw new Error("Shopping list changed");
      return changes.length;
    },
    onSettled: () => {
      if (owner) return client.invalidateQueries({ queryKey: ["shopping-list", owner] });
    },
  });
}
