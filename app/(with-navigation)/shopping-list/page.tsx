"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { useState } from "react";
import { useTranslations } from "next-intl";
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
  const t = useTranslations("ShoppingList");
  const { user, loading } = useAuth();
  return (
    <div className="book-page">
      <div className="book-width">
        <Chapter variant="journal" />
        <div className={"book-sheet " + organizer.page}>
          <header>
            <ShoppingBasket aria-hidden />
            <h1>{t("title")}</h1>
            <Sprig />
          </header>
          {loading ? (
            <LoadingSpinner label={t("openingList")} />
          ) : (
            <List key={user?.id ?? "guest"} owner={user?.id} />
          )}
        </div>
      </div>
    </div>
  );
}

function List({ owner }: { owner?: string }) {
  const t = useTranslations("ShoppingList");
  const { items, change, error, pending, importLocal } = useShoppingList(owner);
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState(false);
  if (!items)
    return error ? (
      <p role="alert">{t("listError")}</p>
    ) : (
      <LoadingSkeleton variant="rows" label={t("openingList")} />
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
          ? t("privateList")
          : t("guestList")}
      </p>
      {importLocal && (
        <button
          type="button"
          className="book-action"
          disabled={pending}
          onClick={importLocal}
        >
          {t("importList")}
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
          aria-label={t("newItem")}
          placeholder={t("itemPlaceholder")}
          maxLength={500}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" disabled={pending || !draft.trim()}>
          <Plus size={18} aria-hidden />
          {t("add")}
        </button>
      </form>
      {error && <p role="alert">{t("listError")}</p>}
      {!items.length ? (
        <div className={"book-panel " + styles.empty}>
          <ShoppingBasket size={38} aria-hidden />
          <h2>{t("emptyTitle")}</h2>
          <p>
            {t.rich("emptyDescription", {
              strong: (chunks) => <strong>{chunks}</strong>,
            })}
          </p>
          <Link href="/search" className="book-action">
            {t("browseRecipes")}
          </Link>
        </div>
      ) : (
        <>
          <div className={styles.line}>
            <span role="status">
              {t("listStatus", {
                left: lines.length - purchased.length,
                bought: purchased.length,
              })}
            </span>
            {!!purchased.length &&
              (confirm ? (
                <div>
                  <button onClick={() => setConfirm(false)}>{t("cancel")}</button>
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
                    {t("removeBought", { count: purchased.length })}
                  </button>
                </div>
              ) : (
                <button onClick={() => setConfirm(true)}>{t("clearBought")}</button>
              ))}
          </div>
          <div className={styles.groups}>
            {Array.from(groups, ([id, rows]) => {
              const recipe = rows[0].sources[0].recipe;
              return (
                <section key={id} className="book-panel">
                  <h2>
                    {id === "shared" ? (
                      t("sharedIngredients")
                    ) : recipe ? (
                      <Link href={"/recipe/" + encodeURIComponent(recipe.slug)}>
                        {recipe.title}
                      </Link>
                    ) : (
                      t("extraItems")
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
                                {t("seeBreakdown", {
                                  count: item.sources.length,
                                })}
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
                                    aria-label={t("removeRecipeItem", {
                                      item: source.text,
                                      title: source.recipe!.title,
                                    })}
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
                          aria-label={t("removeItem", { item: item.text })}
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
            {t("browseRecipes")}
          </Link>
        </>
      )}
    </div>
  );
}
