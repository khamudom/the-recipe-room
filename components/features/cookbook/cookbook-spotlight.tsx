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
import { useTranslations } from "next-intl";

interface PickerProps {
  owner: string;
  currentId?: string;
  saving: boolean;
  error: string;
  choose: (recipeId: string) => void;
}

function SpotlightPicker({ owner, currentId, saving, error, choose }: PickerProps) {
  const t = useTranslations("CookbookSpotlight");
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
      <label className={styles.searchLabel} htmlFor={searchId}>{t("searchLabel")}</label>
      <input
        ref={input}
        id={searchId}
        type="search"
        placeholder={t("searchPlaceholder")}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        disabled={saving}
        maxLength={160}
      />
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {saving && <p role="status" className={styles.feedback}>{t("saving")}</p>}
      {loading ? (
        <LoadingSpinner label={t("findingRecipes")} />
      ) : recipes.isError && !items.length ? (
        <button type="button" className="book-action" onClick={() => recipes.refetch()}>{t("retryRecipes")}</button>
      ) : !items.length ? (
        <p role="status">{term ? t("noMatches") : t("addFirst")}</p>
      ) : (
        <>
          <p className="sr-only" role="status">{t("recipesFound", { count: recipes.data?.pages[0]?.count ?? items.length })}</p>
          <ul className={styles.grid}>
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={styles.choice}
                  disabled={saving}
                  aria-label={item.id === currentId ? t("currentSpotlight", { title: item.title }) : item.title}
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
            <button type="button" className="book-action" onClick={() => recipes.fetchNextPage()} disabled={saving}>{t("retryMore")}</button>
          ) : recipes.hasNextPage && (
            <button type="button" className="book-action" onClick={() => recipes.fetchNextPage()} disabled={saving || recipes.isFetchingNextPage}>
              {recipes.isFetchingNextPage ? t("loadingMore") : t("moreRecipes")}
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
  const t = useTranslations("CookbookSpotlight");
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
    setStatus(t("saving"));
    try {
      const result = await change.mutateAsync(action);
      if (result.kind === "no-alternative") {
        setNotice(t("addAnother"));
        setStatus("");
        return;
      }
      setStatus(result.kind === "automatic" ? t("automaticRestored") : t("spotlightSaved", { title: result.recipe.title }));
      setPickerOpen(false);
    } catch {
      setError(t("saveError"));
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
            aria-label={t("options")}
            aria-busy={saving || undefined}
          >
            <Ellipsis size={24} aria-hidden="true" />
          </MenuTrigger>
          <PopoverContent align="end" className={styles.popover}>
            <Menu aria-label={t("options")} className={styles.menu}>
              <MenuItem disabled={saving} closeOnSelect={false} onClick={openPicker}>
                <BookOpenText size={20} aria-hidden="true" /> {t("chooseRecipe")}
              </MenuItem>
              <MenuItem disabled={saving || count === 1} onClick={() => void save({ kind: "surprise", currentId: recipe.id })}>
                <Shuffle size={20} aria-hidden="true" /> {t("surpriseMe")}
              </MenuItem>
              <MenuItem disabled={saving || (!pinned && !loadFailed)} onClick={() => void save({ kind: "automatic" })}>
                <RotateCcw size={20} aria-hidden="true" /> {t("resetAutomatic")}
              </MenuItem>
              {loadFailed && (
                <>
                  <MenuLabel className={styles.loadError}>{t("loadSavedError")}</MenuLabel>
                  <MenuItem disabled={saving} onClick={retry} aria-label={t("retrySaved")}>
                    <RotateCcw size={20} aria-hidden="true" /> {t("tryAgain")}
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
        heading={t("chooseSpotlight")}
        description={t("chooseDescription")}
        className={styles.dialog}
        returnFocusRef={trigger}
      >
        {pickerOpen && <SpotlightPicker owner={owner} currentId={recipe.id} saving={saving} error={error} choose={(recipeId) => void save({ kind: "choose", recipeId })} />}
      </Dialog>
    </div>
  );
}
