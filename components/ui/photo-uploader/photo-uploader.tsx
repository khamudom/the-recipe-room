"use client";

import { useId, useRef, useState } from "react";
import { Camera, ClipboardPaste, ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useImageIntake } from "@/hooks/use-image-intake";
import type { ImageSource } from "@/lib/image-intake";
import styles from "./photo-uploader.module.css";
import { useTranslations } from "next-intl";

interface PhotoUploaderProps {
  image?: string;
  disabled?: boolean;
  onPhoto: (file: File, source: ImageSource) => Promise<void> | void;
  onRemove?: () => Promise<void> | void;
  onBusyChange?: (busy: boolean) => void;
}

/** Single-photo uploader with interchangeable acquisition methods. */
export function PhotoUploader({ image, disabled, onPhoto, onRemove, onBusyChange }: PhotoUploaderProps) {
  const t = useTranslations("PhotoUploader");
  const hintId = useId();
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(false);
  const chooseRef = useRef<HTMLButtonElement>(null);
  const intake = useImageIntake({
    disabled: disabled || removing,
    onFiles: ([file], source) => onPhoto(file, source),
    onError: setError,
    onBusyChange,
    messages: {
      invalidImage: t("errors.invalidImage"),
      singlePhoto: t("errors.singlePhoto"),
      imageTooLarge: t("errors.imageTooLarge"),
      addError: t("errors.addError"),
      clipboardUnavailable: t("errors.clipboardUnavailable"),
      clipboardEmpty: t("errors.clipboardEmpty"),
    },
  });
  const busy = intake.isBusy || removing;
  const blocked = disabled || busy;

  async function removePhoto() {
    if (!onRemove || blocked) return;
    setError("");
    setRemoving(true);
    onBusyChange?.(true);
    try {
      await onRemove();
    } catch {
      setError(t("removeError"));
    } finally {
      setRemoving(false);
      onBusyChange?.(false);
      // The remove control disappears with the preview. Restore focus next paint.
      requestAnimationFrame(() => chooseRef.current?.focus());
    }
  }

  return (
    <div
      className={`${styles.uploader} ${intake.isDragOver ? styles.dragOver : ""}`}
      role="group"
      aria-label={t("recipePhoto")}
      onPaste={intake.onPaste}
      {...intake.dropZoneProps}
    >
      <input hidden ref={intake.fileInputRef} type="file" accept="image/*" disabled={blocked} onChange={intake.onInputChange} />
      <input hidden ref={intake.cameraInputRef} type="file" accept="image/*" capture="environment" disabled={blocked} onChange={intake.onInputChange} />
      <div className={styles.frame}>
        <button
          ref={chooseRef}
          type="button"
          className={styles.choose}
          disabled={blocked}
          aria-label={image ? t("changeFromFiles") : t("addFromFiles")}
          aria-describedby={hintId}
          onClick={intake.chooseFiles}
        >
          {image ? <Image src={image} alt={t("previewAlt")} fill sizes="(max-width:710px) 34vw, 280px" /> : <ImagePlus size={36} aria-hidden="true" />}
          <strong>{intake.isDragOver ? t("dropHere") : image ? t("changePhoto") : t("addPhoto")}</strong>
          {!image && <span id={hintId} className={styles.hint}>{t("chooseHint")}</span>}
        </button>
        {image && (
          <>
            <span id={hintId} className={styles.srOnly}>{t("replaceHint")}</span>
            {onRemove && <button type="button" className={styles.remove} onClick={removePhoto} aria-label={t("removePhoto")} disabled={blocked}><X aria-hidden="true" /></button>}
          </>
        )}
        <div className={styles.actions}>
          <button type="button" onClick={intake.takePhoto} disabled={blocked} aria-label={t("takePhotoLabel")}><Camera size={18} aria-hidden="true" /> {t("camera")}</button>
          <button type="button" onClick={intake.pastePhoto} disabled={blocked} aria-label={t("pastePhotoLabel")} title={t("pasteTitle")}><ClipboardPaste size={18} aria-hidden="true" /> {t("paste")}</button>
        </div>
      </div>
      {busy && <p className={styles.status} role="status">{removing ? t("removing") : t("adding")}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  );
}
