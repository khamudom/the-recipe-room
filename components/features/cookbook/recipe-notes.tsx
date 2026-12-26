"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { Dialog } from "@khamudom/lumen-ui-react";
import { BookOpenText, Feather, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  noteLimit,
  useChangeNote,
  useRecipeNotes,
  type JournalEntry,
  type NoteRecipe,
} from "@/hooks/use-recipe-notes";
import { useCookbookShelf } from "@/hooks/use-recipes-query";
import { useOrganizer } from "@/hooks/use-organizer";
import { RecipePhoto } from "./recipe-shelf";
import { Sprig } from "./masthead";
import organizer from "./organizer.module.css";
import styles from "./recipe-notes.module.css";

type Action =
  | { kind: "add" }
  | { kind: "edit" | "remove"; entry: JournalEntry };

function RecipePicker({ choose }: { choose: (recipe: NoteRecipe) => void }) {
  const t = useTranslations("RecipeNotes");
  const { user } = useAuth();
  const shelf = useCookbookShelf(user?.id, !!user);
  const { data } = useOrganizer();
  const recipes = new Map(
    [
      ...(shelf.data?.pages.flatMap((page) => page.items) ?? []),
      ...(data?.favorites ?? []),
    ].map((item) => [item.id, item]),
  );
  return (
    <div className={organizer.form}>
      <p>{t("chooseRecipe")}</p>
      <div className={organizer.choices}>
        {Array.from(recipes.values(), (item) => (
          <button type="button" key={item.id} onClick={() => choose(item)}>
            {item.title}
          </button>
        ))}
      </div>
      {shelf.isPending ? (
        <LoadingSpinner label={t("openingCookbook")} />
      ) : shelf.isError ? (
        <button onClick={() => shelf.refetch()}>{t("retryRecipes")}</button>
      ) : shelf.hasNextPage ? (
        <button
          disabled={shelf.isFetchingNextPage}
          onClick={() => shelf.fetchNextPage()}
        >
          {t("moreRecipes")}
        </button>
      ) : (
        !recipes.size && <Link href="/">{t("browseRecipes")}</Link>
      )}
    </div>
  );
}

function NoteDialog({
  action,
  recipe,
  close,
}: {
  action: Action;
  recipe?: NoteRecipe;
  close: () => void;
}) {
  const t = useTranslations("RecipeNotes");
  const entry = action.kind === "add" ? undefined : action.entry;
  const [selected, setSelected] = useState(recipe ?? entry?.recipe);
  const [body, setBody] = useState(entry?.body ?? "");
  const change = useChangeNote();
  const removing = action.kind === "remove";
  return (
    <Dialog
      open
      heading={
        removing
          ? t("deleteNoteQuestion")
          : entry
            ? t("editRecipeNote")
            : t("newRecipeNote")
      }
      onOpenChange={(open) => {
        if (!open && !change.isPending) close();
      }}
    >
      {!selected ? (
        <RecipePicker choose={setSelected} />
      ) : (
        <form
          className={organizer.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (change.isPending || (!removing && !body.trim())) return;
            change.mutate(
              action.kind === "add"
                ? { kind: "add", recipeId: selected.id, body }
                : action.kind === "remove"
                  ? { kind: "remove", id: action.entry.id }
                  : { kind: "edit", id: action.entry.id, body },
              { onSuccess: close },
            );
          }}
        >
          <strong>{selected.title}</strong>
          {removing ? (
            <p>
              {t("deleteDescription")}
            </p>
          ) : (
            <label>
              {t("privateNote")}
              <textarea
                required
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={noteLimit}
                placeholder={t("notePlaceholder")}
              />
            </label>
          )}
          {change.isError && (
            <p role="alert">{t("saveError")}</p>
          )}
          <div className={styles.buttons}>
            <button type="button" disabled={change.isPending} onClick={close}>
              {t("cancel")}
            </button>
            <button
              type="submit"
              disabled={change.isPending || (!removing && !body.trim())}
            >
              {change.isPending
                ? t("saving")
                : removing
                  ? t("deleteNote")
                  : t("saveNote")}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

export function RecipeNotes({
  recipe,
  cooking = false,
}: {
  recipe?: NoteRecipe;
  cooking?: boolean;
}) {
  const t = useTranslations("RecipeNotes");
  const locale = useLocale();
  const notes = useRecipeNotes(recipe?.id, cooking);
  const [action, setAction] = useState<Action | null>(null);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(recipe ? 3 : 12);
  const { user } = useAuth();
  if (!user) return null;
  const term = search.trim().toLocaleLowerCase();
  const results =
    notes.data?.filter((entry) =>
      (entry.recipe.title + " " + entry.body)
        .toLocaleLowerCase()
        .includes(term),
    ) ?? [];
  return (
    <section
      id={recipe ? undefined : "notes"}
      className={styles.notes}
      aria-label={cooking ? t("cookingNotes") : t("privateJournal")}
    >
      <div className={styles.toolbar}>
        {recipe ? (
          <Link href="/journal">
            <BookOpenText size={20} />
            {t("myRecipeJournal")}
          </Link>
        ) : (
          <input
            type="search"
            aria-label={t("searchLabel")}
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(12);
            }}
          />
        )}
        {cooking ? (
          <Link href="/history">{t("cookingHistory")}</Link>
        ) : (
          <button
            className="book-action"
            onClick={() => setAction({ kind: "add" })}
          >
            <Feather size={20} />
            {t("addNote")}
          </button>
        )}
      </div>
      {notes.isPending ? (
        <LoadingSkeleton variant="rows" label={t("openingNotes")} />
      ) : notes.isError ? (
        <button className="book-action" onClick={() => notes.refetch()}>
          {t("retryNotes")}
        </button>
      ) : !results.length ? (
        <p className={styles.empty}>
          {term
            ? t("noMatches")
            : cooking
              ? t("emptyCooking")
              : t("emptyNotes")}
        </p>
      ) : (
        <>
          <ol className={styles.entries}>
            {results.slice(0, limit).map((entry) => (
              <li key={entry.id}>
                {!recipe && (
                  <Link
                    className={styles.title}
                    href={
                      "/recipe/" +
                      entry.recipe.slug +
                      (cooking ? "" : "#notes")
                    }
                  >
                    <div>
                      <RecipePhoto src={entry.recipe.image} />
                    </div>
                    {entry.recipe.title}
                  </Link>
                )}
                <time dateTime={entry.written}>
                  {new Date(
                    entry.written + (cooking ? "T12:00:00" : ""),
                  ).toLocaleDateString(locale, {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </time>
                <p>{entry.body}</p>
                <footer>
                  <Sprig />
                  {cooking ? (
                    <Link href={"/history?recipe=" + encodeURIComponent(entry.recipe.id)}>
                      {t("viewCookingEntry")}
                    </Link>
                  ) : (
                    <>
                      <button
                        onClick={() => setAction({ kind: "edit", entry })}
                      >
                        <Pencil size={16} />
                        {t("edit")}
                      </button>
                      <button
                        onClick={() => setAction({ kind: "remove", entry })}
                      >
                        <Trash2 size={16} />
                        {t("delete")}
                      </button>
                    </>
                  )}
                </footer>
              </li>
            ))}
          </ol>
          {results.length > limit && (
            <button
              className="book-action"
              onClick={() => setLimit(limit + 12)}
            >
              {t("moreNotes")}
            </button>
          )}
        </>
      )}
      {action && (
        <NoteDialog
          action={action}
          recipe={recipe}
          close={() => setAction(null)}
        />
      )}
    </section>
  );
}
