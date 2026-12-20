"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, Instagram, Sparkles } from "lucide-react";
import { Button, Input, Textarea } from "@khamudom/lumen-ui-react";
import { MAX_INSTAGRAM_CAPTION_LENGTH, normalizeInstagramUrl } from "@/lib/instagram-url";
import type { AIRecipeAnalysisResult } from "@/types/recipe";
import styles from "../recipe-importer/importer.module.css";

interface InstagramRecipeImporterProps {
  onImportComplete: (recipe: AIRecipeAnalysisResult) => void;
  onCancel: () => void;
}

export function InstagramRecipeImporter({ onImportComplete, onCancel }: InstagramRecipeImporterProps) {
  const [instagramUrl, setInstagramUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [urlError, setUrlError] = useState("");
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
    return () => requestRef.current?.abort();
  }, []);

  async function importRecipe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestRef.current) return;
    const url = normalizeInstagramUrl(instagramUrl);
    if (!url) {
      setUrlError("Enter an Instagram post or Reel link.");
      document.getElementById("instagram-import-url")?.focus();
      return;
    }
    if (!caption.trim()) {
      setError("Paste the recipe caption before importing.");
      document.getElementById("instagram-import-caption")?.focus();
      return;
    }

    const controller = new AbortController();
    requestRef.current = controller;
    setError("");
    setImporting(true);
    try {
      const response = await fetch("/api/import-instagram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instagramUrl: url, caption: caption.trim() }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.recipe) {
        throw new Error(data?.error || "Couldn’t import this recipe. Please try again.");
      }
      if (!controller.signal.aborted) onImportComplete(data.recipe);
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : "Couldn’t import this recipe. Please try again.");
      }
    } finally {
      requestRef.current = null;
      if (!controller.signal.aborted) setImporting(false);
    }
  }

  return (
    <section className={styles.container} aria-labelledby="instagram-import-title">
      <div className={styles.header}>
        <Button type="button" variant="outline" onClick={onCancel} icon={<ArrowLeft aria-hidden="true" />} aria-label="Back to recipe editor" />
        <h1 id="instagram-import-title" ref={headingRef} tabIndex={-1}>
          <Instagram aria-hidden="true" /> Import from Instagram
        </h1>
      </div>
      <form className={`book-panel ${styles.form}`} onSubmit={importRecipe}>
        <p>Copy the link and caption from an Instagram post or Reel. Chef Milo will fill in your recipe for you to review, replacing your current recipe entries.</p>
        <Input
          id="instagram-import-url"
          label="Instagram post or Reel link"
          type="url"
          placeholder="https://www.instagram.com/reel/…"
          value={instagramUrl}
          onChange={(event) => { setInstagramUrl(event.target.value); setUrlError(""); }}
          error={urlError || undefined}
          maxLength={2048}
          required
          disabled={importing}
          helperText="The link will be saved with your recipe so you can return to the original post."
        />
        <Textarea
          id="instagram-import-caption"
          label="Recipe caption"
          placeholder="Paste the ingredients and instructions from the post here…"
          value={caption}
          onChange={(event) => { setCaption(event.target.value); setError(""); }}
          rows={12}
          maxLength={MAX_INSTAGRAM_CAPTION_LENGTH}
          required
          disabled={importing}
          helperText="Include the full text, including any ingredient groups and directions."
        />
        <p className={styles.info}>Chef Milo reads the pasted text, not the post or video itself. You can add any details the caption is missing before saving.</p>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={importing} loading={importing} icon={!importing ? <Sparkles aria-hidden="true" /> : undefined}>
            {importing ? "Importing recipe…" : "Import Recipe"}
          </Button>
        </div>
        <div role="status" className={styles.status}>{importing ? "Chef Milo is organizing your recipe…" : ""}</div>
      </form>
    </section>
  );
}
