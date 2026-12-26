"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, EyeOff, Globe, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import { Dialog, Button } from "@khamudom/lumen-ui-react";
import { Chapter } from "@/components/features/cookbook/chapter";
import { Sprig } from "@/components/features/cookbook/masthead";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { useAdminRecipes, useDeleteAdminRecipe } from "@/hooks/use-admin-recipes";
import { ADMIN_PAGE_SIZE, type AdminRecipeCard } from "@/lib/admin-recipes";
import { CATEGORIES } from "@/lib/constants";
import { useTranslations } from "next-intl";
import styles from "./admin.module.css";

export default function AdminPage() {
  const t = useTranslations("Admin");
  const categoryNames = useTranslations("Categories.names");
  const [term, setTerm] = useState("");
  const [input, setInput] = useState("");
  const [category, setCategory] = useState("");
  const [featured, setFeatured] = useState(false);
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<AdminRecipeCard | null>(null);
  const [message, setMessage] = useState("");
  const resultsRef = useRef<HTMLHeadingElement>(null);
  const recipes = useAdminRecipes({ term, category, featured, page });
  const remove = useDeleteAdminRecipe();
  const count = recipes.data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / ADMIN_PAGE_SIZE));

  useEffect(() => {
    if (recipes.data && page > pages) setPage(pages);
  }, [page, pages, recipes.data]);

  function resetFilters() {
    setInput("");
    setTerm("");
    setCategory("");
    setFeatured(false);
    setPage(1);
  }

  function goTo(next: number) {
    setPage(next);
    resultsRef.current?.focus();
  }

  function confirmDelete() {
    if (!toDelete || remove.isPending) return;
    const title = toDelete.title;
    remove.mutate(toDelete.id, {
      onSuccess: () => {
        setToDelete(null);
        setMessage(t("deleted", { title }));
        requestAnimationFrame(() => resultsRef.current?.focus());
      },
    });
  }

  return (
    <div className="book-page">
      <div className="book-width">
        <Chapter />
        <section className={styles.catalog} aria-labelledby="admin-title">
          <header className={styles.header}>
            <div>
              <h1 id="admin-title">{t("title")}</h1>
              <p>{t("description")}</p>
            </div>
            <Link href="/admin/add" className="book-action"><Plus aria-hidden="true" size={20} /> {t("addPublicRecipe")}</Link>
          </header>
          <div className={styles.filters}>
            <form role="search" onSubmit={(event) => { event.preventDefault(); setTerm(input.trim().slice(0, 120)); setPage(1); }}>
              <label htmlFor="public-recipe-search">{t("searchLabel")}</label>
              <div className={styles.search}>
                <input id="public-recipe-search" type="search" value={input} maxLength={120} onChange={(event) => {
                  setInput(event.target.value);
                  if (!event.target.value) { setTerm(""); setPage(1); }
                }} placeholder={t("searchPlaceholder")} />
                <button type="submit" aria-label={t("search")}><Search size={20} aria-hidden="true" /></button>
              </div>
            </form>
            <label>
              {t("category")}
              <select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
                <option value="">{t("allCategories")}</option>
                {CATEGORIES.map((item) => <option key={item} value={item}>{categoryNames(item)}</option>)}
              </select>
            </label>
            <label>
              {t("placement")}
              <select value={featured ? "featured" : "all"} onChange={(event) => { setFeatured(event.target.value === "featured"); setPage(1); }}>
                <option value="all">{t("allPublicRecipes")}</option>
                <option value="featured">{t("featuredOnly")}</option>
              </select>
            </label>
          </div>
          <div className={styles.resultsHeader}>
            <h2 ref={resultsRef} tabIndex={-1}>{t("publicRecipes")}</h2>
            <p role="status">{recipes.isPending ? t("loading") : recipes.isError ? t("unavailable") : t("recipeCount", { count })}</p>
          </div>
          {message && <p role="status" className={styles.message}>{message}</p>}
          {recipes.isPending ? (
            <LoadingSkeleton variant="admin" label={t("loadingRecipes")} />
          ) : recipes.isError ? (
            <div className="book-panel">
              <p role="alert">{t("loadCatalogError")}</p>
              <button className="book-action" onClick={() => void recipes.refetch()}>{t("tryAgain")}</button>
            </div>
          ) : !recipes.data?.items.length ? (
            <div className={styles.empty}>
              <Sprig />
              <p>{term || category || featured ? t("noMatches") : t("noRecipes")}</p>
              {term || category || featured ? <button type="button" className="book-action" onClick={resetFilters}>{t("clearFilters")}</button> : <Link className="book-action" href="/admin/add">{t("addPublicRecipe")}</Link>}
            </div>
          ) : (
            <ul className={styles.list}>
              {recipes.data.items.map((recipe) => (
                <li key={recipe.id} className={styles.item}>
                  <div className={styles.photo}>
                    {recipe.image ? <Image src={recipe.image} alt="" fill sizes="96px" /> : <Sprig />}
                  </div>
                  <div className={styles.info}>
                    <h3>{recipe.title}</h3>
                    <p>{categoryNames(recipe.category)}</p>
                    <div className={styles.tags}>
                      <span><Globe size={14} aria-hidden="true" /> {t("public")}</span>
                      {recipe.featured && <span className={styles.featured}><Star size={14} aria-hidden="true" /> {t("featured")}{recipe.featuredOrder ? ` · ${recipe.featuredOrder}` : ""}</span>}
                      {recipe.hiddenByMe && <span><EyeOff size={14} aria-hidden="true" /> {t("hiddenInMyRecipes")}</span>}
                    </div>
                  </div>
                  <div className={styles.actions}>
                    {!recipe.hiddenByMe && <Link href={`/recipe/${recipe.slug}`} aria-label={t("viewRecipe", { title: recipe.title })}>{t("view")}</Link>}
                    <Link href={`/admin/${recipe.id}/edit`} aria-label={t("editRecipe", { title: recipe.title })}><Pencil size={17} aria-hidden="true" /> {t("edit")}</Link>
                    <button type="button" aria-label={t("deleteRecipe", { title: recipe.title })} disabled={remove.isPending} onClick={() => {
                      remove.reset();
                      setToDelete(recipe);
                      setMessage("");
                    }}>
                      <Trash2 size={17} aria-hidden="true" /> {t("delete")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <nav className={styles.pagination} aria-label={t("pagesLabel")}>
              <button type="button" aria-label={t("previousPage")} disabled={page <= 1} onClick={() => goTo(page - 1)}><ChevronLeft aria-hidden="true" /></button>
              <span>{t("pageStatus", { page, pages })}</span>
              <button type="button" aria-label={t("nextPage")} disabled={page >= pages} onClick={() => goTo(page + 1)}><ChevronRight aria-hidden="true" /></button>
            </nav>
          )}
        </section>
      </div>
      <Dialog open={!!toDelete} heading={t("deleteDialogTitle")} onOpenChange={(open) => {
        if (!open && !remove.isPending) setToDelete(null);
      }}>
        <p>
          {t.rich("deleteDialogBody", {
            title: toDelete?.title ?? "",
            strong: (chunks) => <strong>{chunks}</strong>,
          })}
        </p>
        {remove.isError && <p role="alert">{t("deleteError")}</p>}
        <div className={styles.dialogActions}>
          <Button variant="outline" disabled={remove.isPending} onClick={() => setToDelete(null)}>{t("cancel")}</Button>
          <Button variant="destructive" disabled={remove.isPending} onClick={confirmDelete}>{remove.isPending ? t("deleting") : t("deleteForEveryone")}</Button>
        </div>
      </Dialog>
    </div>
  );
}
