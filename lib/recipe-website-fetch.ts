import { Resolver } from "node:dns/promises";
import { request } from "node:https";
import { isIPv4 } from "node:net";
import { isRestrictedRecipeWebsite, normalizeRecipeWebsiteUrl } from "@/lib/recipe-website-url";

const USER_AGENT = "TheRecipeRoom/1.0";
const MAX_HTML_BYTES = 4 * 1024 * 1024;
const MAX_ROBOTS_BYTES = 512 * 1024;
const REDIRECTS = new Set([301, 302, 303, 307, 308]);

/** Only public IPv4 addresses are supported. Reject special-purpose networks. */
export function isPublicIPv4(address: string): boolean {
  if (!isIPv4(address)) return false;
  const [a, b, c] = address.split(".").map(Number);
  return !(
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 0 || b === 168 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
}

interface RobotsRule { allow: boolean; path: string }
interface RobotsGroup { agents: string[]; rules: RobotsRule[] }

// Normalize percent-encoded unreserved characters for robots comparisons.
function robotsPath(path: string) {
  return path.replace(/%([0-9a-f]{2})/gi, (match, hex: string) => {
    const character = String.fromCharCode(parseInt(hex, 16));
    return /^[A-Za-z0-9._~-]$/.test(character) ? character : match.toUpperCase();
  });
}

// A wildcard matcher that avoids executing regexes supplied by a website.
function matchesRobotsPath(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith("$");
  const parts = (anchored ? pattern.slice(0, -1) : pattern).split("*");
  if (!path.startsWith(parts[0])) return false;
  if (parts.length === 1) return !anchored || path === parts[0];
  let offset = parts[0].length;
  const stop = anchored ? parts.length - 1 : parts.length;
  for (let index = 1; index < stop; index++) {
    const found = path.indexOf(parts[index], offset);
    if (found === -1) return false;
    offset = found + parts[index].length;
  }
  const last = parts[parts.length - 1];
  return !anchored || (path.endsWith(last) && path.length - last.length >= offset);
}

/** Respect the applicable robots.txt group and longest matching path rule. */
export function robotsAllows(robots: string, path: string): boolean {
  const groups: RobotsGroup[] = [];
  let group: RobotsGroup = { agents: [], rules: [] };
  for (const raw of robots.split(/\r?\n/)) {
    const match = raw.split("#", 1)[0].match(/^\s*(user-agent|allow|disallow)\s*:\s*(.*?)\s*$/i);
    if (!match) continue;
    const [, directive, value] = match;
    if (directive.toLowerCase() === "user-agent") {
      if (group.rules.length) {
        groups.push(group);
        group = { agents: [], rules: [] };
      }
      if (value) group.agents.push(value.toLowerCase());
    } else if (group.agents.length) {
      // Empty Disallow means unrestricted, but it still ends the agent list.
      group.rules.push({ allow: directive.toLowerCase() === "allow", path: value });
    }
  }
  if (group.agents.length) groups.push(group);
  const product = USER_AGENT.split("/")[0].toLowerCase();
  const specific = groups.filter((entry) => entry.agents.includes(product));
  const applicable = specific.length ? specific : groups.filter((entry) => entry.agents.includes("*"));
  let best: { length: number; allow: boolean } | undefined;
  for (const rule of applicable.flatMap((entry) => entry.rules)) {
    if (!rule.path || !rule.path.startsWith("/")) continue;
    if (!matchesRobotsPath(robotsPath(rule.path), robotsPath(path))) continue;
    const length = rule.path.replace(/[*$]/g, "").length;
    if (!best || length > best.length || (length === best.length && rule.allow)) {
      best = { length, allow: rule.allow };
    }
  }
  return best?.allow ?? true;
}

interface PageResponse {
  status: number;
  contentType: string;
  location?: string;
  text: string;
}

async function resolvePublicAddress(hostname: string, signal: AbortSignal) {
  signal.throwIfAborted();
  const resolver = new Resolver();
  const cancel = () => resolver.cancel();
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const addresses = await resolver.resolve4(hostname);
    if (!addresses.length || addresses.some((address) => !isPublicIPv4(address))) {
      throw new Error("This link does not point to a public website.");
    }
    return addresses[0];
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}

/** Resolve and pin a checked address, preserving normal TLS hostname checks. */
async function fetchPage(url: URL, maxBytes: number, signal: AbortSignal): Promise<PageResponse> {
  const address = await resolvePublicAddress(url.hostname, signal);
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const req = request(url, {
      method: "GET",
      agent: false,
      family: 4,
      lookup: (_hostname, options, callback) => {
        if (options.all) callback(null, [{ address, family: 4 }]);
        else callback(null, address, 4);
      },
      signal,
      headers: {
        "User-Agent": USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,text/plain;q=0.8",
        "Accept-Encoding": "identity",
      },
    }, (response) => {
      const status = response.statusCode || 0;
      const contentType = response.headers["content-type"] || "";
      const location = response.headers.location;
      if (status !== 200) {
        response.destroy();
        resolve({ status, contentType, location, text: "" });
        return;
      }
      if ((response.headers["content-encoding"] || "identity") !== "identity" ||
        Number(response.headers["content-length"]) > maxBytes) {
        response.destroy();
        reject(new Error("The website returned an unsupported or oversized response."));
        return;
      }
      const chunks: Buffer[] = [];
      let bytes = 0;
      response.on("data", (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes > maxBytes) {
          response.destroy();
          reject(new Error("The page is too large to import."));
          return;
        }
        chunks.push(chunk);
      });
      response.on("error", reject);
      response.on("aborted", () => reject(new Error("The website stopped responding.")));
      response.on("end", () => resolve({ status, contentType, location, text: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("error", reject);
    req.end();
  });
}

/** No credentials, cookies, JavaScript execution, private network requests or
 * unrestricted redirects. Each destination is independently policy-checked. */
export async function fetchRecipeWebsite(input: string, requestSignal?: AbortSignal) {
  const initial = normalizeRecipeWebsiteUrl(input);
  if (!initial) throw new Error("Enter a public HTTPS recipe link.");
  const timeout = AbortSignal.timeout(15_000);
  const signal = requestSignal ? AbortSignal.any([requestSignal, timeout]) : timeout;
  let current = new URL(initial);
  const robotsByOrigin = new Map<string, string>();
  for (let redirect = 0; redirect <= 3; redirect++) {
    if (isRestrictedRecipeWebsite(current.hostname)) {
      throw new Error("This website restricts automatic recipe imports. Paste the ingredients and directions instead.");
    }
    let robots = robotsByOrigin.get(current.origin);
    if (robots === undefined) {
      const policy = await fetchPage(new URL("/robots.txt", current.origin), MAX_ROBOTS_BYTES, signal);
      if (policy.status === 404 || policy.status === 410) robots = "";
      else if (policy.status === 200 && !/text\/html/i.test(policy.contentType)) robots = policy.text;
      else throw new Error("Couldn’t confirm the website’s import policy. Paste the recipe text instead.");
      // Honor explicit anti-scraping notices even when wildcard paths allow traffic.
      if (/(?:scrap(?:e|ing)|data min(?:e|ing)|automated (?:access|means|collection))[\s\S]{0,240}(?:prohibited|not permitted|not allowed|forbidden)/i.test(robots)) {
        throw new Error("This website restricts automatic recipe imports. Paste the recipe text instead.");
      }
      robotsByOrigin.set(current.origin, robots);
    }
    if (!robotsAllows(robots, current.pathname + current.search)) {
      throw new Error("This recipe page disallows automated access. Paste the recipe text instead.");
    }
    const page = await fetchPage(current, MAX_HTML_BYTES, signal);
    if (REDIRECTS.has(page.status) && page.location) {
      const target = normalizeRecipeWebsiteUrl(new URL(page.location, current).href);
      if (!target) throw new Error("The website redirected to an unsupported link.");
      current = new URL(target);
      continue;
    }
    if (page.status !== 200 || !/^(?:text\/html|application\/xhtml\+xml)(?:;|$)/i.test(page.contentType)) {
      throw new Error("Couldn’t read a public recipe page at that link. Paste the recipe text instead.");
    }
    return { html: page.text, sourceUrl: current.href };
  }
  throw new Error("The website redirected too many times. Paste the recipe text instead.");
}
