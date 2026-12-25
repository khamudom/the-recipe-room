"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { useState } from "react";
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
      <p>Choose a recipe from your cookbook or favorites.</p>
      <div className={organizer.choices}>
        {Array.from(recipes.values(), (item) => (
          <button type="button" key={item.id} onClick={() => choose(item)}>
            {item.title}
          </button>
        ))}
      </div>
      {shelf.isPending ? (
        <LoadingSpinner label="Opening your cookbook…" />
      ) : shelf.isError ? (
        <button onClick={() => shelf.refetch()}>Retry loading recipes</button>
      ) : shelf.hasNextPage ? (
        <button
          disabled={shelf.isFetchingNextPage}
          onClick={() => shelf.fetchNextPage()}
        >
          More recipes
        </button>
      ) : (
        !recipes.size && <Link href="/">Browse recipes</Link>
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
          ? "Delete Note?"
          : entry
            ? "Edit Recipe Note"
            : "New Recipe Note"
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
              Delete this private note? Your recipe and cooking history will
              stay in your cookbook.
            </p>
          ) : (
            <label>
              Private note
              <textarea
                required
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={noteLimit}
                placeholder="A family story, a substitution, or a tip for next time…"
              />
            </label>
          )}
          {change.isError && (
            <p role="alert">Couldn’t save the change. Try again.</p>
          )}
          <div className={styles.buttons}>
            <button type="button" disabled={change.isPending} onClick={close}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={change.isPending || (!removing && !body.trim())}
            >
              {change.isPending
                ? "Saving…"
                : removing
                  ? "Delete Note"
                  : "Save Note"}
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
      aria-label={cooking ? "Cooking notes" : "Private recipe journal"}
    >
      <div className={styles.toolbar}>
        {recipe ? (
          <Link href="/journal">
            <BookOpenText size={20} />
            My Recipe Journal
          </Link>
        ) : (
          <input
            type="search"
            aria-label="Search notes and recipes"
            placeholder="Search notes and recipes…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(12);
            }}
          />
        )}
        {cooking ? (
          <Link href="/history">Cooking History</Link>
        ) : (
          <button
            className="book-action"
            onClick={() => setAction({ kind: "add" })}
          >
            <Feather size={20} />
            Add Note
          </button>
        )}
      </div>
      {notes.isPending ? (
        <LoadingSkeleton variant="rows" label="Opening your notes…" />
      ) : notes.isError ? (
        <button className="book-action" onClick={() => notes.refetch()}>
          Retry loading notes
        </button>
      ) : !results.length ? (
        <p className={styles.empty}>
          {term
            ? "No notes match your search."
            : cooking
              ? "Notes saved with Mark as Cooked will appear here."
              : "Save a family story, a substitution, or a tip for next time. Only you can see your notes."}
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
                  ).toLocaleDateString("en-US", {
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
                      View cooking entry
                    </Link>
                  ) : (
                    <>
                      <button
                        onClick={() => setAction({ kind: "edit", entry })}
                      >
                        <Pencil size={16} />
                        Edit
                      </button>
                      <button
                        onClick={() => setAction({ kind: "remove", entry })}
                      >
                        <Trash2 size={16} />
                        Delete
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
              More notes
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
