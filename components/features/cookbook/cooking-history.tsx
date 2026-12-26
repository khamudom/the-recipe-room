"use client";

import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { Dialog } from "@khamudom/lumen-ui-react";
import { ChefHat, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  useChangeCook,
  useCookingHistory,
  type Cook,
} from "@/hooks/use-cooking-history";
import styles from "./cooking-history.module.css";
import organizer from "./organizer.module.css";

type Action =
  | { kind: "add"; recipe: Cook["recipe"] }
  | { kind: "edit" | "remove"; entry: Cook };

// A cooking date belongs to the cook's calendar, even when traveling.
function today() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}
const dateLabel = (day: string, locale: string) =>
  new Date(day + "T12:00:00").toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

function CookDialog({ action, close }: { action: Action; close: () => void }) {
  const t = useTranslations("CookingHistory");
  const change = useChangeCook();
  const removing = action.kind === "remove";
  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value && !change.isPending) close();
      }}
      heading={
        removing
          ? t("removeEntryQuestion")
          : action.kind === "edit"
            ? t("editEntry")
            : t("markAsCooked")
      }
    >
      <CookForm action={action} close={close} change={change} />
    </Dialog>
  );
}

export function CookForm({
  action,
  close,
  change,
  finish,
}: {
  action: Action;
  close: () => void;
  change: ReturnType<typeof useChangeCook>;
  finish?: () => void;
}) {
  const t = useTranslations("CookingHistory");
  const locale = useLocale();
  const entry = action.kind === "add" ? undefined : action.entry;
  const recipe = action.kind === "add" ? action.recipe : action.entry.recipe;
  const [date, setDate] = useState(entry?.cooked_on ?? today);
  const [note, setNote] = useState(entry?.note ?? "");
  const removing = action.kind === "remove";
  return (
    <form
      className={organizer.form}
      onSubmit={(event) => {
        event.preventDefault();
        if (change.isPending) return;
        const details = { cooked_on: date, note: note.trim() };
        change.mutate(
          action.kind === "add"
            ? { kind: "add", recipeId: recipe.id, details }
            : action.kind === "remove"
              ? { kind: "remove", id: action.entry.id }
              : { kind: "edit", id: action.entry.id, details },
          { onSuccess: finish ?? close },
        );
      }}
    >
      <strong>{recipe.title}</strong>
      {removing ? (
        <p>
          {t("removeDescription", {
            date: dateLabel(action.entry.cooked_on, locale),
          })}
        </p>
      ) : (
        <>
          <label>
            {t("dateCooked")}
            <input
              type="date"
              required
              max={today()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label>
            {t("privateNoteOptional")}
            <textarea
              rows={4}
              maxLength={1000}
              placeholder={t("notePlaceholder")}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </>
      )}
      {change.isError && (
        <p role="alert">{t("updateError")}</p>
      )}
      <div className={styles.controls}>
        {!finish && (
          <button disabled={change.isPending} type="button" onClick={close}>
            {t("cancel")}
          </button>
        )}
        <button disabled={change.isPending} type="submit">
          {change.isPending
            ? t("saving")
            : removing
              ? t("removeEntry")
              : entry
                ? t("saveChanges")
                : finish
                  ? t("saveToHistory")
                  : t("saveEntry")}
        </button>
      </div>
    </form>
  );
}

export function MarkAsCooked({ recipe }: { recipe: Cook["recipe"] }) {
  const t = useTranslations("CookingHistory");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="book-action"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <ChefHat aria-hidden />
        {t("markAsCooked")}
      </button>
      {open && (
        <CookDialog
          action={{ kind: "add", recipe }}
          close={() => setOpen(false)}
        />
      )}
    </>
  );
}

export function CookingLog({ recipeId }: { recipeId?: string }) {
  const t = useTranslations("CookingHistory");
  const locale = useLocale();
  const { user } = useAuth();
  const history = useCookingHistory(recipeId);
  const [action, setAction] = useState<Action | null>(null);
  if (!user) return null;
  const entries = history.data?.pages.flatMap((page) => page.entries) ?? [];
  return (
    <section className={styles.log} id="history" aria-label={t("ariaLabel")}>
      <h2>
        {recipeId
          ? (entries[0]?.recipe.title ?? t("recipeEntries"))
          : t("journalEntries")}
      </h2>
      {recipeId && <Link href="/history">{t("allHistory")}</Link>}
      {history.isPending && (
        <LoadingSkeleton variant="rows" label={t("openingJournal")} />
      )}
      {history.isSuccess && !entries.length && (
        <div className={styles.empty}>
          {recipeId ? (
            t("emptyRecipe")
          ) : (
            <>
              <p>{t("emptyJournal")}</p>
              <Link href="/">{t("browseRecipes")}</Link>
            </>
          )}
        </div>
      )}
      {entries.length > 0 && (
        <ol>
          {entries.map((entry) => (
            <li key={entry.id}>
              <div>
                <time dateTime={entry.cooked_on}>
                  {dateLabel(entry.cooked_on, locale)}
                </time>
                {!recipeId && (
                  <Link href={"/recipe/" + entry.recipe.slug}>
                    {entry.recipe.title}
                  </Link>
                )}
                {entry.note && <p>{entry.note}</p>}
              </div>
              <div className={styles.tools}>
                <button
                  aria-label={
                    t("editLabel", {
                      title: entry.recipe.title,
                      date: dateLabel(entry.cooked_on, locale),
                    })
                  }
                  onClick={() => setAction({ kind: "edit", entry })}
                >
                  <Pencil size={17} />
                </button>
                <button
                  aria-label={
                    t("removeLabel", {
                      title: entry.recipe.title,
                      date: dateLabel(entry.cooked_on, locale),
                    })
                  }
                  onClick={() => setAction({ kind: "remove", entry })}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {history.isError ? (
        <button
          className="book-action"
          onClick={() =>
            history.isFetchNextPageError
              ? history.fetchNextPage()
              : history.refetch()
          }
        >
          {t("retryHistory")}
        </button>
      ) : (
        history.hasNextPage && (
          <button
            className="book-action"
            disabled={history.isFetchingNextPage}
            onClick={() => history.fetchNextPage()}
          >
            {t("moreEntries")}
          </button>
        )
      )}
      {action && <CookDialog action={action} close={() => setAction(null)} />}
    </section>
  );
}
