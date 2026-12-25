"use client";

import { useCallback, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { Notice } from "@/components/features/cookbook/notice";
import { AlertDialog } from "@khamudom/lumen-ui-react";
import { RecipeDetail } from "@/components/features/recipe/recipe-detail/recipe-detail";
import { ErrorBoundary } from "@/components/ui/error-boundary/error-boundary";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { Chapter } from "@/components/features/cookbook/chapter";
import { useRecipeBySlug, useDeleteRecipe } from "@/hooks/use-recipes-query";

function RecipeDetailContent() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const recipeSlug = params.slug as string;
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const { data: recipe, isPending, error } = useRecipeBySlug(recipeSlug);

  const deleteRecipeMutation = useDeleteRecipe();

  const handleEdit = useCallback(() => {
    if (recipe) {
      router.push(`/recipe/${recipe.slug}/edit`);
    }
  }, [recipe, router]);

  const handleDeleteRequest = useCallback(() => {
    deleteRecipeMutation.reset();
    setIsDeleteOpen(true);
  }, [deleteRecipeMutation]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!recipe || deleteRecipeMutation.isPending) return;
    try {
      await deleteRecipeMutation.mutateAsync(recipe.id);
      setIsDeleteOpen(false);
      router.replace("/");
    } catch (err) {
      console.error("Error deleting recipe:", err);
    }
  }, [recipe, deleteRecipeMutation, router]);

  const handleBack = useCallback(() => {
    const fromEdit = searchParams.get("from") === "edit";

    if (fromEdit) {
      router.push("/");
    } else if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }, [router, searchParams]);

  if (isPending)
    return (
      <div className="book-page">
        <article className="book-width">
          <Chapter onBack={handleBack} />
          <LoadingSkeleton variant="detail" label="Loading recipe…" />
        </article>
      </div>
    );
  if (error || !recipe)
    return (
      <Notice title="Recipe unavailable">
        This recipe couldn’t be found or is no longer available.
      </Notice>
    );

  return (
    recipe && (
      <>
        <RecipeDetail
          recipe={recipe}
          onBack={handleBack}
          onEdit={handleEdit}
          onDelete={handleDeleteRequest}
          removalError={deleteRecipeMutation.isError}
        />
        <AlertDialog
          open={isDeleteOpen}
          onOpenChange={setIsDeleteOpen}
          title={recipe.isPublic ? "Remove from My Recipes?" : "Delete recipe?"}
          description={recipe.isPublic
            ? "This recipe will be hidden from your account. Guests and other members can still see it. You can restore it from My Recipes."
            : "This will permanently delete your private recipe. This action cannot be undone."}
          destructive={!recipe.isPublic}
          actionLabel={deleteRecipeMutation.isPending ? "Saving…" : recipe.isPublic ? "Remove" : "Delete"}
          cancelLabel="Cancel"
          onAction={handleDeleteConfirm}
        />
      </>
    )
  );
}

export default function RecipeDetailPage() {
  return (
    <ErrorBoundary>
      <RecipeDetailContent />
    </ErrorBoundary>
  );
}
