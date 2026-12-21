"use client";

import { useRouter } from "next/navigation";
import { RecipeForm } from "@/components/features/recipe/recipe-form/recipe-form";
import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { Notice } from "@/components/features/cookbook/notice";
import type { Recipe } from "@/types/recipe";
import { useAdminRecipe, useSaveAdminRecipe } from "@/hooks/use-admin-recipes";

export function AdminRecipeEditor({ recipe }: { recipe?: Recipe | null }) {
  const router = useRouter();
  const save = useSaveAdminRecipe();
  return (
    <RecipeForm
      key={recipe?.id ?? "new"}
      recipe={recipe ?? null}
      catalogMode
      onCancel={() => router.push("/admin")}
      onSubmit={(fields) => {
        if (save.isPending) return;
        save.mutate({ recipe: fields, id: recipe?.id }, {
          onSuccess: () => router.replace("/admin"),
        });
      }}
      saveFailed={save.isError}
      isSubmitting={save.isPending || save.isSuccess}
    />
  );
}

export function AdminRecipeEdit({ id }: { id: string }) {
  const query = useAdminRecipe(id);
  if (query.isPending || query.isFetching && !query.data) {
    return <div className="book-page"><LoadingSpinner label="Loading public recipe…" /></div>;
  }
  if (query.isError) return <Notice title="Couldn’t load recipe" retry={() => void query.refetch()}>Try again or return to Admin.</Notice>;
  if (!query.data) return <Notice title="Public recipe unavailable">This recipe no longer exists in the public catalog.</Notice>;
  return <AdminRecipeEditor recipe={query.data} />;
}
