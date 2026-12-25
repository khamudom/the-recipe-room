"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { useState } from "react";
import Link from "next/link";
import { Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { Chapter } from "@/components/features/cookbook/chapter";
import { Sprig } from "@/components/features/cookbook/masthead";
import organizer from "@/components/features/cookbook/organizer.module.css";
import styles from "@/components/features/cookbook/shopping.module.css";
import { useAuth } from "@/lib/auth-context";
import { shoppingTotals } from "@/lib/recipe-scaling";
import { useShoppingList, type ShoppingItem } from "@/hooks/use-shopping-list";

export default function ShoppingPage() {
  const { user, loading } = useAuth();
  return (
    <div className="book-page">
      <div className="book-width">
        <Chapter variant="journal" />
        <div className={"book-sheet " + organizer.page}>
          <header>
            <ShoppingBasket aria-hidden />
            <h1>Shopping List</h1>
            <Sprig />
          </header>
          {loading ? (
            <LoadingSpinner label="Opening your list…" />
          ) : (
            <List key={user?.id ?? "guest"} owner={user?.id} />
          )}
        </div>
      </div>
    </div>
  );
}

function List({ owner }: { owner?: string }) {
  const { items, change, error, pending, importLocal } = useShoppingList(owner);
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState(false);
  if (!items)
    return error ? (
      <p role="alert">{error}</p>
    ) : (
      <LoadingSkeleton variant="rows" label="Opening your list…" />
    );
  const lines = shoppingTotals(items);
  const purchased = lines.filter((line) => line.bought);
  const groups = new Map<string, typeof lines>();
  for (const line of lines) {
    const recipe = line.sources[0].recipe;
    const shared = line.sources.some(
      (source) => source.recipe?.id !== recipe?.id
    );
    const key = shared ? "shared" : recipe?.id ?? "extras";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(line);
  }

  function remove(sources: ShoppingItem[]) {
    const ids = new Set(sources.map((source) => source.id));
    setConfirm(false);
    change((current) => current.filter((row) => !ids.has(row.id)));
  }
  return (
    <div className={styles.list}>
      <p>
        {owner
          ? "Your private shopping list"
          : "Guest list · Saved in this browser only."}
      </p>
      {importLocal && (
        <button
          type="button"
          className="book-action"
          disabled={pending}
          onClick={importLocal}
        >
          Import my previous browser list
        </button>
      )}
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const text = draft.trim();
          if (!text) return;
          const item = { id: crypto.randomUUID(), text, bought: false };
          if (await change((current) => [...current, item])) setDraft("");
        }}
      >
        <input
          disabled={pending}
          aria-label="New shopping item"
          placeholder="Add an item, e.g. 2 lemons"
          maxLength={500}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" disabled={pending || !draft.trim()}>
          <Plus size={18} aria-hidden />
          Add
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {!items.length ? (
        <div className={"book-panel " + styles.empty}>
          <ShoppingBasket size={38} aria-hidden />
          <h2>Your basket is empty</h2>
          <p>
            Choose <strong>Add to Shopping List</strong> beside a recipe’s ingredients,
            or add an item above.
          </p>
          <Link href="/search" className="book-action">
            Browse recipes
          </Link>
        </div>
      ) : (
        <>
          <div className={styles.line}>
            <span role="status">
              {lines.length - purchased.length} left · {purchased.length} bought
            </span>
            {!!purchased.length &&
              (confirm ? (
                <div>
                  <button onClick={() => setConfirm(false)}>Cancel</button>
                  <button
                    disabled={pending}
                    onClick={async () => {
                      const ids = new Set(
                        purchased.flatMap((line) =>
                          line.sources.map((source) => source.id)
                        )
                      );
                      if (
                        await change((current) =>
                          current.filter(
                            (item) => !item.bought || !ids.has(item.id)
                          )
                        )
                      )
                        setConfirm(false);
                    }}
                  >
                    Remove {purchased.length} bought
                  </button>
                </div>
              ) : (
                <button onClick={() => setConfirm(true)}>Clear bought</button>
              ))}
          </div>
          <div className={styles.groups}>
            {Array.from(groups, ([id, rows]) => {
              const recipe = rows[0].sources[0].recipe;
              return (
                <section key={id} className="book-panel">
                  <h2>
                    {id === "shared" ? (
                      "Shared ingredients"
                    ) : recipe ? (
                      <Link href={"/recipe/" + encodeURIComponent(recipe.slug)}>
                        {recipe.title}
                      </Link>
                    ) : (
                      "Extra items"
                    )}
                  </h2>
                  <ul>
                    {rows.map((item) => (
                      <li key={item.sources[0].id}>
                        <div className={styles.entry}>
                          <label>
                            <input
                              type="checkbox"
                              disabled={pending}
                              checked={item.bought}
                              onChange={(e) => {
                                const bought = e.target.checked;
                                setConfirm(false);
                                change((current) =>
                                  current.map((row) =>
                                    item.sources.some(
                                      (source) => source.id === row.id
                                    )
                                      ? { ...row, bought }
                                      : row
                                  )
                                );
                              }}
                            />
                            <span>{item.text}</span>
                          </label>
                          {item.sources.length > 1 && (
                            <details>
                              <summary>
                                See breakdown ({item.sources.length})
                              </summary>
                              {item.sources.map((source) => (
                                <div key={source.id} className={styles.source}>
                                  <span>
                                    <Link
                                      href={
                                        "/recipe/" +
                                        encodeURIComponent(source.recipe!.slug)
                                      }
                                    >
                                      {source.recipe!.title}
                                    </Link>
                                    {" · "}
                                    {source.text}
                                  </span>
                                  <button
                                    disabled={pending}
                                    aria-label={`Remove ${
                                      source.text
                                    } from the list for ${
                                      source.recipe!.title
                                    }`}
                                    onClick={() => remove([source])}
                                  >
                                    <Trash2 size={15} aria-hidden />
                                  </button>
                                </div>
                              ))}
                            </details>
                          )}
                        </div>
                        <button
                          disabled={pending}
                          aria-label={"Remove " + item.text}
                          onClick={() => remove(item.sources)}
                        >
                          <Trash2 size={18} aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          <Link className={styles.browse} href="/search">
            Browse recipes
          </Link>
        </>
      )}
    </div>
  );
}
