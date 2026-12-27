"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import { ArrowLeft, ClipboardPaste, ImagePlus, Instagram, Sparkles, X } from "lucide-react";
import { Button, Input } from "@khamudom/lumen-ui-react";
import { useImageIntake } from "@/hooks/use-image-intake";
import { prepareCapturedPhoto } from "@/lib/recipe-photo";
import { MAX_INSTAGRAM_SCREENSHOTS } from "@/lib/instagram-screenshots";
import { normalizeInstagramUrl } from "@/lib/instagram-url";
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
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [urlError, setUrlError] = useState("");
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const addScreenshots = async (files: File[]) => {
    if (screenshots.length + files.length > MAX_INSTAGRAM_SCREENSHOTS) {
      setError(t("tooManyScreenshots", { max: MAX_INSTAGRAM_SCREENSHOTS }));
      return;
    }
    const prepared = await Promise.all(files.map(prepareCapturedPhoto));
    setScreenshots((current) => [...current, ...prepared]);
  };
  const intake = useImageIntake({
    multiple: true,
    disabled: importing,
    onFiles: addScreenshots,
    onError: setError,
    messages: {
      invalidImage: t("errors.invalidImage"),
      singlePhoto: t("errors.singlePhoto"),
      imageTooLarge: t("errors.imageTooLarge"),
      addError: t("errors.addError"),
      clipboardUnavailable: t("errors.clipboardUnavailable"),
      clipboardEmpty: t("errors.clipboardEmpty"),
    },
  });
  const isBusy = importing || intake.isBusy;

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
    if (!screenshots.length) {
      setError(t("screenshotError"));
      document.getElementById("instagram-screenshots")?.focus();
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
        body: JSON.stringify({ instagramUrl: url, screenshots }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.recipe) {
        throw new Error(response.status === 422 ? t("noRecipeError") : t("importError"));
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
          disabled={isBusy}
          helperText={t("linkHelp")}
        />
        <div
          id="instagram-screenshots"
          className={`${styles.screenshotPicker} ${intake.isDragOver ? styles.dragOver : ""}`}
          role="group"
          aria-label={t("screenshotsLabel")}
          tabIndex={0}
          onPaste={intake.onPaste}
          {...intake.dropZoneProps}
        >
          <input
            ref={intake.fileInputRef}
            type="file"
            accept="image/*"
            multiple
            disabled={isBusy}
            onChange={intake.onInputChange}
            className={styles.hiddenInput}
          />
          <div className={styles.screenshotHeading}>
            <strong>{t("screenshotsLabel")}</strong>
            <span>{t("screenshotsHelp", { max: MAX_INSTAGRAM_SCREENSHOTS })}</span>
          </div>
          {screenshots.length ? (
            <div className={styles.screenshotGrid}>
              {screenshots.map((screenshot, index) => (
                <div className={styles.screenshotPreview} key={`${index}-${screenshot.length}`}>
                  <Image src={screenshot} alt={t("screenshotAlt", { number: index + 1 })} fill sizes="160px" />
                  <button
                    type="button"
                    aria-label={t("removeScreenshot", { number: index + 1 })}
                    onClick={() => {
                      setScreenshots((current) => current.filter((_, itemIndex) => itemIndex !== index));
                      setError("");
                    }}
                    disabled={isBusy}
                  >
                    <X aria-hidden="true" />
                  </button>
                  <span>{index + 1}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.screenshotEmpty}>
              <ImagePlus aria-hidden="true" />
              <span>{t("dropScreenshots")}</span>
            </div>
          )}
          <div className={styles.screenshotActions}>
            <Button
              type="button"
              onClick={intake.chooseFiles}
              disabled={isBusy || screenshots.length >= MAX_INSTAGRAM_SCREENSHOTS}
              icon={<ImagePlus aria-hidden="true" />}
            >
              {screenshots.length ? t("addMore") : t("chooseScreenshots")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={intake.pastePhoto}
              disabled={isBusy || screenshots.length >= MAX_INSTAGRAM_SCREENSHOTS}
              icon={<ClipboardPaste aria-hidden="true" />}
            >
              {t("pasteScreenshot")}
            </Button>
          </div>
        </div>
        <p className={styles.info}>{t("privacyInfo")}</p>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <Button type="button" variant="outline" onClick={onCancel} disabled={isBusy}>{t("cancel")}</Button>
          <Button type="submit" disabled={isBusy} loading={importing} icon={!importing ? <Sparkles aria-hidden="true" /> : undefined}>
            {importing ? t("importing") : t("importRecipe")}
          </Button>
        </div>
        <div role="status" className={styles.status}>{importing ? t("organizing") : ""}</div>
      </form>
    </section>
  );
}
