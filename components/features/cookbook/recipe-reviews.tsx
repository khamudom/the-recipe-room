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
  const { mine, summary, shared, owner } = reviews;
  const stats = shared ? summary.data : null;
  const value = stats?.average ?? mine.data?.rating ?? 0;
  return (
    <a className={styles.rating} href="#reviews">
      <Stars value={value} />
      {stats ? (
        <>
          <strong>{Number(stats.average).toFixed(1)}</strong> ({stats.ratings}{" "}
          {stats.ratings === 1 ? "rating" : "ratings"})
        </>
      ) : mine.data ? (
        "Your rating · " + value + "/5"
      ) : owner ? (
        "Rate recipe"
      ) : (
        "Reviews"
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
  const { mine, change, shared } = reviews;
  const [publish, setPublish] = useState(shared && (mine.data?.shared ?? true));
  const [rating, setRating] = useState(mine.data?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(mine.data?.body ?? "");
  const pending = change.isPending;
  const title = remove
    ? "Delete rating and review?"
    : mine.data
      ? "Edit your review"
      : "Rate this recipe";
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
            This will remove your star rating and any review you wrote for this
            recipe.
          </p>
        ) : (
          <>
            <fieldset disabled={pending}>
              <legend>Your rating</legend>
              <div className={styles.choose} onMouseLeave={() => setHover(0)}>
                {stars.map((n) => (
                  <label key={n} onMouseEnter={() => setHover(n)}>
                    <input
                      type="radio"
                      name="rating"
                      required
                      value={n}
                      aria-label={n + " " + (n === 1 ? "star" : "stars")}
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
                {rating ? rating + " out of 5" : "Choose a star"}
              </span>
            </fieldset>
            <label>
              Review (optional)
              <textarea
                rows={4}
                maxLength={reviewLimit}
                disabled={pending}
                value={body}
                placeholder="How did it turn out? What would you make again?"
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
                Share with other cooks
              </label>
            )}
            <small>
              {shared && publish
                ? "Anyone who can view this recipe can read your rating and review."
                : "Only you can see this rating and review."}
            </small>
          </>
        )}
        {change.isError && (
          <p role="alert">Couldn’t save this change. Please try again.</p>
        )}
        <div className={styles.controls}>
          <button type="button" disabled={pending} onClick={close}>
            Cancel
          </button>
          <button type="submit" disabled={pending || (!remove && !rating)}>
            {pending
              ? "Saving…"
              : remove
                ? "Delete"
                : shared && publish
                  ? "Publish review"
                  : "Save review"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function RecipeReviews({ reviews }: { reviews: Reviews }) {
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
        Ratings &amp; Reviews
        <Sprig />
      </h2>
      {shared && summary.isError ? (
        <button className="book-action" onClick={() => summary.refetch()}>
          Retry ratings
        </button>
      ) : shared && summary.data ? (
        <p className={styles.info}>
          {Number(summary.data.average).toFixed(1)} out of 5 ·{" "}
          {summary.data.reviews}{" "}
          {summary.data.reviews === 1 ? "review" : "reviews"}
        </p>
      ) : null}
      {loading || (owner && mine.isPending) ? (
        <LoadingSpinner label="Opening reviews…" />
      ) : !owner ? (
        <Link href="/auth/signin">Sign in to rate this recipe</Link>
      ) : mine.isError ? (
        <button className="book-action" onClick={() => mine.refetch()}>
          Retry loading your rating
        </button>
      ) : (
        !own && (
          <>
            <p className={styles.info}>How did this recipe turn out?</p>
            <button className="book-action" onClick={() => open("write")}>
              <Feather size={19} aria-hidden />
              Rate &amp; Review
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
                  {entry === own ? "Your rating" : "Recipe Room cook"}
                </strong>
                <time dateTime={entry.created_at}>
                  {new Date(entry.created_at).toLocaleDateString("en-US", {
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
                        ? "This browser only"
                        : entry.shared && shared
                          ? "Shared"
                          : "Private"}
                    </small>
                    <button
                      onClick={() => open("write")}
                      aria-label="Edit review"
                    >
                      <Pencil size={17} /> Edit
                    </button>
                    <button
                      onClick={() => open("remove")}
                      aria-label="Delete review"
                    >
                      <Trash2 size={17} /> Delete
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
            Retry reviews
          </button>
        ) : feed.hasNextPage ? (
          <button
            className="book-action"
            disabled={feed.isFetchingNextPage}
            onClick={() => feed.fetchNextPage()}
          >
            More reviews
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
