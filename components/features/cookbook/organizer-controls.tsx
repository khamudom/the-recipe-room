"use client";

import { useState } from "react";
import { Dialog } from "@khamudom/lumen-ui-react";
import { Heart, Layers, Plus, Check } from "lucide-react";
import {
  useOrganizer,
  useOrganizerChange,
  type Collection,
} from "@/hooks/use-organizer";
import type { RecipeSummary } from "@/types/recipe";
import styles from "./organizer.module.css";

export function FavoriteButton({
  recipe,
  compact = false,
}: {
  recipe: RecipeSummary;
  compact?: boolean;
}) {
  const { data } = useOrganizer();
  const change = useOrganizerChange();
  if (!data) return null;
  const saved = data.favoriteIds.has(recipe.id);
  return (
    <>
      <button
        type="button"
        className={compact ? styles.heart : undefined}
        aria-label={"Favorite " + recipe.title}
        aria-pressed={saved}
        disabled={change.isPending}
        onClick={() =>
          change.mutate({ kind: "toggle", recipeId: recipe.id, remove: saved })
        }
      >
        <Heart aria-hidden size={20} fill={saved ? "currentColor" : "none"} />
        {!compact && (saved ? "Favorited" : "Favorite")}
      </button>
      {change.isError && (
        <small role="alert">Couldn’t update favorite. Try again.</small>
      )}
    </>
  );
}

export function CollectionForm({
  book,
  onDone,
}: {
  book?: Collection;
  onDone: () => void;
}) {
  const change = useOrganizerChange();
  const [name, setName] = useState(book?.name ?? "");
  const [description, setDescription] = useState(book?.description ?? "");
  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim())
          change.mutate(
            {
              kind: "save",
              id: book?.id,
              fields: { name: name.trim(), description: description.trim() },
            },
            { onSuccess: onDone },
          );
      }}
    >
      <label>
        Collection name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Sunday suppers"
          required
          maxLength={64}
        />
      </label>
      <label>
        Description (optional)
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={240}
          rows={3}
        />
      </label>
      {change.isError && (
        <p role="alert">
          {"code" in change.error && change.error.code === "23505"
            ? "You already have a collection with this name."
            : "Couldn’t save collection. Please try again."}
        </p>
      )}
      <button type="submit" disabled={!name.trim() || change.isPending}>
        {change.isPending
          ? "Saving…"
          : book
            ? "Save Changes"
            : "Create Collection"}
      </button>
    </form>
  );
}

export function MembershipList({
  items,
}: {
  items: {
    name: string;
    recipeId: string;
    collectionId: string;
    saved: boolean;
  }[];
}) {
  const change = useOrganizerChange();
  return (
    <>
      {change.isError && (
        <p role="alert">Couldn’t update collection. Try again.</p>
      )}
      <div className={styles.choices}>
        {items.map(({ name, recipeId, collectionId, saved }) => (
          <button
            key={collectionId + recipeId}
            aria-pressed={saved}
            disabled={change.isPending}
            onClick={() =>
              change.mutate({
                kind: "toggle",
                recipeId,
                collectionId,
                remove: saved,
              })
            }
          >
            {name}
            {saved ? <Check aria-hidden /> : <Plus aria-hidden />}
          </button>
        ))}
      </div>
    </>
  );
}

export function CollectionButton({ recipe }: { recipe: RecipeSummary }) {
  const { data } = useOrganizer();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  if (!data) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setCreating(false);
          setOpen(true);
        }}
      >
        <Layers size={19} /> Collections
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        heading={creating ? "New Collection" : "Save to Collections"}
      >
        {open &&
          (creating ? (
            <CollectionForm onDone={() => setCreating(false)} />
          ) : (
            <div className={styles.form}>
              <p>
                Choose where to keep <em>{recipe.title}</em>. Checkmarks show
                where it’s saved.
              </p>
              <MembershipList
                items={data.collections.map((book) => ({
                  name: book.name,
                  recipeId: recipe.id,
                  collectionId: book.id,
                  saved: book.recipes.some((r) => r.id === recipe.id),
                }))}
              />
              <button className={styles.new} onClick={() => setCreating(true)}>
                <Plus size={18} /> New Collection
              </button>
            </div>
          ))}
      </Dialog>
    </>
  );
}
