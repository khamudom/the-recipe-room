export const MAX_INSTAGRAM_SCREENSHOTS = 3;
export const MAX_INSTAGRAM_SCREENSHOT_DATA_LENGTH = 1_200_000;

const IMAGE_DATA_URL = /^data:image\/(?:gif|jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

/** Accept bounded inline images only; the server must never fetch image URLs. */
export function isValidInstagramScreenshots(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_INSTAGRAM_SCREENSHOTS &&
    value.every(
      (image) =>
        typeof image === "string" &&
        image.length <= MAX_INSTAGRAM_SCREENSHOT_DATA_LENGTH &&
        IMAGE_DATA_URL.test(image),
    )
  );
}
