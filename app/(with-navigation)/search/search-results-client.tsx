"use client";

import { useSearchParams } from "next/navigation";
import { useSearchRecipes } from "@/hooks/use-recipes-query";
import { SearchControls } from "@/components/features/search/search-controls/search-controls";
import { ErrorBoundary } from "@/components/ui/error-boundary/error-boundary";
import { RecipeCard } from "@/components/features/recipe/recipe-card/recipe-card";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import styles from "@/components/features/cookbook/index-page.module.css";
import { useTranslations } from "next-intl";

export function SearchResultsClient() {
  const t = useTranslations("Search");
  const searchParams = useSearchParams();
  const rawQuery = searchParams.get("q") || "";
  const query =
    rawQuery.length > 0
      ? rawQuery.charAt(0).toUpperCase() + rawQuery.slice(1)
      : "";

  const { data: recipes = [], isPending, error } = useSearchRecipes(query);

  const renderContent = () => {
    if (recipes.length > 0) {
      return (
        <div className={styles.grid}>
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      );
    }

    return (
      <div className={styles.empty}>
        <h2>{query ? t("noRecipesFound") : t("findRecipe")}</h2>
        <p>
          {query
            ? t("noResultsFor", { query })
            : t("searchPrompt")}
        </p>
      </div>
    );
  };

  const renderResults = () => {
    if (query && isPending) {
      return (
        <LoadingSkeleton
          variant="cards"
          count={6}
          label={t("loadingResults")}
        />
      );
    }

    if (error) {
      return (
        <div className={styles.empty}>
          <h2>{t("errorTitle")}</h2>
          <p>{t("errorMessage")}</p>
        </div>
      );
    }

    return renderContent();
  };

  return (
    <ErrorBoundary>
      <div className="book-page">
        <div className={styles.content}>
          <h1>{query ? t("resultsFor", { query }) : t("title")}</h1>

          <SearchControls initialQuery={query} />

          {renderResults()}
        </div>
      </div>
    </ErrorBoundary>
  );
}
