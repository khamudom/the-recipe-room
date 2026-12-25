"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { Suspense, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useHiddenRecipes } from "@/hooks/use-recipes-query";
import { AlertDialog } from "@khamudom/lumen-ui-react";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Search,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { CATEGORIES } from "@/lib/constants";
import { recipeKeys } from "@/lib/recipe-keys";
import { Chapter } from "@/components/features/cookbook/chapter";
import { Sprig } from "@/components/features/cookbook/masthead";
import { RecipeShelf } from "@/components/features/cookbook/recipe-shelf";
import { getLibraryPage, pageSize, sortOptions } from "@/lib/recipe-library";
import styles from "./library.module.css";

export default function MyRecipesPage() {
  const { user, loading } = useAuth();
  return (
    <div className="book-page">
      <div className="book-width">
        <Chapter />
        <section className={styles.library}>
          <header>
            <Sprig />
            <h1>My Recipes</h1>
            <Sprig />
          </header>
          {loading ? (
            <LoadingSpinner label="Opening your cookbook…" />
          ) : !user || user.is_anonymous ? (
            <Link href="/auth/signin" className="book-action">
              Sign in to view your recipes
            </Link>
          ) : (
            <Suspense
              fallback={
                <LoadingSkeleton
                  variant="library"
                  label="Opening your cookbook…"
                />
              }
            >
              <Library key={user.id} owner={user.id} />
            </Suspense>
          )}
        </section>
      </div>
    </div>
  );
}

