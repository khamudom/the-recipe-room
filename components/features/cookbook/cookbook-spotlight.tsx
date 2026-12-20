"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Ellipsis, BookOpenText, RotateCcw, Shuffle } from "lucide-react";
import {
  Dialog, Menu, MenuItem, MenuLabel, MenuTrigger, Popover, PopoverContent,
} from "@khamudom/lumen-ui-react";
import type { RecipeSummary } from "@/types/recipe";
import type { SpotlightChange } from "@/lib/cookbook-spotlight";
import { useCookbookSpotlightChange, useSpotlightRecipes } from "@/hooks/use-cookbook-spotlight";
import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { CoverStory, RecipePhoto } from "./recipe-shelf";
import styles from "./cookbook-spotlight.module.css";

interface PickerProps {
  owner: string;
  currentId?: string;
  saving: boolean;
  error: string;
  choose: (recipeId: string) => void;
}

function SpotlightPicker({ owner, currentId, saving, error, choose }: PickerProps) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const searchId = useId();
  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 220);
    return () => window.clearTimeout(timer);
  }, [search]);
  const recipes = useSpotlightRecipes(owner, term, true);
  const items = recipes.data?.pages.flatMap((page) => page.items) ?? [];
  const searching = search.trim() !== term;
  const loading = searching || recipes.isPending;
  return (
    <div className={styles.picker}>
      <label className={styles.searchLabel} htmlFor={searchId}>Search your cookbook</label>
      <input
        ref={input}
        id={searchId}
        type="search"
        placeholder="Search recipes or ingredients…"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        disabled={saving}
        maxLength={160}
      />
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {saving && <p role="status" className={styles.feedback}>Saving your spotlight…</p>}
      {loading ? (
        <LoadingSpinner label="Finding recipes…" />
      ) : recipes.isError && !items.length ? (
        <button type="button" className="book-action" onClick={() => recipes.refetch()}>Retry loading recipes</button>
      ) : !items.length ? (
        <p role="status">{term ? "No recipes match your search." : "Add a recipe to your cookbook first."}</p>
      ) : (
        <>
          <p className="sr-only" role="status">{recipes.data?.pages[0]?.count ?? items.length} recipes found</p>
          <ul className={styles.grid}>
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={styles.choice}
                  disabled={saving}
                  aria-label={item.title + (item.id === currentId ? ", current spotlight" : "")}
                  aria-current={item.id === currentId ? "true" : undefined}
                  onClick={() => choose(item.id)}
                >
                  <span className={styles.thumbnail}>
                    <RecipePhoto key={item.image} src={item.image} />
                    {item.id === currentId && <span className={styles.current}><Check size={18} aria-hidden="true" /></span>}
                  </span>
                  <span className={styles.title}>{item.title}</span>
                </button>
              </li>
            ))}
          </ul>
          {recipes.isFetchNextPageError ? (
            <button type="button" className="book-action" onClick={() => recipes.fetchNextPage()} disabled={saving}>Retry loading more recipes</button>
          ) : recipes.hasNextPage && (
            <button type="button" className="book-action" onClick={() => recipes.fetchNextPage()} disabled={saving || recipes.isFetchingNextPage}>
              {recipes.isFetchingNextPage ? "Loading more…" : "More recipes"}
            </button>
          )}
        </>
      )}
    </div>
  );
}

interface CookbookSpotlightProps {
  owner: string;
  recipe: RecipeSummary;
  add: string;
  pinned?: RecipeSummary | null;
  count?: number | null;
  loadFailed: boolean;
  retry: () => void;
}

export function CookbookSpotlight({ owner, recipe, add, pinned, count, loadFailed, retry }: CookbookSpotlightProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const savingRef = useRef(false);
  const change = useCookbookSpotlightChange(owner);
  const saving = change.isPending;

  async function save(action: SpotlightChange) {
    if (savingRef.current) return;
    savingRef.current = true;
    setMenuOpen(false);
    setError("");
    setNotice("");
    setStatus("Saving your spotlight…");
    try {
      const result = await change.mutateAsync(action);
      if (result.kind === "no-alternative") {
        setNotice("Add another recipe to use Surprise me.");
        setStatus("");
        return;
      }
      setStatus(result.kind === "automatic" ? "Automatic spotlight restored." : result.recipe.title + " is your spotlight.");
      setPickerOpen(false);
    } catch {
      setError("Couldn’t save your spotlight. Please try again.");
      setStatus("");
    } finally {
      savingRef.current = false;
    }
  }

  function openPicker() {
    setError("");
    setNotice("");
    setMenuOpen(false);
    setPickerOpen(true);
  }

  return (
    <div className={styles.cover}>
      <div className={styles.card}>
        <CoverStory recipe={recipe} personal add={add} />
        <Popover className={styles.options} open={menuOpen} onOpenChange={setMenuOpen}>
          <MenuTrigger
            ref={trigger}
            className={styles.trigger}
            aria-label="Spotlight options"
            aria-busy={saving || undefined}
          >
            <Ellipsis size={24} aria-hidden="true" />
          </MenuTrigger>
          <PopoverContent align="end" className={styles.popover}>
            <Menu aria-label="Spotlight options" className={styles.menu}>
              <MenuItem disabled={saving} closeOnSelect={false} onClick={openPicker}>
                <BookOpenText size={20} aria-hidden="true" /> Choose a recipe
              </MenuItem>
              <MenuItem disabled={saving || count === 1} onClick={() => void save({ kind: "surprise", currentId: recipe.id })}>
                <Shuffle size={20} aria-hidden="true" /> Surprise me
              </MenuItem>
              <MenuItem disabled={saving || (!pinned && !loadFailed)} onClick={() => void save({ kind: "automatic" })}>
                <RotateCcw size={20} aria-hidden="true" /> Reset to automatic
              </MenuItem>
              {loadFailed && (
                <>
                  <MenuLabel className={styles.loadError}>Couldn’t load your saved spotlight.</MenuLabel>
                  <MenuItem disabled={saving} onClick={retry} aria-label="Try again loading your saved spotlight">
                    <RotateCcw size={20} aria-hidden="true" /> Try again
                  </MenuItem>
                </>
              )}
            </Menu>
          </PopoverContent>
        </Popover>
      </div>
      {error && !pickerOpen && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.feedback} role="status">{notice}</p>}
      <span className={saving && !pickerOpen ? styles.feedback : "sr-only"} role="status">{status}</span>
      <Dialog
        open={pickerOpen}
        onOpenChange={(open) => { setPickerOpen(open); if (!open && !savingRef.current) setError(""); }}
        heading="Choose your spotlight"
        description="Pick a recipe to display on your home page."
        className={styles.dialog}
        returnFocusRef={trigger}
      >
        {pickerOpen && <SpotlightPicker owner={owner} currentId={recipe.id} saving={saving} error={error} choose={(recipeId) => void save({ kind: "choose", recipeId })} />}
      </Dialog>
    </div>
  );
}
