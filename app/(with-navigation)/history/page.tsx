"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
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
  const t = useTranslations("CookingHistory");
  return (
    <Suspense fallback={<LoadingSpinner label={t("openingJournal")} />}>
      <HistoryContent />
    </Suspense>
  );
}

function HistoryContent() {
  const t = useTranslations("CookingHistory");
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
            <h1>{t("title")}</h1>
            <Sprig />
          </header>
          {loading ? (
            <LoadingSpinner label={t("openingCookbook")} />
          ) : !user ? (
            <Link className="book-action" href="/auth/signin">
              {t("signIn")}
            </Link>
          ) : (
            <div className={styles.spread}>
              {recipeId ? null : summary.isError || recent.isError ? (
                <button
                  onClick={() =>
                    summary.isError ? summary.refetch() : recent.refetch()
                  }
                >
                  {t("retryRecentlyCooked")}
                </button>
              ) : (
                summary.data &&
                summary.data.total > 0 && (
                  <section className={styles.recent}>
                    <h2>{t("recentlyCooked")}</h2>
                    <p>
                      {t("summary", {
                        recipes: summary.data.ids.length,
                        entries: summary.data.total,
                      })}
                    </p>
                    {recent.data ? (
                      <RecipeShelf recipes={recent.data} />
                    ) : (
                      <LoadingSkeleton variant="shelf" label={t("loadingRecipes")} />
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
