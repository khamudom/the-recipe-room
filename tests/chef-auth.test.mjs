import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Exercise the route without contacting Supabase or OpenAI.
const routeUrl = new URL("../app/api/chef/route.ts", import.meta.url).href;
const mockModule = (source) =>
  `data:text/javascript,${encodeURIComponent(source)}`;
const authUrl = mockModule(`
  export const auth = { user: null };
  export async function getCurrentUser() { return auth.user; }
`);
const openAIUrl = mockModule(`
  export const calls = [];
  export default class OpenAI {
    chat = { completions: { create: async (request) => {
      calls.push(request);
      return [{ choices: [{ delta: { content: "Happy cooking!" } }] }];
    } } };
  }
`);

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL === routeUrl) {
      if (specifier === "@/lib/auth-helpers") {
        return { url: authUrl, shortCircuit: true };
      }
      if (specifier === "@/lib/openai-model") {
        return {
          url: new URL("../lib/openai-model.ts", import.meta.url).href,
          shortCircuit: true,
        };
      }
      if (specifier === "openai") {
        return { url: openAIUrl, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

const { POST } = await import(routeUrl);
hooks.deregister();
const { auth } = await import(authUrl);
const { calls } = await import(openAIUrl);

function chatRequest() {
  return new Request("http://localhost/api/chef", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "How do I roast vegetables?" }),
  });
}

test("rejects guests and anonymous sessions before calling OpenAI", async () => {
  for (const user of [null, { id: "anonymous", is_anonymous: true }]) {
    auth.user = user;
    const request = chatRequest();
    const response = await POST(request);
    assert.equal(response.status, 401);
    assert.match(await response.text(), /sign in/i);
    assert.equal(request.bodyUsed, false);
    assert.equal(calls.length, 0);
  }
});

test("allows authenticated users to receive streamed replies", async () => {
  auth.user = { id: "signed-in-user", is_anonymous: false };
  const response = await POST(chatRequest());
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "Happy cooking!");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].model, "gpt-6-luna");
  assert.equal(calls[0].reasoning_effort, "none");
  assert.equal(calls[0].stream, true);
  assert.deepEqual(calls[0].messages.at(-1), {
    role: "user",
    content: "How do I roast vegetables?",
  });
});
