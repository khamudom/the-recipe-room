# Cookbook redesign implementation record

**Current implementation through the December 27, 2026 localization, navigation and recipe-view removal updates (`69d021f`).**

The original Phase 1 proposal has been superseded by the implementation. The app is now a personal cookbook rather than a recipe catalog with a separate assistant. This document records the delivered scope and remaining validation work; the original proposal remains available in Git history.

Related: [pages and APIs](page-inventory.md) · [design system](design-system.md) · [artwork](asset-inventory.md) · [database changes](../../supabase/README.md).

## Delivered changes

| Work | Result |
| --- | --- |
| Server state and rendering | Removed Redux in favor of client-side, account-aware React Query plus React state/context. Lightweight shelves, local fonts, optimized images, shared first-paint skeletons and a lazy-loaded assistant. |
| Shared UI | Integrated Lumen UI React; now uses ^0.7.0. Cookbook-specific tokens, CSS Modules, illustrated chapter headers, reusable paper panels, a forced light color scheme and responsive navigation with immediate pending-state feedback. |
| Personal-first home | Illustrated kitchen, full-width header background, search, personal cover story with a searchable spotlight picker, Surprise me and Reset to automatic, plus a visible-recipe recent shelf for members, public featured and categories for discovery. |
| Recipe library and visibility | Implemented `/my-recipes` (not the proposed `/library`) with paginated visible-recipe search/filter/sort, grid/list, counts and scroll restoration. Public recipes and member-owned private recipes share the cookbook; members can hide and restore public recipes without deleting them. |
| Public catalog administration | Added guarded `/admin` catalog, public-recipe creation/editing, category and featured filters, and confirmed global deletion backed by database authorization. |
| Recipe workflow | Shared add/edit editor with single-cover photo upload, manual entry, multi-photo analysis, Instagram link + caption screenshots and website import on creation. File picker, camera, clipboard and drag/drop intake; structured website data first, pasted-text fallback, editable source links, recipe-level notes and supplied nutrition facts, and grouped/legacy ingredients and instructions. Recipe detail adds section tabs, source links, yield scaling, checklist, sharing and cooking mode. |
| Private cookbook organization | Favorites, named collections, cooking history and notes/journal. Account data is backed by Supabase; visibility follows current policies. |
| Shopping and reviews | Guest-local and account shopping lists, source-aware quantity aggregation and syncing when servings change. Personal ratings, optional shared reviews and public aggregates. |
| Chef Milo | New identity and artwork, account chat history, fresh sessions on reopen, streaming, an auto-growing composer, locale-aware browser voice dictation, history selection and overlay controls. Sign-in required at UI and API, guest-friendly nonmodal sign-in toast with distinctive artwork, continue browsing, close, Escape and outside-click dismissal. |
| Page transitions and AI | Retain outgoing page behind the incoming directional slide for eligible navigation; category and recipe openings slide from the right with the current view, including a loading skeleton when needed, and editor return retains the reverse direction. Reduced-motion path. OpenAI model/reasoning configuration centralized at GPT-6 Luna with reasoning disabled. |
| Account dropdown and localization | Replaced details/summary with Lumen Popover, native navigation links and action buttons; separate About dialog with current cookbook capabilities; close/focus handling. Added English and Spanish message catalogs with a persisted language picker and request-language fallback. |
| Supporting pages | Branded email/password and Google/Facebook auth, profile, English-language legal, category, offline, error and not-found surfaces; shared loading/error feedback and PWA update flow. New Recipe Room favicon, touch icon and manifest icons. Compact card facts, prep/cook/serving icons in cards and editor, and consistent panel/menu spacing. |
| Removed recipe views | Removed the Recently Viewed route, controls, hooks, database policy tests and stored `recipe_views` data. Opening a recipe no longer records account visit history. |

## Reader journeys

1. **Find dinner.** A member opens My Recipes (public plus their own private recipes) or uses global search; a guest browses public recipes. Both can open a recipe, adjust its yield and use the checklist or cooking mode.
2. **Keep a recipe.** Sign in, select Add Recipe, enter recipe details or import photos, an Instagram link with screenshots of its expanded caption, or a recipe website link (paste recipe text when needed). Review extracted fields, notes and source links, then save. Return to the recipe's slug and use the same editor for changes.
3. **Make the cookbook yours.** Choose an owned recipe for the home spotlight, try Surprise me, or reset to automatic selection. The preference follows your account.
4. **Organize and remember.** Save favorites, organize collections, mark a cook, create private notes and review recipes. Never infer a cook from simply opening a recipe.
5. **Shop and cook.** Use Add to Shopping List to select ingredient rows, manage a guest-local or account shopping list, adjust quantities and navigate cooking steps. Finish without saving or, when signed in, save a cooking history record.
6. **Get help in context.** Open Chef Milo without leaving the recipe. Members can ask a question and revisit history; guests can keep browsing or sign in. The assistant does not have direct access to cookbook data.

