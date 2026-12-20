"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, Globe, Sparkles } from "lucide-react";
import { Button, Input, Textarea } from "@khamudom/lumen-ui-react";
import type { AIRecipeAnalysisResult } from "@/types/recipe";
import { MAX_RECIPE_TEXT_LENGTH, MAX_RECIPE_URL_LENGTH, normalizeRecipeWebsiteUrl } from "@/lib/recipe-website-url";
import styles from "../recipe-importer/importer.module.css";

interface URLRecipeExtractorProps {
  onExtractionComplete: (recipe: AIRecipeAnalysisResult) => void;
  onCancel: () => void;
}

export function URLRecipeExtractor({ onExtractionComplete, onCancel }: URLRecipeExtractorProps) {
  const [url, setUrl] = useState("");
  const [recipeText, setRecipeText] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const [importing, setImporting] = useState(false);
  const [urlError, setUrlError] = useState("");
  const [error, setError] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const focusPasteRef = useRef(false);

  useEffect(() => {
    headingRef.current?.focus();
    return () => requestRef.current?.abort();
  }, []);
  useEffect(() => {
    if (showPaste && !importing && focusPasteRef.current) {
      document.getElementById("website-recipe-text")?.focus();
      focusPasteRef.current = false;
    }
  }, [showPaste, importing]);

  async function importRecipe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestRef.current) return;
    const normalized = normalizeRecipeWebsiteUrl(url);
    if (!normalized) {
      setUrlError("Enter a valid public HTTPS recipe link.");
      document.getElementById("website-recipe-url")?.focus();
      return;
    }
    if (showPaste && !recipeText.trim()) {
      setError("Paste the recipe text to continue.");
      document.getElementById("website-recipe-text")?.focus();
      return;
    }
    const controller = new AbortController();
    requestRef.current = controller;
    setError("");
    setImporting(true);
    try {
      const response = await fetch("/api/extract-recipe-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: normalized, ...(showPaste ? { recipeText: recipeText.trim() } : {}) }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!response.ok || !data?.recipe) {
        if (data?.canPaste && !showPaste) {
          focusPasteRef.current = true;
          setShowPaste(true);
        }
        throw new Error(data?.error || "Couldn’t import this recipe. Please try again.");
      }
      onExtractionComplete(data.recipe);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Couldn’t import this recipe. Please try again.");
    } finally {
      requestRef.current = null;
      if (!controller.signal.aborted) setImporting(false);
    }
  }

  return (
    <section className={styles.container} aria-labelledby="website-import-title">
      <div className={styles.header}>
        <Button type="button" variant="outline" onClick={onCancel} icon={<ArrowLeft aria-hidden="true" />} aria-label="Back to recipe editor" />
        <h1 id="website-import-title" ref={headingRef} tabIndex={-1}>
          <Globe aria-hidden="true" /> Import from a Website
        </h1>
      </div>
      <form className={`book-panel ${styles.form}`} onSubmit={importRecipe}>
        <p>Paste a link to a recipe. We’ll fill in the ingredients, instructions, and other available details for you to review, replacing your current recipe entries.</p>
        <Input
          id="website-recipe-url"
          label="Recipe website link"
          type="url"
          placeholder="https://example.com/recipes/lasagna"
          value={url}
          onChange={(event) => { setUrl(event.target.value); setUrlError(""); setError(""); }}
          error={urlError || undefined}
          maxLength={MAX_RECIPE_URL_LENGTH}
          required
          disabled={importing}
          helperText="The original website link is saved with your recipe."
        />
        {error && <p className={styles.error} role="alert">{error}</p>}
        {showPaste ? (
          <Textarea
            id="website-recipe-text"
            label="Recipe text"
            placeholder="Paste the recipe, including any chef notes or nutrition facts…"
            value={recipeText}
            onChange={(event) => { setRecipeText(event.target.value); setError(""); }}
            rows={12}
            required
            maxLength={MAX_RECIPE_TEXT_LENGTH}
            disabled={importing}
            helperText="Chef Milo will use the text you provide instead of visiting the website."
          />
        ) : (
          <p className={styles.info}>Some websites restrict automated imports. For those sites, you can paste the recipe text instead.</p>
        )}
        <Button className={styles.textAction} type="button" variant="ghost" disabled={importing} aria-expanded={showPaste} onClick={() => {
          setError("");
          if (!showPaste) focusPasteRef.current = true;
          setShowPaste(!showPaste);
        }}>{showPaste ? "Try the website link instead" : "Paste recipe text instead"}</Button>
        <div className={styles.actions}>
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={importing} loading={importing} icon={!importing ? <Sparkles aria-hidden="true" /> : undefined}>
            {importing ? "Importing recipe…" : "Import Recipe"}
          </Button>
        </div>
        <div role="status" className={styles.status}>{importing ? "Reading recipe details…" : ""}</div>
      </form>
    </section>
  );
}
