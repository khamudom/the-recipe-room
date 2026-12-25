"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { CATEGORIES, CATEGORY_ICONS, CATEGORY_SLUGS } from "@/lib/constants";
import {
  HandPlatter,
  Sun,
  Sandwich,
  CookingPot,
  Salad,
  CakeSlice,
  Cookie,
  Wine,
} from "lucide-react";
import styles from "./categories-section.module.css";
import { useCategoryCounts, recipeKeys, useRecipeScope } from "@/hooks/use-recipes-query";
import { useQueryClient } from "@tanstack/react-query";

// Icon mapping object
const iconComponents = {
  HandPlatter,
  Sun,
  Sandwich,
  CookingPot,
  Salad,
  CakeSlice,
  Cookie,
  Wine,
};

interface CategoriesSectionProps {
  title?: string;
}

export function CategoriesSection({
  title,
}: CategoriesSectionProps) {
  const t = useTranslations("Categories");
  const queryClient = useQueryClient();
  const { owner, ready } = useRecipeScope();
  const { data: categoryCounts = {}, isLoading, isError } = useCategoryCounts();
  const handleCategoryHover = useCallback(
    (category: string) => {
      if (!ready) return;
      // Preload the category data on hover
      queryClient.prefetchQuery({
        queryKey: [...recipeKeys.category(category), owner],
        queryFn: async () => {
          const { database } = await import("@/lib/database");
          const { supabase } = await import("@/lib/supabase");
          return database.getRecipesByCategory(supabase, category);
        },
        staleTime: 5 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
      });
    },
    [queryClient, owner, ready],
  );

  return (
    <section id="categories" className={styles.categoriesSection}>
      <h2 className={`${styles.sectionTitle} section-header`}>
        {title ?? t("title")}
      </h2>

      <div className={styles.categoriesGrid}>
        {CATEGORIES.map((category) => {
          const IconComponent =
            iconComponents[
              CATEGORY_ICONS[category] as keyof typeof iconComponents
            ];
          const count = categoryCounts[category] || 0;
          const slug = CATEGORY_SLUGS[category as keyof typeof CATEGORY_SLUGS];
          const translatedCategory = t(`names.${category}`);

          return (
            <Link
              key={category}
              href={`/category/${slug}`}
              onMouseEnter={() => handleCategoryHover(category)}
              onFocus={() => handleCategoryHover(category)}
              className={`${styles.categoryCard} category-card`}
              aria-label={t("viewRecipes", { category: translatedCategory })}
            >
              <IconComponent
                aria-hidden="true"
                className={styles.categoryIcon}
              />
              <span className={styles.categoryTitle}>{translatedCategory}</span>
              <span className={`${styles.categoryCount} card-meta`}>
                {isError
                  ? ""
                  : isLoading
                    ? "..."
                    : t("recipeCount", { count })}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
