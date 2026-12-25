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
import styles from "./admin.module.css";

export default function AdminPage() {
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
        setMessage(`${title} was deleted from the public catalog.`);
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
              <h1 id="admin-title">Admin</h1>
              <p>Manage the recipes everyone can see.</p>
            </div>
            <Link href="/admin/add" className="book-action"><Plus aria-hidden="true" size={20} /> Add Public Recipe</Link>
          </header>
          <div className={styles.filters}>
            <form role="search" onSubmit={(event) => { event.preventDefault(); setTerm(input.trim().slice(0, 120)); setPage(1); }}>
              <label htmlFor="public-recipe-search">Search public recipes</label>
              <div className={styles.search}>
                <input id="public-recipe-search" type="search" value={input} maxLength={120} onChange={(event) => {
                  setInput(event.target.value);
                  if (!event.target.value) { setTerm(""); setPage(1); }
                }} placeholder="Recipe title…" />
                <button type="submit" aria-label="Search"><Search size={20} aria-hidden="true" /></button>
              </div>
            </form>
            <label>
              Category
              <select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
                <option value="">All categories</option>
                {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              Placement
              <select value={featured ? "featured" : "all"} onChange={(event) => { setFeatured(event.target.value === "featured"); setPage(1); }}>
                <option value="all">All public recipes</option>
                <option value="featured">Featured only</option>
              </select>
            </label>
          </div>
          <div className={styles.resultsHeader}>
            <h2 ref={resultsRef} tabIndex={-1}>Public recipes</h2>
            <p role="status">{recipes.isPending ? "Loading…" : recipes.isError ? "Unavailable" : `${count} ${count === 1 ? "recipe" : "recipes"}`}</p>
          </div>
          {message && <p role="status" className={styles.message}>{message}</p>}
          {recipes.isPending ? (
            <LoadingSkeleton variant="admin" label="Loading public recipes…" />
          ) : recipes.isError ? (
            <div className="book-panel">
              <p role="alert">Couldn’t load the public catalog.</p>
              <button className="book-action" onClick={() => void recipes.refetch()}>Try Again</button>
            </div>
          ) : !recipes.data?.items.length ? (
            <div className={styles.empty}>
              <Sprig />
              <p>{term || category || featured ? "No public recipes match your filters." : "There are no public recipes yet."}</p>
              {term || category || featured ? <button type="button" className="book-action" onClick={resetFilters}>Clear filters</button> : <Link className="book-action" href="/admin/add">Add Public Recipe</Link>}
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
                    <p>{recipe.category}</p>
                    <div className={styles.tags}>
                      <span><Globe size={14} aria-hidden="true" /> Public</span>
                      {recipe.featured && <span className={styles.featured}><Star size={14} aria-hidden="true" /> Featured{recipe.featuredOrder ? ` · ${recipe.featuredOrder}` : ""}</span>}
                      {recipe.hiddenByMe && <span><EyeOff size={14} aria-hidden="true" /> Hidden in My Recipes</span>}
                    </div>
                  </div>
                  <div className={styles.actions}>
                    {!recipe.hiddenByMe && <Link href={`/recipe/${recipe.slug}`} aria-label={`View ${recipe.title}`}>View</Link>}
                    <Link href={`/admin/${recipe.id}/edit`} aria-label={`Edit ${recipe.title}`}><Pencil size={17} aria-hidden="true" /> Edit</Link>
                    <button type="button" aria-label={`Delete ${recipe.title} for everyone`} disabled={remove.isPending} onClick={() => {
                      remove.reset();
                      setToDelete(recipe);
                      setMessage("");
                    }}>
                      <Trash2 size={17} aria-hidden="true" /> Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <nav className={styles.pagination} aria-label="Public recipe pages">
              <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => goTo(page - 1)}><ChevronLeft aria-hidden="true" /></button>
              <span>Page {page} of {pages}</span>
              <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => goTo(page + 1)}><ChevronRight aria-hidden="true" /></button>
            </nav>
          )}
        </section>
      </div>
      <Dialog open={!!toDelete} heading="Delete public recipe?" onOpenChange={(open) => {
        if (!open && !remove.isPending) setToDelete(null);
      }}>
        <p><strong>{toDelete?.title}</strong> will be permanently removed for everyone, including guests and registered users. This also removes favorites, collection entries, reviews, and cooking history linked to this recipe. This cannot be undone.</p>
        {remove.isError && <p role="alert">Couldn’t delete this recipe. Please try again.</p>}
        <div className={styles.dialogActions}>
          <Button variant="outline" disabled={remove.isPending} onClick={() => setToDelete(null)}>Cancel</Button>
          <Button variant="destructive" disabled={remove.isPending} onClick={confirmDelete}>{remove.isPending ? "Deleting…" : "Delete for Everyone"}</Button>
        </div>
      </Dialog>
    </div>
  );
}
