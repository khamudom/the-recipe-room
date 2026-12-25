"use client";

import { useSearchParams } from "next/navigation";
import { useSearchRecipes } from "@/hooks/use-recipes-query";
import { SearchControls } from "@/components/features/search/search-controls/search-controls";
import { ErrorBoundary } from "@/components/ui/error-boundary/error-boundary";
import { RecipeCard } from "@/components/features/recipe/recipe-card/recipe-card";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import styles from "@/components/features/cookbook/index-page.module.css";

export function SearchResultsClient() {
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
        <h2>{query ? "No recipes found" : "Find a recipe"}</h2>
        <p>
          {query
            ? `No recipes found for "${query}". Try searching for different keywords.`
            : "Search by title, ingredient or category."}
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
          label="Loading search results…"
        />
      );
    }

    if (error) {
      return (
        <div className={styles.empty}>
          <h2>Search Error</h2>
          <p>{error.message || "Something went wrong with your search"}</p>
        </div>
      );
    }

    return renderContent();
  };

  return (
    <ErrorBoundary>
      <div className="book-page">
        <div className={styles.content}>
          <h1>{query ? `Results for “${query}”` : "Search Recipes"}</h1>

          <SearchControls initialQuery={query} />

          {renderResults()}
        </div>
      </div>
    </ErrorBoundary>
  );
}
