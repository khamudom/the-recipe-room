"use client";

import { Skeleton } from "@khamudom/lumen-ui-react";
import { useTranslations } from "next-intl";
import styles from "./loading-skeleton.module.css";

export type LoadingSkeletonVariant =
  | "shelf"
  | "cards"
  | "library"
  | "story"
  | "detail"
  | "rows"
  | "covers"
  | "admin";

interface LoadingSkeletonProps {
  variant?: LoadingSkeletonVariant;
  count?: number;
  label?: string;
  view?: "grid" | "list";
}

const defaultCount: Record<LoadingSkeletonVariant, number> = {
  shelf: 3,
  cards: 6,
  library: 8,
  story: 1,
  detail: 1,
  rows: 4,
  covers: 4,
  admin: 5,
};

function Bone({ className }: { className?: string }) {
  return <Skeleton className={`${styles.bone} ${className ?? ""}`} />;
}

function ShelfCards({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} className={styles.shelfCard}>
      <Bone className={styles.shelfPhoto} />
      <Bone className={styles.shelfTitle} />
    </div>
  ));
}

function RecipeCards({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} className={styles.recipeCard}>
      <Bone className={styles.recipePhoto} />
      <div className={styles.recipeBody}>
        <Bone className={styles.recipeTitle} />
        <Bone className={styles.recipeLine} />
        <Bone className={styles.recipeMeta} />
      </div>
    </div>
  ));
}

export function LoadingSkeleton({
  variant = "cards",
  count,
  label,
  view = "grid",
}: LoadingSkeletonProps) {
  const t = useTranslations("Common");
  const accessibleLabel = label ?? t("loading");
  const items = count ?? defaultCount[variant];

  return (
    <div
      className={styles.region}
      role="status"
      aria-busy="true"
      aria-label={accessibleLabel}
    >
      <span className="sr-only">{accessibleLabel}</span>
      {variant === "story" ? (
        <div className={styles.story}>
          <div className={styles.storyCopy}>
            <Bone className={styles.storyKicker} />
            <Bone className={styles.storyTitle} />
            <Bone className={styles.storyLine} />
            <Bone className={styles.storyAction} />
          </div>
        </div>
      ) : variant === "detail" ? (
        <div className={styles.detail}>
          <Bone className={styles.detailHero} />
          <div className={styles.detailBody}>
            <Bone className={styles.detailTitle} />
            <Bone className={styles.detailMeta} />
            <Bone className={styles.detailLine} />
            <Bone className={styles.detailLineShort} />
            <div className={styles.detailFacts}>
              <Bone className={styles.detailFact} />
              <Bone className={styles.detailFact} />
              <Bone className={styles.detailFact} />
            </div>
            <Bone className={styles.detailBlock} />
            <Bone className={styles.detailBlock} />
          </div>
        </div>
      ) : variant === "rows" ? (
        <div className={styles.rows}>
          {Array.from({ length: items }, (_, index) => (
            <div key={index} className={styles.row}>
              <Bone className={styles.rowPhoto} />
              <div className={styles.rowCopy}>
                <Bone className={styles.rowTitle} />
                <Bone className={styles.rowLine} />
              </div>
            </div>
          ))}
        </div>
      ) : variant === "covers" ? (
        <div className={styles.covers}>
          {Array.from({ length: items }, (_, index) => (
            <div key={index} className={styles.cover}>
              <Bone className={styles.coverArt} />
              <Bone className={styles.coverTitle} />
              <Bone className={styles.coverMeta} />
            </div>
          ))}
        </div>
      ) : variant === "admin" ? (
        <div className={styles.admin}>
          {Array.from({ length: items }, (_, index) => (
            <div key={index} className={styles.adminItem}>
              <Bone className={styles.adminPhoto} />
              <div className={styles.rowCopy}>
                <Bone className={styles.rowTitle} />
                <Bone className={styles.rowLine} />
              </div>
            </div>
          ))}
        </div>
      ) : variant === "library" ? (
        <div className={styles.library} data-view={view}>
          {Array.from({ length: items }, (_, index) => (
            <div key={index} className={styles.shelfCard}>
              <Bone className={styles.shelfPhoto} />
              <Bone className={styles.shelfTitle} />
            </div>
          ))}
        </div>
      ) : variant === "shelf" ? (
        <div className={styles.shelf}>
          <ShelfCards count={items} />
        </div>
      ) : (
        <div className={styles.cards}>
          <RecipeCards count={items} />
        </div>
      )}
    </div>
  );
}
