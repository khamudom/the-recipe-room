"use client";

import { useId, useRef, useState } from "react";
import { Camera, ClipboardPaste, ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useImageIntake } from "@/hooks/use-image-intake";
import type { ImageSource } from "@/lib/image-intake";
import styles from "./photo-uploader.module.css";

interface PhotoUploaderProps {
  image?: string;
  disabled?: boolean;
  onPhoto: (file: File, source: ImageSource) => Promise<void> | void;
  onRemove?: () => Promise<void> | void;
  onBusyChange?: (busy: boolean) => void;
}

/** Single-photo uploader with interchangeable acquisition methods. */
export function PhotoUploader({ image, disabled, onPhoto, onRemove, onBusyChange }: PhotoUploaderProps) {
  const hintId = useId();
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(false);
  const chooseRef = useRef<HTMLButtonElement>(null);
  const intake = useImageIntake({
    disabled: disabled || removing,
    onFiles: ([file], source) => onPhoto(file, source),
    onError: setError,
    onBusyChange,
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
      setError("Could not remove the photo. Please try again.");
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
      aria-label="Recipe photo"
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
          aria-label={image ? "Change photo from files" : "Add a photo from files"}
          aria-describedby={hintId}
          onClick={intake.chooseFiles}
        >
          {image ? <Image src={image} alt="Recipe preview" fill sizes="(max-width:710px) 34vw, 280px" /> : <ImagePlus size={36} aria-hidden="true" />}
          <strong>{intake.isDragOver ? "Drop photo here" : image ? "Change Photo" : "Add a Photo"}</strong>
          {!image && <span id={hintId} className={styles.hint}>Choose a file, drag or paste a photo.</span>}
        </button>
        {image && (
          <>
            <span id={hintId} className={styles.srOnly}>Choose a file, drag or paste a photo to replace it.</span>
            {onRemove && <button type="button" className={styles.remove} onClick={removePhoto} aria-label="Remove photo" disabled={blocked}><X aria-hidden="true" /></button>}
          </>
        )}
        <div className={styles.actions}>
          <button type="button" onClick={intake.takePhoto} disabled={blocked} aria-label="Camera: take a photo"><Camera size={18} aria-hidden="true" /> Camera</button>
          <button type="button" onClick={intake.pastePhoto} disabled={blocked} aria-label="Paste photo from clipboard" title="Paste photo (Ctrl+V or Command+V)"><ClipboardPaste size={18} aria-hidden="true" /> Paste</button>
        </div>
      </div>
      {busy && <p className={styles.status} role="status">{removing ? "Removing photo…" : "Adding photo…"}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  );
}
