"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { isRecipeAdministrator } from "@/lib/admin-access";
import { supabase } from "@/lib/supabase";
import { recipeKeys } from "@/lib/recipe-keys";
import { refreshRecipeVisibility } from "./use-recipes-query";
import {
  deleteAdminRecipe,
  listAdminRecipes,
  readAdminRecipe,
  saveAdminRecipe,
  type AdminRecipeFields,
  type AdminRecipeFilter,
} from "@/lib/admin-recipes";

export function useAdminRecipes(filter: AdminRecipeFilter) {
  const { user, loading } = useAuth();
  return useQuery({
    queryKey: [...recipeKeys.all, "admin", user?.id, "list", filter],
    enabled: !loading && isRecipeAdministrator(user),
    queryFn: ({ signal }) => listAdminRecipes(supabase, filter, signal),
    staleTime: 0,
    refetchOnMount: "always",
    retry: false,
  });
}

export function useAdminRecipe(id: string) {
  const { user, loading } = useAuth();
  return useQuery({
    queryKey: [...recipeKeys.all, "admin", user?.id, "detail", id],
    enabled: !loading && isRecipeAdministrator(user) && !!id,
    queryFn: ({ signal }) => readAdminRecipe(supabase, id, signal),
    staleTime: 0,
    refetchOnMount: "always",
    retry: false,
  });
}

export function useSaveAdminRecipe() {
  const { user } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { recipe: AdminRecipeFields; id?: string }) => {
      if (!isRecipeAdministrator(user)) throw new Error("Administrator access required");
      return saveAdminRecipe(supabase, input.recipe, input.id);
    },
    onSuccess: () => refreshRecipeVisibility(client),
  });
}

export function useDeleteAdminRecipe() {
  const { user } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => {
      if (!isRecipeAdministrator(user)) throw new Error("Administrator access required");
      return deleteAdminRecipe(supabase, id);
    },
    onSuccess: () => refreshRecipeVisibility(client),
  });
}