## Regression checklist for future changes

These are validation targets, not an assertion that every item has been tested against production.

- **Responsive and visual:** 320, 390, 768, 899/900, 1024, 1440 and 1920px; landscape, enlarged text, 200% zoom, long titles, missing imagery, full-width banner, mobile bottom nav and desktop rail. Inspect forms and ingredient groups, photo/clipboard controls, compact card metadata, spotlight picker and menu item hover padding, About dialog scrolling, popover clipping and the toast's safe-area positioning.
- **Keyboard and screen reader:** Verify visible focus, labels, heading order, tab/arrow behavior in recipe sections, dialog focus containment and return, accessible status feedback and reduced motion. Verify Escape/soft dismissal does not steal focus from an outside-click target.
- **Navigation:** Test normal links, modified links, back/forward, search/filter URL updates, return from detail/editor, and quick repeated navigation. Outgoing graphic clones must not be interactive, duplicate IDs or enter the accessibility tree. Ensure fresh page content stays usable when JavaScript animation is unavailable.
- **Identity and access:** Use guest, anonymous session if supported, two distinct member accounts and admin fixtures; exercise email/password and Google/Facebook signup/signin, callback, recovery and signout. Confirm own/private vs public reads, hide/restore, grouped public recipe access, owner-only editing/deletion, administrator-only catalog operations, private organizer records and reviews, and account-specific cache behavior after identity change.
- **Recipe data:** Exercise legacy flat recipes, grouped ordering, missing photos, photo analysis and all image intake paths (including permission denial and native camera fallback), Instagram screenshot import, website structured metadata and pasted-text fallback, import cancellation/review and missing fields, source attribution, recipe notes and nutrition preservation, private journal creation, save/update failures, and search/count/category mismatches. Test library paging, sorting, empty results, and long ingredient text.
- **Cooking and shopping:** Test numeric and ambiguous yields, fractions, ingredient ranges, preserved time/temperature, pause/resume with refresh, separate guest/account lists, duplicate items, aggregation, amount synchronization, purchase state, concurrent changes and retry.
- **Personal records:** Test repeated cooks and distinct count, private notes and journal search, one review per recipe/user and shared review totals. Ensure removal of a collection never deletes the underlying recipe. Test spotlight selection beyond the first page, search, Surprise me with one or many recipes, reset, account switching and deletion of a pinned recipe.
- **Chef Milo:** Deny guest/anonymous API calls and verify no OpenAI call. Test toast sign-in/link, continue browsing, explicit close, outside-click, Escape, identity change, close/reopen during streaming, multiline composer growth, dictation availability/permission denial and English/Spanish recognition language, maximize/restore, history persistence/import/deletion and error/retry.
- **Localization:** Exercise first-request locale negotiation, persisted language changes, document language, translated metadata and both message catalogs. Confirm unsupported locales fall back to English and legal-page body copy remains English.
- **Performance/PWA:** Compare initial JS, image bytes and layout shift. Verify the new browser, Apple touch and PWA install icons, production worker registration, update/dismiss, network failures and offline retry. Do not promise offline write or AI support.
- **Automated:** Run `npm run lint`, `npx tsc --noEmit`, `node --test tests/*.test.mjs`, `npm run build`, and relevant SQL tests on a disposable compatible database. Inspect worker changes if the production build regenerates them.

## Known limitations and follow-up

| Area | Status / safeguard |
| --- | --- |
| Database reproducibility | The historical schema is not a complete baseline (e.g. slug generation and current yield type). Capture and verify a complete development baseline before promising fresh-project bootstrap. |
| Recipe data access | Some visible recipe query keys are not account-specific; auth invalidation and sign-out clearing are in place. Retest identity switching and scope differences. |
| Image storage | Recipe image URLs are public, independent of recipe row access. Exercise failed image replacement, cancellation, orphan cleanup and separate group writes with fixtures. |
| AI route access | Chef chat, Instagram import and website import enforce non-anonymous authentication. Photo analysis still lacks an equivalent server-side check; review request limits and URL-fetch security before treating those paths as fully audited. |
| Import coverage | Instagram requires user-supplied caption screenshots; no video or link-only extraction. Website import only supports eligible public HTTPS pages and respects restrictions, with user-pasted text as an alternative. Imports need review; nutrition is not estimated. Assistant-driven cookbook writes are not implemented. |
| Profile | Account deletion is a verified manual email-request workflow linked from the profile and legal pages; there is no automated in-app deletion. |
| Offline | Static/image caching and account-scoped network-only requests and retry are implemented; robust offline private data synchronization and editing are not. |
| Other proposals | Native camera capture is implemented within photo import and the cover uploader, not as a standalone scanner. Barcode scanning, notifications and durable editor drafts are not implemented. Do not add controls unless backed by working behavior. |

This record describes checked-in application behavior. It does not establish live migration status, production configuration, design reference provenance or WCAG conformance.
