"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { useState } from "react";
import Link from "next/link";
import { BookmarkPlus } from "lucide-react";
import { Dialog } from "@khamudom/lumen-ui-react";
import { useAuth } from "@/lib/auth-context";
import { shoppingSource } from "@/lib/recipe-scaling";
import { useShoppingList, sourceKey, listSource } from "@/hooks/use-shopping-list";
import type { IngredientGroup, Recipe } from "@/types/recipe";
import styles from "./shopping.module.css";

type Props = { recipe: Recipe; groups: IngredientGroup[]; checked: string[] };
export function AddToList(props: Props) {
  const { loading, user } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className={styles.trigger}
        type="button"
        aria-haspopup="dialog"
        disabled={loading}
        onClick={() => setOpen(true)}
      >
        <BookmarkPlus size={19} aria-hidden />
        Add to Shopping List
      </button>
      {open && !loading && (
        <Picker
          key={user?.id ?? "guest"}
          {...props}
          owner={user?.id}
          close={() => setOpen(false)}
        />
      )}
    </>
  );
}

function Picker({
  recipe: { id, title, slug },
  groups,
  checked,
  owner,
  close,
}: Props & { owner?: string; close: () => void }) {
  const { items, change, error, pending } = useShoppingList(owner);
  const [excluded, setExcluded] = useState(() => new Set(checked));
  const active = new Set(
    items?.filter((item) => !item.bought).map(listSource),
  );
  const sections = groups.map((group, i) => ({
    name: group.name,
    lines: group.ingredients.map((text, j) => {
      const position = i + "-" + j;
      const key = sourceKey(id, position, text);
      return { position, text, key, listed: active.has(shoppingSource(id, position, text)) };
    }),
  }));
  const available = sections
    .flatMap((section) => section.lines)
    .filter((line) => !line.listed);
  const selected = available.filter((line) => !excluded.has(line.position));
  const [added, setAdded] = useState(false);
  async function add() {
    const incoming = selected.map((line) => ({
      id: line.key,
      position: line.position,
      text: line.text,
      recipe: { id, title, slug },
      bought: false,
    }));
    const keys = new Set(incoming.map(listSource));
    if (
      await change((current) => [
        ...current.filter((item) => !keys.has(listSource(item))),
        ...incoming,
      ])
    )
      setAdded(true);
  }
  return (
    <Dialog
      open
      heading={added ? "Added to Shopping List" : "Add to Shopping List"}
      onOpenChange={(value) => {
        if (!value && !pending) close();
      }}
    >
      <div className={styles.picker}>
        <strong>{title}</strong>
        {error && <p role="alert">{error}</p>}
        {!items && !error && <LoadingSpinner label="Opening your list…" />}
        {added ? (
          <p role="status">
            {owner
              ? "Your ingredients are saved to your shopping list."
              : "Your ingredients are on the list in this browser."}
          </p>
        ) : (
          items &&
          (!available.length ? (
            <p>All ingredients are already on your list.</p>
          ) : (
            <>
              <div className={styles.line}>
                <span>{selected.length} selected</span>
                <button
                  type="button"
                  onClick={() =>
                    setExcluded(
                      new Set(
                        selected.length === available.length
                          ? available.map((line) => line.position)
                          : [],
                      ),
                    )
                  }
                >
                  {selected.length === available.length
                    ? "Deselect all"
                    : "Select all"}
                </button>
              </div>
              <div className={styles.options}>
                {sections.map(({ name, lines }, i) => (
                  <fieldset key={i}>
                    <legend>{name || "Ingredients"}</legend>
                    {lines.map((line) => (
                      <label key={line.key}>
                        <input
                          type="checkbox"
                          disabled={pending || line.listed}
                          checked={!line.listed && !excluded.has(line.position)}
                          onChange={(event) => {
                            const next = new Set(excluded);
                            if (event.target.checked)
                              next.delete(line.position);
                            else next.add(line.position);
                            setExcluded(next);
                          }}
                        />
                        <span>
                          {line.text}
                          {line.listed && <small>On list</small>}
                        </span>
                      </label>
                    ))}
                  </fieldset>
                ))}
              </div>
              <button
                type="button"
                className="book-action"
                disabled={pending || !selected.length}
                onClick={add}
              >
                Add {selected.length} {selected.length === 1 ? "item" : "items"}
              </button>
            </>
          ))
        )}
        {pending ? (
          <p role="status">Saving…</p>
        ) : (
          <div className={styles.line}>
            <button type="button" onClick={close}>
              {added ? "Done" : "Cancel"}
            </button>
            <Link onClick={close} href="/shopping-list">
              View Shopping List
            </Link>
          </div>
        )}
      </div>
    </Dialog>
  );
}
