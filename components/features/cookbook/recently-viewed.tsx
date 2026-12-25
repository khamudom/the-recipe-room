"use client";

import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import Link from "next/link";
import { useState } from "react";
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
      aria-label="Recently Viewed"
    >
      <div className={styles.heading}>
        {preview ? (
          <>
            <Clock aria-hidden />
            <div>
              <h2>Recently Viewed</h2>
              {recipes.length > 0 && <p>Continue where you left off</p>}
            </div>
            {(hasHistory || importHistory) && (
              <Link href="/recently-viewed">
                View All <ChevronRight aria-hidden size={17} />
              </Link>
            )}
          </>
        ) : (
          <>
            <p>Your last {viewedLimit} recipes across devices</p>
            {hasHistory && (
              <button disabled={saving} onClick={() => setConfirm(true)}>
                Clear history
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
          Import previous browser history
        </button>
      )}
      {saving && <p role="status">Updating history…</p>}
      {failed && (
        <p role="alert">
          Couldn’t update your viewing history. Please try again.
        </p>
      )}
      {pending ? (
        <LoadingSkeleton
          variant={preview ? "shelf" : "library"}
          count={preview ? 3 : 6}
          label="Opening your recipes…"
        />
      ) : error ? (
        <button onClick={() => retry()}>
          Retry loading recently viewed recipes
        </button>
      ) : recipes.length ? (
        <RecipeShelf
          recipes={preview ? recipes.slice(0, 3) : recipes}
          onRemove={preview ? undefined : remove}
        />
      ) : (
        <div className={styles.empty}>
          <p>Recipes you open will appear here.</p>
          <Link href="/search">
            Browse recipes <ChevronRight aria-hidden size={17} />
          </Link>
        </div>
      )}
      {confirm && (
        <AlertDialog
          open
          onOpenChange={setConfirm}
          title="Clear viewing history?"
          description="Remove all recently viewed recipes from your account on all devices? Your cookbook, favorites and cooking history will stay unchanged."
          actionLabel="Clear history"
          cancelLabel="Cancel"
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
