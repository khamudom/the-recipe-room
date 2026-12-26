/** Image selection shared by native file pickers, drag-and-drop and clipboard. */
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export type ImageSource = "file" | "camera" | "drop" | "clipboard";

export interface ImageValidationMessages {
  invalidImage: string;
  singlePhoto: string;
  imageTooLarge: string;
}

const englishValidationMessages: ImageValidationMessages = {
  invalidImage: "Choose a valid image file.",
  singlePhoto: "Choose one photo at a time.",
  imageTooLarge: "Each image must be 20 MB or smaller.",
};

export function validateImageSelection(
  files: readonly File[],
  multiple: boolean,
  messages: ImageValidationMessages = englishValidationMessages,
): string | null {
  if (!files.length || files.some((file) => !file.type.startsWith("image/") || !file.size)) {
    return messages.invalidImage;
  }
  if (!multiple && files.length > 1) return messages.singlePhoto;
  if (files.some((file) => file.size > MAX_IMAGE_BYTES)) return messages.imageTooLarge;
  return null;
}

/** Prefer actual files; some browsers expose pasted images only through items. */
export function imageFilesFromClipboard(data: Pick<DataTransfer, "files" | "items">): File[] {
  const files = Array.from(data.files).filter((file) => file.type.startsWith("image/"));
  if (files.length) return files;
  return Array.from(data.items).flatMap((item) => {
    if (item.kind !== "file" || !item.type.startsWith("image/")) return [];
    const file = item.getAsFile();
    return file ? [file] : [];
  });
}

/** Read one image representation per clipboard item, without reading text/HTML. */
export async function readClipboardImages(clipboard: Pick<Clipboard, "read">): Promise<File[]> {
  const items = await clipboard.read();
  const files: File[] = [];
  for (const item of items) {
    const type = ["image/png", "image/jpeg", "image/webp", "image/gif"].find((candidate) => item.types.includes(candidate))
      ?? item.types.find((candidate) => candidate.startsWith("image/"));
    if (!type) continue;
    const blob = await item.getType(type);
    const extension = type === "image/jpeg" ? "jpg" : type.split("/")[1].replace(/[^a-z0-9]/gi, "") || "image";
    files.push(new File([blob], `clipboard-${files.length + 1}.${extension}`, { type }));
  }
  return files;
}
