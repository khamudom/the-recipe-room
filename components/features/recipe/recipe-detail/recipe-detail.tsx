"use client";

import Image from "next/image";
import { ExternalLink, Globe, Instagram, Pencil, Trash2 } from "lucide-react";
import { normalizeInstagramUrl } from "@/lib/instagram-url";
import { normalizeRecipeWebsiteUrl } from "@/lib/recipe-website-url";
import { useAuth } from "@/lib/auth-context";
import type { Recipe } from "@/types/recipe";
import { CollectionButton } from "../../cookbook/organizer-controls";
import { RatingLink, RecipeReviews } from "../../cookbook/recipe-reviews";
import reviewStyles from "../../cookbook/recipe-reviews.module.css";
import { useRecordView } from "@/hooks/use-recently-viewed";
import { useRecipeReviews } from "@/hooks/use-recipe-reviews";
import { AvatarDropdown } from "@/components/ui/avatar-dropdown/avatar-dropdown";
import { RecipeSharing } from "../../cookbook/recipe-sharing";
import { Chapter } from "../../cookbook/chapter";
import { RecipeMethod } from "./recipe-method";
import styles from "./recipe-detail.module.css";

interface RecipeDetailProps {
  recipe: Recipe;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function RecipeDetail({
  recipe,
  onBack,
  onEdit,
  onDelete,
}: RecipeDetailProps) {
  const { user } = useAuth();
  const viewFailed = useRecordView(recipe);
  const reviews = useRecipeReviews(recipe);
  const instagramUrl = normalizeInstagramUrl(recipe.instagramUrl);
  const websiteUrl = normalizeRecipeWebsiteUrl(recipe.sourceUrl);
  return (
    <div className="book-page">
      <article className="book-width" key={recipe.id}>
        <Chapter onBack={onBack} actions={<RecipeSharing recipe={recipe} />} />
        {recipe.image && (
          <div className={styles.hero}>
            <Image
              src={recipe.image}
              fill
              alt={recipe.title}
              sizes="(max-width: 900px) 100vw, 1088px"
              priority
            />
          </div>
        )}
        <div className={styles.page}>
          <h1>{recipe.title}</h1>
          {viewFailed && (
            <p role="status">Couldn’t sync this visit to Recently Viewed.</p>
          )}
          <div className={reviewStyles.meta}>
            <span>{recipe.category}</span>
            <RatingLink reviews={reviews} />
          </div>
          <div className={styles.actions}>
            <CollectionButton recipe={recipe} />
            {user?.id === recipe.userId && (
              <>
                <button onClick={onEdit} aria-label="Edit recipe">
                  <Pencil size={18} /> Edit
                </button>
                <button onClick={onDelete} aria-label="Delete recipe">
                  <Trash2 size={18} /> Delete
                </button>
              </>
            )}
            <div className={styles.account}>
              <AvatarDropdown />
            </div>
          </div>
          {recipe.description && (
            <p className={styles.description}>{recipe.description}</p>
          )}
          {instagramUrl && (
            <a
              className={styles.source}
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Instagram size={18} aria-hidden="true" /> View original on Instagram
              <ExternalLink size={15} aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
          {websiteUrl && (
            <a className={styles.source} href={websiteUrl} target="_blank" rel="noopener noreferrer">
              <Globe size={18} aria-hidden="true" /> View original recipe
              <ExternalLink size={15} aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
          <RecipeMethod
            key={JSON.stringify([recipe.id, recipe.updatedAt, user?.id])}
            recipe={recipe}
            owner={user?.id}
            reviews={<RecipeReviews reviews={reviews} />}
          />
        </div>
      </article>
    </div>
  );
}
