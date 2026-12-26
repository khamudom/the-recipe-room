"use client";

import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { AlertDialog } from "@khamudom/lumen-ui-react";
import { Clock, ChevronRight } from "lucide-react";
import { useRecentlyViewed, viewedLimit } from "@/hooks/use-recently-viewed";
import { RecipeShelf } from "./recipe-shelf";
import styles from "./recently-viewed.module.css";

export function RecentlyViewed({
  owner,
  preview = false,
}: {
  owner: string;
  preview?: boolean;
}) {
  const t = useTranslations("RecentlyViewed");
  const {
    recipes,
    pending,
    failed,
    hasHistory,
    remove,
    retry,
    importHistory,
    saving,
    error,
  } = useRecentlyViewed(owner);
  const [confirm, setConfirm] = useState(false);
  return (
    <section
      className={preview ? "book-panel " + styles.preview : styles.full}
      aria-label={t("title")}
    >
      <div className={styles.heading}>
        {preview ? (
          <>
            <Clock aria-hidden />
            <div>
              <h2>{t("title")}</h2>
              {recipes.length > 0 && <p>{t("continue")}</p>}
            </div>
            {(hasHistory || importHistory) && (
              <Link href="/recently-viewed">
                {t("viewAll")} <ChevronRight aria-hidden size={17} />
              </Link>
            )}
          </>
        ) : (
          <>
            <p>{t("lastRecipes", { count: viewedLimit })}</p>
            {hasHistory && (
              <button disabled={saving} onClick={() => setConfirm(true)}>
                {t("clearHistory")}
              </button>
            )}
          </>
        )}
      </div>
      {!preview && importHistory && (
        <button
          className="book-action"
          disabled={saving}
          onClick={importHistory}
        >
          {t("importHistory")}
        </button>
      )}
      {saving && <p role="status">{t("updating")}</p>}
      {failed && (
        <p role="alert">
          {t("updateError")}
        </p>
      )}
      {pending ? (
        <LoadingSkeleton
          variant={preview ? "shelf" : "library"}
          count={preview ? 3 : 6}
          label={t("openingRecipes")}
        />
      ) : error ? (
        <button onClick={() => retry()}>
          {t("retry")}
        </button>
      ) : recipes.length ? (
        <RecipeShelf
          recipes={preview ? recipes.slice(0, 3) : recipes}
          onRemove={preview ? undefined : remove}
        />
      ) : (
        <div className={styles.empty}>
          <p>{t("empty")}</p>
          <Link href="/search">
            {t("browseRecipes")} <ChevronRight aria-hidden size={17} />
          </Link>
        </div>
      )}
      {confirm && (
        <AlertDialog
          open
          onOpenChange={setConfirm}
          title={t("clearQuestion")}
          description={t("clearDescription")}
          actionLabel={t("clearHistory")}
          cancelLabel={t("cancel")}
          destructive
          onAction={() => {
            remove();
            setConfirm(false);
          }}
        />
      )}
    </section>
  );
}
