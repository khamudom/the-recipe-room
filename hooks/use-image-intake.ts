"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, ClipboardEvent, DragEvent } from "react";
import { imageFilesFromClipboard, readClipboardImages, validateImageSelection } from "@/lib/image-intake";
import type { ImageSource, ImageValidationMessages } from "@/lib/image-intake";

interface ImageIntakeMessages extends ImageValidationMessages {
  addError: string;
  clipboardUnavailable: string;
  clipboardEmpty: string;
}

const englishMessages: ImageIntakeMessages = {
  invalidImage: "Choose a valid image file.",
  singlePhoto: "Choose one photo at a time.",
  imageTooLarge: "Each image must be 20 MB or smaller.",
  addError: "Could not add the image. Please try again.",
  clipboardUnavailable: "Clipboard access is unavailable. Focus the photo area and press Ctrl+V or ⌘V instead.",
  clipboardEmpty: "No image found on the clipboard. Copy a photo or screenshot first.",
};

interface ImageIntakeOptions {
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: File[], source: ImageSource) => void | Promise<void>;
  onError: (message: string) => void;
  onBusyChange?: (busy: boolean) => void;
  messages?: ImageIntakeMessages;
}

/** The view owns the preview and upload; this hook owns accessible image intake. */
export function useImageIntake({ multiple = false, disabled = false, onFiles, onError, onBusyChange, messages = englishMessages }: ImageIntakeOptions) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const pendingRef = useRef(false);
  const mountedRef = useRef(true);
  const dragDepth = useRef(0);
  const [isBusy, setIsBusy] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  async function acceptFiles(loadFiles: () => File[] | Promise<File[]>, source: ImageSource) {
    if (disabled || pendingRef.current) return;
    pendingRef.current = true;
    setIsBusy(true);
    onBusyChange?.(true);
    onError("");
    try {
      const files = await loadFiles();
      if (!mountedRef.current) return;
      const error = validateImageSelection(files, multiple, messages);
      if (error) {
        onError(error);
        return;
      }
      await onFiles(files, source);
    } catch (error) {
      if (mountedRef.current) {
        const message =
          error instanceof Error &&
          (error.message === messages.clipboardUnavailable ||
            error.message === messages.clipboardEmpty)
            ? error.message
            : messages.addError;
        onError(message);
      }
    } finally {
      pendingRef.current = false;
      if (mountedRef.current) {
        setIsBusy(false);
        onBusyChange?.(false);
      }
    }
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    const source = event.currentTarget === cameraInputRef.current ? "camera" : "file";
    event.currentTarget.value = "";
    if (files.length) void acceptFiles(() => files, source);
  }

  function chooseFiles() {
    if (!disabled && !pendingRef.current) fileInputRef.current?.click();
  }

  function takePhoto() {
    if (!disabled && !pendingRef.current) cameraInputRef.current?.click();
  }

  function pastePhoto() {
    void acceptFiles(async () => {
      let files: File[];
      try {
        if (!navigator.clipboard?.read) throw new Error("Unavailable");
        files = await readClipboardImages(navigator.clipboard);
      } catch {
        throw new Error(messages.clipboardUnavailable);
      }
      if (!files.length) throw new Error(messages.clipboardEmpty);
      return files;
    }, "clipboard");
  }

  function onPaste(event: ClipboardEvent<HTMLElement>) {
    if (disabled || pendingRef.current) return;
    const files = imageFilesFromClipboard(event.clipboardData);
    if (!files.length) return; // Never interfere with normal text paste.
    event.preventDefault();
    event.stopPropagation();
    void acceptFiles(() => files, "clipboard");
  }

  function onDragEnter(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepth.current++;
    if (!disabled && !pendingRef.current) setIsDragOver(true);
  }
  function onDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = disabled || pendingRef.current ? "none" : "copy";
  }
  function onDragLeave(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (!dragDepth.current) setIsDragOver(false);
  }
  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepth.current = 0;
    setIsDragOver(false);
    const files = Array.from(event.dataTransfer.files);
    void acceptFiles(() => files, "drop");
  }

  return {
    fileInputRef, cameraInputRef, onInputChange, chooseFiles, takePhoto, pastePhoto,
    isBusy, isDragOver: isDragOver && !disabled && !isBusy,
    dropZoneProps: { onDragEnter, onDragOver, onDragLeave, onDrop }, onPaste,
  };
}
