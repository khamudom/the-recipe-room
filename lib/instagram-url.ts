/** Accept Instagram post/Reel permalinks and share links, never fetch them. */
export function normalizeInstagramUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;

  try {
    const url = new URL(value.trim());
    if (
      url.protocol !== "https:" ||
      !["instagram.com", "www.instagram.com", "m.instagram.com"].includes(
        url.hostname,
      ) ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }

    const post = url.pathname.match(
      /^\/(?:[A-Za-z0-9_.]{1,30}\/)?(p|reel|tv)\/([A-Za-z0-9_-]{1,100})\/?$/,
    );
    const share = url.pathname.match(
      /^\/(share(?:\/(?:p|reel|tv))?)\/([A-Za-z0-9_-]{1,100})\/?$/,
    );
    const match = share || post;
    if (!match) return null;

    // Strip tracking parameters and fragments. A share URL is retained as a
    // share URL, rather than claiming to know the destination post ID.
    return `https://www.instagram.com/${match[1]}/${match[2]}/`;
  } catch {
    return null;
  }
}

export const MAX_INSTAGRAM_CAPTION_LENGTH = 16_000;
