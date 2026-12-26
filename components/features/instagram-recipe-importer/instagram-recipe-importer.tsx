"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, Instagram, Sparkles } from "lucide-react";
import { Button, Input, Textarea } from "@khamudom/lumen-ui-react";
import { MAX_INSTAGRAM_CAPTION_LENGTH, normalizeInstagramUrl } from "@/lib/instagram-url";
import type { AIRecipeAnalysisResult } from "@/types/recipe";
import styles from "../recipe-importer/importer.module.css";
import { useTranslations } from "next-intl";

interface InstagramRecipeImporterProps {
  onImportComplete: (recipe: AIRecipeAnalysisResult) => void;
  onCancel: () => void;
}

export function InstagramRecipeImporter({ onImportComplete, onCancel }: InstagramRecipeImporterProps) {
  const t = useTranslations("InstagramImporter");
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
      setUrlError(t("urlError"));
      document.getElementById("instagram-import-url")?.focus();
      return;
    }
    if (!caption.trim()) {
      setError(t("captionError"));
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
        throw new Error(t("importError"));
      }
      if (!controller.signal.aborted) onImportComplete(data.recipe);
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : t("importError"));
      }
    } finally {
      requestRef.current = null;
      if (!controller.signal.aborted) setImporting(false);
    }
  }

  return (
    <section className={styles.container} aria-labelledby="instagram-import-title">
      <div className={styles.header}>
        <Button type="button" variant="outline" onClick={onCancel} icon={<ArrowLeft aria-hidden="true" />} aria-label={t("backToEditor")} />
        <h1 id="instagram-import-title" ref={headingRef} tabIndex={-1}>
          <Instagram aria-hidden="true" /> {t("title")}
        </h1>
      </div>
      <form className={`book-panel ${styles.form}`} onSubmit={importRecipe}>
        <p>{t("description")}</p>
        <Input
          id="instagram-import-url"
          label={t("linkLabel")}
          type="url"
          placeholder="https://www.instagram.com/reel/…"
          value={instagramUrl}
          onChange={(event) => { setInstagramUrl(event.target.value); setUrlError(""); }}
          error={urlError || undefined}
          maxLength={2048}
          required
          disabled={importing}
          helperText={t("linkHelp")}
        />
        <Textarea
          id="instagram-import-caption"
          label={t("captionLabel")}
          placeholder={t("captionPlaceholder")}
          value={caption}
          onChange={(event) => { setCaption(event.target.value); setError(""); }}
          rows={12}
          maxLength={MAX_INSTAGRAM_CAPTION_LENGTH}
          required
          disabled={importing}
          helperText={t("captionHelp")}
        />
        <p className={styles.info}>{t("privacyInfo")}</p>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <Button type="button" variant="outline" onClick={onCancel}>{t("cancel")}</Button>
          <Button type="submit" disabled={importing} loading={importing} icon={!importing ? <Sparkles aria-hidden="true" /> : undefined}>
            {importing ? t("importing") : t("importRecipe")}
          </Button>
        </div>
        <div role="status" className={styles.status}>{importing ? t("organizing") : ""}</div>
      </form>
    </section>
  );
}
