"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { useState } from "react";
import Link from "next/link";
import { Dialog } from "@khamudom/lumen-ui-react";
import { Star, Feather, Trash2, Pencil } from "lucide-react";
import { reviewLimit, type Reviews } from "@/hooks/use-recipe-reviews";
import { Sprig } from "./masthead";
import styles from "./recipe-reviews.module.css";
import notes from "./recipe-notes.module.css";
import organizer from "./organizer.module.css";
import { useLocale, useTranslations } from "next-intl";

const stars = [1, 2, 3, 4, 5];
function Stars({ value }: { value: number }) {
  return (
    <span className={styles.stars} aria-hidden>
      {stars.map((n) => (
        <span key={n}>
          <Star />
          <span
            style={{
              width: Math.min(100, Math.max(0, (value - n + 1) * 100)) + "%",
            }}
          >
            <Star fill="currentColor" />
          </span>
        </span>
      ))}
    </span>
  );
}
export function RatingLink({ reviews }: { reviews: Reviews }) {
  const t = useTranslations("RecipeReviews");
  const { mine, summary, shared, owner } = reviews;
  const stats = shared ? summary.data : null;
  const value = stats?.average ?? mine.data?.rating ?? 0;
  return (
    <a className={styles.rating} href="#reviews">
      <Stars value={value} />
      {stats ? (
        <>
          <strong>{Number(stats.average).toFixed(1)}</strong> ({stats.ratings}{" "}
          {t("ratingCount", { count: stats.ratings })})
        </>
      ) : mine.data ? (
        t("yourRatingValue", { value })
      ) : owner ? (
        t("rateRecipe")
      ) : (
        t("reviews")
      )}
    </a>
  );
}

