import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { preferredLocale } from "../i18n/config.ts";

const loadMessages = async (locale) =>
  JSON.parse(
    await readFile(new URL(`../messages/${locale}.json`, import.meta.url), "utf8"),
  );

function messageKeys(value, prefix = "") {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof child === "object" && child !== null
      ? messageKeys(child, path)
      : [path];
  });
}

test("English and Spanish dictionaries contain the same messages", async () => {
  const [english, spanish] = await Promise.all([
    loadMessages("en"),
    loadMessages("es"),
  ]);

  assert.deepEqual(messageKeys(spanish).sort(), messageKeys(english).sort());
});

test("the language picker exposes only complete locales", async () => {
  const source = await readFile(
    new URL(
      "../components/ui/language-picker/language-picker.tsx",
      import.meta.url,
    ),
    "utf8",
  );

  assert.match(source, /<option value="en">/);
  assert.match(source, /<option value="es">/);
  assert.doesNotMatch(source, /<option value="th">/);
});

test("the selected locale reaches non-home routes and standalone pages", async () => {
  const [layout, library, profile, recipe, notice, legalLayout] =
    await Promise.all([
      readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
      readFile(
        new URL(
          "../app/(with-navigation)/my-recipes/page.tsx",
          import.meta.url,
        ),
        "utf8",
      ),
      readFile(
        new URL(
          "../app/(with-navigation)/profile/page.tsx",
          import.meta.url,
        ),
        "utf8",
      ),
      readFile(
        new URL(
          "../app/(without-navigation)/recipe/[slug]/page.tsx",
          import.meta.url,
        ),
        "utf8",
      ),
      readFile(
        new URL(
          "../components/features/cookbook/notice.tsx",
          import.meta.url,
        ),
        "utf8",
      ),
      readFile(
        new URL(
          "../app/(without-navigation)/(legal)/layout.tsx",
          import.meta.url,
        ),
        "utf8",
      ),
    ]);

  assert.match(layout, /NextIntlClientProvider locale=\{locale\}/);
  assert.match(library, /useTranslations\("Library"\)/);
  assert.match(profile, /useTranslations\("Profile"\)/);
  assert.match(recipe, /useTranslations\("RecipePages"\)/);
  assert.match(notice, /<LanguagePicker \/>/);
  assert.match(legalLayout, /<LanguagePicker \/>/);
});

test("a new visitor receives the best supported browser language", () => {
  assert.equal(preferredLocale("es-ES,es;q=0.9,en;q=0.8"), "es");
  assert.equal(preferredLocale("fr-FR,es;q=0.7,en;q=0.8"), "en");
  assert.equal(preferredLocale("th-TH,es;q=0.8"), "es");
  assert.equal(preferredLocale(null), "en");
});
