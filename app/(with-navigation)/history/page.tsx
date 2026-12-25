"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Clock3 } from "lucide-react";
import { Chapter } from "@/components/features/cookbook/chapter";
import { CookingLog } from "@/components/features/cookbook/cooking-history";
import { RecipeShelf } from "@/components/features/cookbook/recipe-shelf";
import { Sprig } from "@/components/features/cookbook/masthead";
import organizer from "@/components/features/cookbook/organizer.module.css";
import styles from "@/components/features/cookbook/cooking-history.module.css";
import { useAuth } from "@/lib/auth-context";
import { useCookedRecipes, useRecentDishes } from "@/hooks/use-cooking-history";

export default function HistoryPage() {
  return (
    <Suspense fallback={<LoadingSpinner label="Opening your journal…" />}>
      <HistoryContent />
    </Suspense>
  );
}

function HistoryContent() {
  const recipeId = useSearchParams().get("recipe") || undefined;
  const { user, loading } = useAuth();
  const summary = useCookedRecipes();
  const recent = useRecentDishes(summary.data?.ids.slice(0, 6) ?? []);
  return (
    <div className="book-page">
      <div className="book-width">
        <Chapter variant="history" />
        <div className={"book-sheet " + organizer.page}>
          <header>
            <Clock3 aria-hidden />
            <h1>Cooking History</h1>
            <Sprig />
          </header>
          {loading ? (
            <LoadingSpinner label="Opening your cookbook…" />
          ) : !user ? (
            <Link className="book-action" href="/auth/signin">
              Sign in to view your cooking history
            </Link>
          ) : (
            <div className={styles.spread}>
              {recipeId ? null : summary.isError || recent.isError ? (
                <button
                  onClick={() =>
                    summary.isError ? summary.refetch() : recent.refetch()
                  }
                >
                  Retry loading recently cooked recipes
                </button>
              ) : (
                summary.data &&
                summary.data.total > 0 && (
                  <section className={styles.recent}>
                    <h2>Recently Cooked</h2>
                    <p>
                      {summary.data.ids.length}{" "}
                      {summary.data.ids.length === 1 ? "recipe" : "recipes"} ·{" "}
                      {summary.data.total}{" "}
                      {summary.data.total === 1
                        ? "journal entry"
                        : "journal entries"}
                    </p>
                    {recent.data ? (
                      <RecipeShelf recipes={recent.data} />
                    ) : (
                      <LoadingSkeleton variant="shelf" label="Loading recipes…" />
                    )}
                  </section>
                )
              )}
              <CookingLog recipeId={recipeId} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