function Editor({
  reviews,
  remove,
  close,
}: {
  reviews: Reviews;
  remove: boolean;
  close: () => void;
}) {
  const t = useTranslations("RecipeReviews");
  const { mine, change, shared } = reviews;
  const [publish, setPublish] = useState(shared && (mine.data?.shared ?? true));
  const [rating, setRating] = useState(mine.data?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(mine.data?.body ?? "");
  const pending = change.isPending;
  const title = remove
    ? t("deleteTitle")
    : mine.data
      ? t("editTitle")
      : t("rateTitle");
  return (
    <Dialog
      open
      heading={title}
      onOpenChange={(open) => {
        if (!open && !pending) close();
      }}
    >
      <form
        className={organizer.form + " " + styles.editor}
        onSubmit={(event) => {
          event.preventDefault();
          if (pending || (!remove && !rating)) return;
          change.mutate(
            remove
              ? null
              : {
                  rating,
                  body: body.trim() || null,
                  shared: shared && publish,
                },
            {
              onSuccess: close,
            },
          );
        }}
      >
        {remove ? (
          <p>
            {t("deleteDescription")}
          </p>
        ) : (
          <>
            <fieldset disabled={pending}>
              <legend>{t("yourRating")}</legend>
              <div className={styles.choose} onMouseLeave={() => setHover(0)}>
                {stars.map((n) => (
                  <label key={n} onMouseEnter={() => setHover(n)}>
                    <input
                      type="radio"
                      name="rating"
                      required
                      value={n}
                      aria-label={t("starCount", { count: n })}
                      checked={rating === n}
                      onChange={() => {
                        setHover(0);
                        setRating(n);
                      }}
                    />
                    <Star
                      aria-hidden
                      fill={(hover || rating) >= n ? "currentColor" : "none"}
                    />
                  </label>
                ))}
              </div>
              <span aria-live="polite">
                {rating ? t("outOfFive", { value: rating }) : t("chooseStar")}
              </span>
            </fieldset>
            <label>
              {t("reviewOptional")}
              <textarea
                rows={4}
                maxLength={reviewLimit}
                disabled={pending}
                value={body}
                placeholder={t("reviewPlaceholder")}
                onChange={(event) => setBody(event.target.value)}
              />
            </label>
            {shared && (
              <label className={styles.publish}>
                <input
                  type="checkbox"
                  disabled={pending}
                  checked={publish}
                  onChange={(e) => setPublish(e.target.checked)}
                />
                {t("shareWithCooks")}
              </label>
            )}
            <small>
              {shared && publish
                ? t("sharedVisibility")
                : t("privateVisibility")}
            </small>
          </>
        )}
        {change.isError && (
          <p role="alert">{t("saveError")}</p>
        )}
        <div className={styles.controls}>
          <button type="button" disabled={pending} onClick={close}>
            {t("cancel")}
          </button>
          <button type="submit" disabled={pending || (!remove && !rating)}>
            {pending
              ? t("saving")
              : remove
                ? t("delete")
                : shared && publish
                  ? t("publishReview")
                  : t("saveReview")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function RecipeReviews({ reviews }: { reviews: Reviews }) {
  const t = useTranslations("RecipeReviews");
  const locale = useLocale();
  const { owner, loading, shared, mine, feed, change, summary } = reviews;
  const [editor, setEditor] = useState<"write" | "remove" | null>(null);
  function open(mode: "write" | "remove") {
    change.reset();
    setEditor(mode);
  }
  const own = mine.data;
  const written =
    shared && summary.data?.reviews
      ? (feed.data?.pages
          .flatMap((page) => page.rows)
          .filter((row) => row.id !== own?.id) ?? [])
      : [];
  return (
    <section
      id="reviews"
      tabIndex={-1}
      aria-labelledby="reviews-heading"
      className={notes.notes + " " + styles.reviews}
    >
      <h2 id="reviews-heading">
        <Sprig />
        {t("ratingsAndReviews")}
        <Sprig />
      </h2>
      {shared && summary.isError ? (
        <button className="book-action" onClick={() => summary.refetch()}>
          {t("retryRatings")}
        </button>
      ) : shared && summary.data ? (
        <p className={styles.info}>
          {t("summary", {
            average: Number(summary.data.average).toFixed(1),
            count: summary.data.reviews,
          })}
        </p>
      ) : null}
      {loading || (owner && mine.isPending) ? (
        <LoadingSpinner label={t("openingReviews")} />
      ) : !owner ? (
        <Link href="/auth/signin">{t("signInToRate")}</Link>
      ) : mine.isError ? (
        <button className="book-action" onClick={() => mine.refetch()}>
          {t("retryYourRating")}
        </button>
      ) : (
        !own && (
          <>
            <p className={styles.info}>{t("howDidItTurnOut")}</p>
            <button className="book-action" onClick={() => open("write")}>
              <Feather size={19} aria-hidden />
              {t("rateAndReview")}
            </button>
          </>
        )
      )}
      {(own || written.length > 0) && (
        <ul className={notes.entries}>
          {(own ? [own, ...written] : written).map((entry) => (
            <li key={entry.id}>
              <div className={styles.byline}>
                <strong>
                  {entry === own ? t("yourRating") : t("recipeRoomCook")}
                </strong>
                <time dateTime={entry.created_at}>
                  {new Date(entry.created_at).toLocaleDateString(locale, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </time>
              </div>
              <div className={styles.score}>
                <Stars value={entry.rating} />
                {entry.rating}/5
              </div>
              {entry.body && <p>{entry.body}</p>}
              <footer>
                <Sprig />
                {entry === own && (
                  <>
                    <small>
                      {entry.local
                        ? t("browserOnly")
                        : entry.shared && shared
                          ? t("shared")
                          : t("private")}
                    </small>
                    <button
                      onClick={() => open("write")}
                      aria-label={t("editReview")}
                    >
                      <Pencil size={17} /> {t("edit")}
                    </button>
                    <button
                      onClick={() => open("remove")}
                      aria-label={t("deleteReview")}
                    >
                      <Trash2 size={17} /> {t("delete")}
                    </button>
                  </>
                )}
              </footer>
            </li>
          ))}
        </ul>
      )}
      {shared &&
        !!summary.data?.reviews &&
        (feed.isError ? (
          <button className="book-action" onClick={() => feed.refetch()}>
            {t("retryReviews")}
          </button>
        ) : feed.hasNextPage ? (
          <button
            className="book-action"
            disabled={feed.isFetchingNextPage}
            onClick={() => feed.fetchNextPage()}
          >
            {t("moreReviews")}
          </button>
        ) : null)}
      {editor && (
        <Editor
          reviews={reviews}
          remove={editor === "remove"}
          close={() => setEditor(null)}
        />
      )}
    </section>
  );
}
