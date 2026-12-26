"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { RecipeForm } from "@/components/features/recipe/recipe-form/recipe-form";
import { ErrorBoundary } from "@/components/ui/error-boundary/error-boundary";
import { ProtectedRoute } from "@/components/layout/protected-route/protected-route";
import { useRecipeBySlug, useUpdateRecipe } from "@/hooks/use-recipes-query";
import type { Recipe } from "@/types/recipe";
import { useAuth } from "@/lib/auth-context";
import { Notice } from "@/components/features/cookbook/notice";
import { deleteImageFromSupabase } from "@/lib/image-upload";
import { useTranslations } from "next-intl";

export default function EditRecipePage() {
  const t = useTranslations("RecipePages");
  const router = useRouter();
  const { user, loading } = useAuth();
  const params = useParams();
  const recipeSlug = params.slug as string;

  const { data: recipe, isPending, error } = useRecipeBySlug(recipeSlug);

  const updateRecipeMutation = useUpdateRecipe();

  const handleUpdateRecipe = useCallback(
    async (
      updatedRecipe: Omit<Recipe, "id" | "createdAt" | "userId" | "slug">,
    ) => {
      try {
        if (!recipe) return;
        await updateRecipeMutation.mutateAsync({
          id: recipe.id,
          recipe: updatedRecipe,
        });
        if (
          recipe.imagePath &&
          updatedRecipe.imagePath !== undefined &&
          updatedRecipe.imagePath !== recipe.imagePath
        ) {
          await deleteImageFromSupabase(recipe.imagePath);
        }
        router.replace(`/recipe/${recipe.slug}?from=edit`);
      } catch (error) {
        console.error("Error updating recipe:", error);
        // Error is handled by the mutation hook
      }
    },
    [recipe, updateRecipeMutation, router],
  );

  const handleCancel = useCallback(() => {
    if (recipe) {
      // Use replace to avoid adding to history stack
      router.replace(`/recipe/${recipe.slug}?from=edit`);
    } else {
      router.push("/");
    }
  }, [recipe, router]);

  if (loading || isPending)
    return (
      <div className="book-page">
        <LoadingSpinner label={t("loading")} />
      </div>
    );
  if (error || !recipe || !user || user.is_anonymous || recipe.userId !== user.id)
    return (
      <Notice title={t("unavailableTitle")}>
        {t("editUnavailable")}
      </Notice>
    );

  return (
    <ProtectedRoute>
      <ErrorBoundary>
        <RecipeForm
          recipe={recipe}
          onSubmit={handleUpdateRecipe}
          onCancel={handleCancel}
          saveFailed={updateRecipeMutation.isError}
          isSubmitting={updateRecipeMutation.isPending}
        />
      </ErrorBoundary>
    </ProtectedRoute>
  );
}