function Library({ owner }: { owner: string }) {
  const params = useSearchParams();
  const term = (params.get("q") ?? "").trim().slice(0, 120);
  const category = CATEGORIES.find((c) => c === params.get("category")) ?? "";
  const sort =
    sortOptions.find((s) => s.value === params.get("sort"))?.value ?? "newest";
  const visibility = params.get("visibility") === "mine" ? "mine" : params.get("visibility") === "public" ? "public" : "all";
  const [restoreOpen, setRestoreOpen] = useState(false);
  const { query: hidden, restore } = useHiddenRecipes(owner);
  const view = params.get("view") === "list" ? "list" : "grid";
  const page = Math.min(
    1000000,
    Math.max(1, Math.floor(Number(params.get("page"))) || 1),
  );
  const results = useRef<HTMLDivElement>(null);
  const filter = { term, category, sort, page, visibility } as const;
  const query = useQuery({
    queryKey: [...recipeKeys.lists(), "library", owner, filter],
    queryFn: ({ signal }) => getLibraryPage(filter, signal),
    staleTime: 0,
    refetchOnMount: true,
    retry: 1,
  });
  const count = query.data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const filtered = !!(term || category || visibility !== "all");
  const scrollKey = JSON.stringify(["library", owner, params.toString()]);
  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    if (!("view" in changes)) next.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    window.history.replaceState(
      null,
      "",
      "/my-recipes" + (next.size ? "?" + next : ""),
    );
  }
  function goTo(n: number) {
    update({ page: n === 1 ? "" : String(n) });
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: "start" });
  }
  useEffect(() => {
    if (!query.data) return;
    if (page > pages) {
      const next = new URLSearchParams(location.search);
      next.set("page", String(pages));
      window.history.replaceState(null, "", "/my-recipes?" + next);
      return;
    }
    try {
      const scroll = sessionStorage.getItem(scrollKey);
      if (scroll === null) return;
      const frame = requestAnimationFrame(() => {
        window.scrollTo(0, Number(scroll));
        sessionStorage.removeItem(scrollKey);
      });
      return () => cancelAnimationFrame(frame);
    } catch {
      /* Browser storage may be disabled. */
    }
  }, [query.data, page, pages, scrollKey]);

  const pagination = pages > 1 && (
    <nav className={styles.pagination} aria-label="Recipe pages">
      <button
        disabled={page <= 1}
        onClick={() => goTo(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft />
      </button>
      <label>
        Page{" "}
        <select
          aria-label="Page number"
          value={page}
          onChange={(e) => goTo(Number(e.target.value))}
        >
          {Array.from({ length: pages }, (_, i) => (
            <option key={i + 1}>{i + 1}</option>
          ))}
        </select>{" "}
        of {pages}
      </label>
      <button
        disabled={page >= pages}
        onClick={() => goTo(page + 1)}
        aria-label="Next page"
      >
        <ChevronRight />
      </button>
    </nav>
  );
  return (
    <>
      <div className={styles.controls}>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            update({
              q: String(new FormData(e.currentTarget).get("q") ?? "").trim(),
            });
          }}
        >
          <input
            key={term}
            type="search"
            name="q"
            defaultValue={term}
            maxLength={120}
            placeholder="Recipe or ingredient…"
            aria-label="Search my recipes by title or ingredient"
            onChange={(e) => {
              if (!e.target.value && term) update({ q: "" });
            }}
          />
          <button aria-label="Search my recipes">
            <Search size={21} aria-hidden />
          </button>
        </form>
        <select
          aria-label="Recipe visibility"
          value={visibility}
          onChange={(e) => update({ visibility: e.target.value === "all" ? "" : e.target.value })}
        >
          <option value="all">All recipes</option>
          <option value="mine">My own recipes</option>
          <option value="public">Public recipes</option>
        </select>
        <select
          aria-label="Category"
          value={category}
          onChange={(e) => update({ category: e.target.value })}
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Sort recipes"
          value={sort}
          onChange={(e) => update({ sort: e.target.value })}
        >
          {sortOptions.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <div ref={results} tabIndex={-1} className={styles.summary}>
        <div role="status">
          {query.isPending ? (
            "Finding recipes…"
          ) : query.isError ? (
            "Couldn’t load recipes."
          ) : (
            <>
              {count > pageSize && (
                <>
                  {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, count)}{" "}
                  of{" "}
                </>
              )}
              {count} {count === 1 ? "recipe" : "recipes"}
            </>
          )}
        </div>
        {filtered && (
          <button
            className={styles.clear}
            onClick={() => update({ q: "", category: "", visibility: "" })}
          >
            Clear filters
          </button>
        )}
        <div role="group" aria-label="Recipe layout" className={styles.views}>
          <button
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            onClick={() => update({ view: "" })}
          >
            <LayoutGrid size={20} />
          </button>
          <button
            aria-label="List view"
            aria-pressed={view === "list"}
            onClick={() => update({ view: "list" })}
          >
            <List size={21} />
          </button>
        </div>
      </div>
      {pagination}
      {query.isPending ? (
        <LoadingSkeleton
          variant="library"
          view={view}
          label="Finding recipes…"
        />
      ) : query.isError ? (
        <button className="book-action" onClick={() => query.refetch()}>
          Try again
        </button>
      ) : (
        query.data &&
        (count ? (
          <div
            onClickCapture={(event) => {
              if (
                event.target instanceof Element &&
                event.target.closest("a") &&
                !event.metaKey &&
                !event.ctrlKey
              ) {
                try {
                  sessionStorage.setItem(scrollKey, String(window.scrollY));
                } catch {
                  /* Optional scroll restoration. */
                }
              }
            }}
          >
            <RecipeShelf view={view} recipes={query.data.items} />
          </div>
        ) : (
          <div className="book-panel">
            {filtered ? (
              <p>No matches. Try another ingredient or category.</p>
            ) : (
              <Link href="/add" className="book-action">
                Add your first recipe
              </Link>
            )}
          </div>
        ))
      )}
      {pagination}
      <AlertDialog
        open={restoreOpen}
        onOpenChange={setRestoreOpen}
        title="Restore hidden recipes?"
        description="All public recipes you’ve removed will appear in your cookbook again."
        actionLabel={restore.isPending ? "Restoring…" : "Restore"}
        cancelLabel="Cancel"
        onAction={() => {
          if (!restore.isPending) restore.mutate(undefined, { onSuccess: () => setRestoreOpen(false) });
        }}
      />
      <div className={styles.footer}>
        {hidden.isError && (
          <button className={styles.searchAll} onClick={() => hidden.refetch()}>
            Couldn’t load hidden recipes. Try again.
          </button>
        )}
        {!!hidden.data && (
          <button
            className={styles.searchAll}
            onClick={() => {
              restore.reset();
              setRestoreOpen(true);
            }}
          >
            Restore hidden {hidden.data === 1 ? "recipe" : "recipes"}
          </button>
        )}
        {restore.isError && (
          <p role="alert">Couldn’t restore recipes. Try again.</p>
        )}
        <Link className={styles.searchAll} href="/search">
          Search all recipes
        </Link>
      </div>
    </>
  );
}
