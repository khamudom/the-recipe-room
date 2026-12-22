import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { DELETION_REQUEST_URL, LEGAL_PAGES, PRIVACY_CONTACT_EMAIL, isLegalPage } from "../lib/legal-pages.ts";

test("the three public legal URLs map to page files", () => {
  assert.deepEqual(LEGAL_PAGES.map(({ href }) => href), [
    "/privacy",
    "/terms",
    "/data-deletion",
  ]);
  for (const { href } of LEGAL_PAGES) {
    assert.equal(isLegalPage(href), true);
    const file = new URL(`../app/(without-navigation)/(legal)${href}/page.tsx`, import.meta.url);
    assert.equal(existsSync(file), true);
  }
  for (const href of ["/", "/profile", "/auth/signin", "/privacy/other"]) {
    assert.equal(isLegalPage(href), false);
  }
});

test("the manual deletion request links to the privacy contact and includes its subject", () => {
  const url = new URL(DELETION_REQUEST_URL);
  assert.equal(url.protocol, "mailto:");
  assert.equal(url.pathname, PRIVACY_CONTACT_EMAIL);
  assert.equal(url.searchParams.get("subject"), "Recipe Room data deletion request");
});
