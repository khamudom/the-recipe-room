"use client";

import React from "react";
import { CookingPot, Users, Tag, User, ChefHat } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@khamudom/lumen-ui-react";
import { FavoriteButton } from "../../cookbook/organizer-controls";
import { Sprig } from "../../cookbook/masthead";
import type { Recipe } from "@/types/recipe";
import { isPersonalRecipe } from "@/lib/recipe-visibility";
import { useAuth } from "@/lib/auth-context";
import { formatShortRecipeTime } from "@/lib/recipe-time";
import styles from "./recipe-card.module.css";
import Image from "next/image";
import Link from "next/link";
import { CATEGORIES } from "@/lib/constants";
import { useTranslations } from "next-intl";

interface RecipeCardProps {
  recipe: Recipe;
  priority?: boolean;
  showCategory?: boolean;
}

export const RecipeCard = React.memo(function RecipeCard({
  recipe,
  priority = false,
  showCategory = true,
}: RecipeCardProps) {
  const t = useTranslations("RecipeCard");
  const categoryT = useTranslations("Categories");
  const { user } = useAuth();
  const isMyRecipe = isPersonalRecipe(recipe, user?.id);
  const category = CATEGORIES.find((value) => value === recipe.category);
  const prepTime = formatShortRecipeTime(recipe.prepTime);
  const cookTime = formatShortRecipeTime(recipe.cookTime);

  return (
    <Card interactive noPadding className={styles.card}>
      <CardContent className={styles.content}>
        <Link
          className={styles.cardLink}
          href={`/recipe/${recipe.slug}`}
          aria-label={t("viewRecipe", {
            title: recipe.title,
            ownership: isMyRecipe ? t("ownershipSuffix") : "",
          })}
        >
          {/* Recipe Image */}
          <div className={styles.imageContainer}>
            {recipe.image ? (
              <Image
                src={recipe.image}
                alt={recipe.title}
                width={800}
                height={450}
                className={styles.recipeImage}
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                priority={priority}
              />
            ) : (
              <div className={styles.placeholderImage}>
                <Sprig />
              </div>
            )}
            {showCategory && (
              <div className={styles.categoryTag}>
                <Tag size={16} />
                <span>{category ? categoryT(`names.${category}`) : recipe.category}</span>
              </div>
            )}
            {isMyRecipe && (
              <span className={styles.myRecipeBadge}>
                <User size={16} aria-hidden="true" />
                <span className={styles.myRecipeText}>{t("myRecipe")}</span>
              </span>
            )}
          </div>

          <CardHeader className={styles.header}>
            <CardTitle as="h2" className={styles.title}>
              {recipe.title}
            </CardTitle>
            <CardDescription className={styles.description}>
              {recipe.description}
            </CardDescription>
          </CardHeader>

          <CardFooter className={styles.metaInfo}>
            {prepTime && (
              <span>
                <ChefHat aria-hidden="true" />
                <span className="sr-only">{t("prepTime")}: </span>
                {prepTime}
              </span>
            )}
            {cookTime && (
              <span>
                <CookingPot aria-hidden="true" />
                <span className="sr-only">{t("cookTime")}: </span>
                {cookTime}
              </span>
            )}
            {recipe.servings && (
              <span>
                <Users aria-hidden="true" />
                <span className="sr-only">{t("serves")} </span>
                {recipe.servings}
              </span>
            )}
          </CardFooter>
        </Link>
      </CardContent>
      <FavoriteButton compact recipe={recipe} />
    </Card>
  );
});
