export const MAX_RECIPE_URL_LENGTH = 2048;
export const MAX_RECIPE_TEXT_LENGTH = 16_000;

/** Canonicalize a public HTTPS website link. This is not a DNS/SSRF check. */
export function normalizeRecipeWebsiteUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > MAX_RECIPE_URL_LENGTH) return null;
  try {
    const url = new URL(value.trim());
    const host = url.hostname;
    if (
      url.protocol !== "https:" || url.username || url.password || url.port ||
      host.length > 253 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host) ||
      /(?:^|\.)(?:localhost|local|internal|invalid|test|onion|home\.arpa)$/.test(host)
    ) return null;

    url.hash = "";
    for (const key of Array.from(url.searchParams.keys())) {
      if (/^utm_/i.test(key) || /^(fbclid|gclid|igsh)$/i.test(key)) {
        url.searchParams.delete(key);
      }
    }
    return url.href.length <= MAX_RECIPE_URL_LENGTH ? url.href : null;
  } catch {
    return null;
  }
}

// These platforms explicitly restrict automated extraction. Do not fetch the
// page or try alternate user agents, proxies, embeds, or authentication.
export function isRestrictedRecipeWebsite(hostname: string): boolean {
  return ["allrecipes.com", "instagram.com", "facebook.com"].some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
  );
}
