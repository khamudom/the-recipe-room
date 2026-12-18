"use client";

import React from "react";
import { Clock, Users, Tag, User, ChefHat } from "lucide-react";
import { FavoriteButton } from "../../cookbook/organizer-controls";
import { Sprig } from "../../cookbook/masthead";
import type { Recipe } from "@/types/recipe";
import { useAuth } from "@/lib/auth-context";
import styles from "./recipe-card.module.css";
import Image from "next/image";

interface RecipeCardProps {
  recipe: Recipe;
  onClick: () => void;
  priority?: boolean;
}

export const RecipeCard = React.memo(function RecipeCard({
  recipe,
  onClick,
  priority = false,
}: RecipeCardProps) {
  const { user } = useAuth();
  const isMyRecipe = user && recipe.userId === user.id;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.card}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        aria-label={`View recipe: ${recipe.title}`}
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
          <div className={styles.categoryTag}>
            <Tag size={16} />
            <span>{recipe.category}</span>
          </div>
          {isMyRecipe && !recipe.featured && (
            <span className={styles.myRecipeBadge}>
              <User size={16} />
              <span className={styles.myRecipeText}>My Recipe</span>
            </span>
          )}
        </div>

        {/* Recipe Content */}
        <div className={styles.header}>
          <h2 className={`${styles.title} card-title`}>{recipe.title}</h2>
          <p className={styles.description}>{recipe.description}</p>
        </div>

        <div className={styles.metaInfo}>
          {recipe.prepTime && (
            <span>
              <Clock /> Prep {recipe.prepTime}
            </span>
          )}
          {recipe.cookTime && (
            <span>
              <ChefHat /> Cook {recipe.cookTime}
            </span>
          )}
          {recipe.servings && (
            <span>
              <Users /> Serves {recipe.servings}
            </span>
          )}
        </div>
      </div>
      <FavoriteButton compact recipe={recipe} />
    </div>
  );
});
