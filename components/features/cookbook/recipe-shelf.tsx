import { FavoriteButton } from "./organizer-controls";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, User } from "lucide-react";
import { Sprig } from "./masthead";
import { useAuth } from "@/lib/auth-context";
import { isPersonalRecipe } from "@/lib/recipe-visibility";
import type { RecipeSummary } from "@/types/recipe";
import styles from "./recipe-shelf.module.css";

export function RecipePhoto({ src, lead }: { src?: string; lead?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className={styles.plate} aria-hidden="true">
        <Sprig />
      </span>
    );
  }
  return (
    <Image
      fill
      src={src}
      alt=""
      sizes={
        lead
          ? "(min-width: 900px) 36vw, 60vw"
          : "(min-width: 900px) 190px, 32vw"
      }
      onError={() => setFailed(true)}
    />
  );
}

export function CoverStory({
  recipe,
  personal,
  add,
}: {
  recipe?: RecipeSummary;
  personal: boolean;
  add: string;
}) {
  return (
    <Link
      className={styles.story}
      href={recipe ? `/recipe/${recipe.slug}` : add}
    >
      <div className={styles.art}>
        <RecipePhoto
          key={recipe?.id}
          src={recipe ? recipe.image : "/assets/cookbook/invitation.webp"}
          lead
        />
      </div>
      <div className={styles.copy}>
        <span>
          {recipe
            ? personal
              ? "From your cookbook"
              : "Tonight’s inspiration"
            : "Your cookbook"}
        </span>
        <h2>{recipe?.title ?? "Every dish has a story"}</h2>
        {recipe?.description && <p>{recipe.description}</p>}
        <strong>
          {recipe ? "View Recipe" : "Add a Recipe"}{" "}
          <ArrowRight aria-hidden="true" size={18} />
        </strong>
      </div>
      <Sprig />
    </Link>
  );
}

export function RecipeShelf({
  recipes,
  carousel,
  pair,
  view,
  onRemove,
}: {
  recipes: RecipeSummary[];
  carousel?: boolean;
  pair?: boolean;
  view?: "grid" | "list";
  onRemove?: (id: string) => void;
}) {
  const { user } = useAuth();
  return (
    <div
      data-view={view}
      className={
        onRemove
          ? styles.history
          : carousel
            ? styles.carousel
            : pair
              ? styles.pair
              : styles.shelf
      }
    >
      {recipes.map((recipe) => (
        <div className={styles.card} key={recipe.id}>
          <Link href={`/recipe/${recipe.slug}`}>
            <div>
              <RecipePhoto src={recipe.image} />
            </div>
            <span>{recipe.title}</span>
            {isPersonalRecipe(recipe, user?.id) && (
              <span className={styles.ownership}><User size={14} aria-hidden="true" /> My Recipe</span>
            )}
          </Link>
          <FavoriteButton compact recipe={recipe} />
          {onRemove && (
            <button
              type="button"
              className={styles.remove}
              aria-label={"Remove " + recipe.title + " from Recently Viewed"}
              onClick={() => onRemove(recipe.id)}
            >
              Remove
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
