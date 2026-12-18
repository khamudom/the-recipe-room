/**
 * Category Page Component
 *
 * This page displays all recipes belonging to a specific category.
 * It's a dynamic route that accepts a category parameter from the URL.
 *
 * Usage:
 * - Accessed via: /category/[category-name]
 * - Examples: /category/breakfast, /category/dinner, /category/dessert
 *
 * Features:
 * - Fetches recipes filtered by the specified category from the database
 * - Displays recipes in a grid layout using RecipeCard components
 * - Shows loading state while fetching data
 * - Handles empty states when no recipes are found in the category
 * - Uses the same styling as the main page for consistency
 *
 * This page is part of the recipe browsing experience, allowing users
 * to explore recipes by category after selecting a category from the
 * categories section on the main page.
 */

"use client";

import { useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ErrorBoundary } from "@/components/ui/error-boundary/error-boundary";
import { RecipeCard } from "@/components/features/recipe/recipe-card/recipe-card";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { Chapter } from "@/components/features/cookbook/chapter";
import { useRecipesByCategoryWithUser } from "@/hooks/use-recipes-query";
import { Button } from "@khamudom/lumen-ui-react";
import { useAuth } from "@/lib/auth-context";
import Image from "next/image";
import type { Recipe } from "@/types/recipe";
import { CATEGORY_FROM_SLUG } from "@/lib/constants";
import styles from "@/components/features/cookbook/index-page.module.css";

export default function CategoryPage() {
  const params = useParams();
  const router = useRouter();
  const categorySlug = params.category as string;
  const category = CATEGORY_FROM_SLUG[categorySlug];
  const { user } = useAuth();

  const {
    data: recipes = [],
    isLoading,
    error,
    isSuccess,
  } = useRecipesByCategoryWithUser(category || "");

  const handleRecipeClick = useCallback(
    (recipe: Recipe) => {
      router.push(`/recipe/${recipe.slug}`);
    },
    [router],
  );

  const handleBack = useCallback(() => {
    router.push("/#categories");
  }, [router]);

  const onAddRecipe = useCallback(() => {
    router.push("/add");
  }, [router]);

  const renderContent = () => {
    if (isSuccess && recipes.length > 0) {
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

    // Show empty state if no recipes are found
    if (isSuccess && recipes.length === 0) {
      return (
        <div className={styles.empty}>
          <Image
            src="/assets/cookbook/pen.webp"
            alt=""
            width={400}
            height={200}
            sizes="(max-width: 768px) 300px, 400px"
            quality={85}
            loading="lazy"
          />
          <p style={{ textAlign: "center" }}>
            Looks like this category is waiting for its first delicious
            creation!
          </p>
          {user ? (
            <Button
              onClick={onAddRecipe}
              className="book-action"
              aria-label="Add new recipe"
            >
              Add Recipe
            </Button>
          ) : (
            <Button
              onClick={() => router.push("/auth/signin")}
              className="book-action"
              aria-label="Sign in to add recipe"
            >
              Sign In to Add Recipe
            </Button>
          )}
        </div>
      );
    }

    return null;
  };

  const renderResults = () => {
    // Show loading state
    if (isLoading) {
      return <LoadingSkeleton count={1} type="recipe" />;
    }

    // Show error state
    if (error) {
      return (
        <div className={styles.empty}>
          <h3>Error Loading Recipes</h3>
          <p>{error?.message || "Something went wrong"}</p>
        </div>
      );
    }

    // Show content
    return renderContent();
  };

  return (
    <ErrorBoundary>
      <div className="book-page">
        <Chapter onBack={handleBack} />
        <div className={styles.content}>
          <h1>{category ? `${category} Recipes` : "Category Not Found"}</h1>
          {category ? (
            renderResults()
          ) : (
            <div className={styles.empty}>
              <p>The category “{categorySlug}” was not found.</p>
              <Button onClick={() => router.push("/")} className="book-action">
                Back to Home
              </Button>
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}
