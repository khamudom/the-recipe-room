"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RecipeForm } from "@/components/features/recipe/recipe-form/recipe-form";
import { ErrorBoundary } from "@/components/ui/error-boundary/error-boundary";
import { ProtectedRoute } from "@/components/layout/protected-route/protected-route";
import { useCreateRecipe } from "@/hooks/use-recipes-query";
import { useChangeNote, noteLimit } from "@/hooks/use-recipe-notes";
import { Chapter } from "@/components/features/cookbook/chapter";
import { useAuth } from "@/lib/auth-context";
import type { Recipe } from "@/types/recipe";
import { useTranslations } from "next-intl";

function AddRecipe() {
  const t = useTranslations("RecipePages");
  const router = useRouter();
  const create = useCreateRecipe();
  const note = useChangeNote();
  const [saved, setSaved] = useState<{ recipe: Recipe; body: string } | null>(
    null,
  );

  async function finish(recipe: Recipe, body: string) {
    if (body.trim()) {
      try {
        await note.mutateAsync({ kind: "add", recipeId: recipe.id, body });
      } catch {
        setSaved({ recipe, body });
        return;
      }
    }
    router.replace("/recipe/" + recipe.slug + (body.trim() ? "#notes" : ""));
  }

  if (saved)
    return (
      <div className="book-page">
        <div className="book-width">
          <Chapter />
          <section className="book-sheet">
            <h1>{t("savedTitle")}</h1>
            <p role="alert">
              {t("noteSaveFailed")}
            </p>
            <label>
              {t("privateNote")}
              <textarea
                rows={6}
                maxLength={noteLimit}
                value={saved.body}
                disabled={note.isPending}
                onChange={(e) => setSaved({ ...saved, body: e.target.value })}
              />
            </label>
            <button
              className="book-action"
              disabled={!saved.body.trim() || note.isPending}
              onClick={() => finish(saved.recipe, saved.body)}
            >
              {t("retryNote")}
            </button>
            <button
              className="book-action"
              disabled={note.isPending}
              onClick={() => finish(saved.recipe, "")}
            >
              {t("continueWithoutNote")}
            </button>
          </section>
        </div>
      </div>
    );
  return (
    <RecipeForm
      recipe={null}
      onSubmit={(recipe, body = "") =>
        create.mutate(recipe, { onSuccess: (created) => finish(created, body) })
      }
      onCancel={() => router.push("/")}
      saveFailed={create.isError}
      isSubmitting={create.isPending || create.isSuccess || note.isPending}
    />
  );
}

export default function AddRecipePage() {
  const { user } = useAuth();
  return (
    <ProtectedRoute>
      <ErrorBoundary>
        <AddRecipe key={user?.id} />
      </ErrorBoundary>
    </ProtectedRoute>
  );
}
