"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSearchRecipes } from "@/hooks/use-recipes-query";
import { SearchControls } from "@/components/features/search/search-controls/search-controls";
import { ErrorBoundary } from "@/components/ui/error-boundary/error-boundary";
import { RecipeCard } from "@/components/features/recipe/recipe-card/recipe-card";
import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import type { Recipe } from "@/types/recipe";
import styles from "@/components/features/cookbook/index-page.module.css";

export function SearchResultsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawQuery = searchParams.get("q") || "";
  const query =
    rawQuery.length > 0
      ? rawQuery.charAt(0).toUpperCase() + rawQuery.slice(1)
      : "";

  const { data: recipes = [], isLoading, error } = useSearchRecipes(query);

  const handleRecipeClick = useCallback(
    (recipe: Recipe) => {
      router.push(`/recipe/${recipe.slug}`);
    },
    [router],
  );

  const renderContent = () => {
    if (recipes.length > 0) {
      return (
        <div className={styles.grid}>
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              onClick={() => handleRecipeClick(recipe)}
            />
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
    if (isLoading) {
      return (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
            marginTop: "30%",
          }}
        >
          <LoadingSpinner />
        </div>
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
