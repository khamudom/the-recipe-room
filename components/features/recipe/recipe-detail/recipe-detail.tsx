"use client";

import Image from "next/image";
import { ExternalLink, Globe, Instagram, Pencil, Trash2, EyeOff, User } from "lucide-react";
import { normalizeInstagramUrl } from "@/lib/instagram-url";
import { normalizeRecipeWebsiteUrl } from "@/lib/recipe-website-url";
import { isPersonalRecipe, recipeRemovalKind } from "@/lib/recipe-visibility";
import { useAuth } from "@/lib/auth-context";
import type { Recipe } from "@/types/recipe";
import { CollectionButton } from "../../cookbook/organizer-controls";
import { RatingLink, RecipeReviews } from "../../cookbook/recipe-reviews";
import reviewStyles from "../../cookbook/recipe-reviews.module.css";
import { useRecordView } from "@/hooks/use-recently-viewed";
import { useRecipeReviews } from "@/hooks/use-recipe-reviews";
import { RecipeSharing } from "../../cookbook/recipe-sharing";
import { Chapter } from "../../cookbook/chapter";
import { RecipeMethod } from "./recipe-method";
import styles from "./recipe-detail.module.css";
import { CATEGORIES } from "@/lib/constants";
import { useTranslations } from "next-intl";

interface RecipeDetailProps {
  recipe: Recipe;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  removalError?: boolean;
}

export function RecipeDetail({
  recipe,
  onBack,
  onEdit,
  onDelete,
  removalError,
}: RecipeDetailProps) {
  const t = useTranslations("RecipeDetail");
  const categoryT = useTranslations("Categories");
  const { user } = useAuth();
  const owner = user && !user.is_anonymous ? user.id : undefined;
  const removal = recipeRemovalKind(recipe, owner);
  const viewFailed = useRecordView(recipe);
  const reviews = useRecipeReviews(recipe);
  const instagramUrl = normalizeInstagramUrl(recipe.instagramUrl);
  const websiteUrl = normalizeRecipeWebsiteUrl(recipe.sourceUrl);
  const personal = isPersonalRecipe(recipe, owner);
  const showPublicBadge = !!recipe.isPublic && !personal;
  const category = CATEGORIES.find((value) => value === recipe.category);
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
            {showPublicBadge && (
              <span className={`${styles.ownership} ${styles.heroBadge}`}>
                <Globe size={15} aria-hidden="true" /> {t("publicRecipe")}
              </span>
            )}
          </div>
        )}
        <div className={styles.page}>
          <h1>{recipe.title}</h1>
          {viewFailed && (
            <p role="status">{t("recentlyViewedError")}</p>
          )}
          <div className={reviewStyles.meta}>
            <span>{category ? categoryT(`names.${category}`) : recipe.category}</span>
            {personal ? (
              <span className={styles.ownership}><User size={15} aria-hidden="true" /> {t("myPrivateRecipe")}</span>
            ) : showPublicBadge && !recipe.image ? (
              <span className={styles.ownership}><Globe size={15} aria-hidden="true" /> {t("publicRecipe")}</span>
            ) : null}
            <RatingLink reviews={reviews} />
          </div>
          <div className={styles.actions}>
            <CollectionButton recipe={recipe} />
            {owner && owner === recipe.userId && (
              <button onClick={onEdit} aria-label={t("editRecipe")}>
                <Pencil size={18} aria-hidden="true" /> {t("edit")}
              </button>
            )}
            {removal === "delete" && (
              <button onClick={onDelete} aria-label={t("deleteRecipe")}>
                <Trash2 size={18} aria-hidden="true" /> {t("delete")}
              </button>
            )}
            {removal === "hide" && (
              <button onClick={onDelete}>
                <EyeOff size={18} aria-hidden="true" /> {t("removeFromMyRecipes")}
              </button>
            )}
          </div>
          {removalError && (
            <p role="alert">{recipe.isPublic ? t("removeError") : t("deleteError")}</p>
          )}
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
              <Instagram size={18} aria-hidden="true" /> {t("viewOnInstagram")}
              <ExternalLink size={15} aria-hidden="true" />
              <span className="sr-only"> {t("opensNewTab")}</span>
            </a>
          )}
          {websiteUrl && (
            <a className={styles.source} href={websiteUrl} target="_blank" rel="noopener noreferrer">
              <Globe size={18} aria-hidden="true" /> {t("viewOriginalRecipe")}
              <ExternalLink size={15} aria-hidden="true" />
              <span className="sr-only"> {t("opensNewTab")}</span>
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
