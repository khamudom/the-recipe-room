import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { createClient } from "@supabase/supabase-js";
import { getSocialAuthUrl, SOCIAL_PROVIDERS } from "../lib/social-auth.ts";

test("Google and Facebook use a same-origin PKCE callback", async () => {
  const storage = new Map();
  const supabase = createClient("https://example.supabase.co", "test-anon-key", {
    auth: {
      flowType: "pkce",
      detectSessionInUrl: false,
      autoRefreshToken: false,
      storage: {
        getItem: (key) => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
        removeItem: (key) => storage.delete(key),
      },
    },
    global: {
      fetch: async () => { throw new Error("OAuth URL generation must be local"); },
    },
  });

  for (const { id } of SOCIAL_PROVIDERS) {
    for (const origin of ["http://localhost:3000", "https://www.thereciperoom.net"]) {
      const url = new URL(await getSocialAuthUrl(supabase.auth, id, origin));
      assert.equal(url.origin, "https://example.supabase.co");
      assert.equal(url.pathname, "/auth/v1/authorize");
      assert.equal(url.searchParams.get("provider"), id);
      assert.equal(url.searchParams.get("redirect_to"), `${origin}/auth/callback`);
      assert.ok(url.searchParams.get("code_challenge"));
      assert.equal(url.searchParams.get("code_challenge_method"), "s256");
      assert.ok([...storage.keys()].some((key) => key.endsWith("-code-verifier")));
    }
  }
});

test("social auth rejects SDK errors or missing authorization URLs", async () => {
  const failure = new Error("provider unavailable");
  await assert.rejects(
    getSocialAuthUrl({ signInWithOAuth: async () => ({ error: failure, data: null }) }, "google", "https://example.com"),
    failure
  );
  await assert.rejects(
    getSocialAuthUrl({ signInWithOAuth: async () => ({ error: null, data: { url: null } }) }, "facebook", "https://example.com"),
    /missing OAuth authorization URL/i
  );
});

// Mock only the cookie-backed SDK client; exercise the real route handler.
const routeUrl = new URL("../app/(without-navigation)/auth/callback/route.ts", import.meta.url).href;
const authUrl = `data:text/javascript,${encodeURIComponent(`
  export const auth = { mode: "success", calls: [] };
  export async function createClient() {
    return { auth: { exchangeCodeForSession: async (code) => {
      auth.calls.push(code);
      if (auth.mode === "throw") throw new Error("sensitive internal detail");
      if (auth.mode === "expired") return { data: { session: null }, error: new Error("expired") };
      if (auth.mode === "missing-session") return { data: { session: null }, error: null };
      return { data: { session: { user: { id: "user" } } }, error: null };
    } } };
  }
`)}`;

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL === routeUrl && specifier === "@/lib/auth-helpers") {
      return { url: authUrl, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
const { GET } = await import(routeUrl);
hooks.deregister();
const { auth } = await import(authUrl);
const callback = (query) => GET(new Request(`https://www.thereciperoom.net/auth/callback${query}`));

function assertRedirect(response, path) {
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), path);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
}

test("successful code exchange redirects to the cookbook, never an external next URL", async () => {
  auth.mode = "success";
  auth.calls.length = 0;
  const response = await callback("?code=valid&next=https://attacker.example");
  assertRedirect(response, "/");
  assert.deepEqual(auth.calls, ["valid"]);
});

test("missing code and provider cancellation return to sign-in without exchanging a code", async () => {
  auth.calls.length = 0;
  for (const query of ["", "?error=access_denied&error_description=sensitive", "?code=valid&error_code=denied"]) {
    assertRedirect(await callback(query), "/auth/signin?error=oauth");
  }
  assert.deepEqual(auth.calls, []);
});

test("expired code, missing session and SDK exceptions redirect to a safe retry", async () => {
  for (const mode of ["expired", "missing-session", "throw"]) {
    auth.mode = mode;
    const response = await callback("?code=failed");
    assertRedirect(response, "/auth/signin?error=oauth");
    assert.equal(await response.text(), "");
  }
});
