# Cookbook redesign implementation record

**Current implementation through the December 2026 account popover update.**

The original Phase 1 proposal has been superseded by the implementation. The app is now a personal cookbook rather than a recipe catalog with a separate assistant. This document records the delivered scope and remaining validation work; the original proposal remains available in Git history.

Related: [pages and APIs](page-inventory.md) · [design system](design-system.md) · [artwork](asset-inventory.md) · [database changes](../../supabase/README.md).

## Delivered changes

| Work | Result |
| --- | --- |
| Server state and rendering | Removed Redux in favor of React Query plus React state/context. Featured SSR hydration, lightweight shelves, local fonts, optimized images and lazy-loaded assistant. |
| Shared UI | Integrated Lumen UI React; now uses ^0.6.0. Cookbook-specific tokens, CSS Modules, illustrated chapter headers, reusable paper panels and responsive navigation. |
| Personal-first home | Illustrated kitchen, full-width header background, search, personal cover story and recent shelf for members, public featured and categories for discovery. |
| Recipe library | Implemented `/my-recipes` (not the proposed `/library`), paginated owner-only search/filter/sort, grid/list, counts and scroll restoration. |
| Recipe workflow | Shared add/edit editor with cover upload, manual and multi-photo input, grouped and legacy ingredients/instructions. Recipe detail adds section tabs, yield scaling, checklist, sharing and cooking mode. |
| Private cookbook organization | Favorites, named collections, cooking history, notes/journal and recently viewed. Account data is backed by Supabase; visibility follows current policies. |
| Shopping and reviews | Guest-local and account shopping lists, source-aware quantity aggregation and syncing when servings change. Personal ratings, optional shared reviews and public aggregates. |
| Chef Milo | New identity and artwork, account chat history, fresh sessions on reopen, streaming, history selection and overlay controls. Sign-in required at UI and API, guest-friendly nonmodal sign-in toast with distinctive artwork, continue browsing, close, Escape and outside-click dismissal. |
| Page transitions and AI | Retain outgoing page behind the incoming directional slide for eligible navigation; reduced-motion path. OpenAI model/reasoning configuration centralized at GPT-6 Luna with reasoning disabled. |
| Account dropdown | Replaced details/summary with Lumen Popover, native navigation links and action buttons; separate About dialog; close/focus handling. |
| Supporting pages | Branded auth, profile, category, offline, error and not-found surfaces; shared loading/error feedback and PWA update flow. |

## Reader journeys

1. **Find dinner.** A member opens their own My Recipes or uses global search; a guest browses public recipes. Both can open a recipe, adjust its yield and use the checklist or cooking mode.
2. **Keep a recipe.** Sign in, select Add Recipe, enter recipe details or import photos, review the result and save. Return to the recipe's slug and use the same editor for changes.
3. **Organize and remember.** Save favorites, organize collections, mark a cook, create private notes, review recipes and return via Recently Viewed. Never infer a cook from simply opening a recipe.
4. **Shop and cook.** Select ingredient rows, manage a guest-local or account shopping list, adjust quantities and navigate cooking steps. Finish without saving or, when signed in, save a cooking history record.
5. **Get help in context.** Open Chef Milo without leaving the recipe. Members can ask a question and revisit history; guests can keep browsing or sign in. The assistant does not have direct access to cookbook data.

## Regression checklist for future changes

These are validation targets, not an assertion that every item has been tested against production.

- **Responsive and visual:** 320, 390, 768, 899/900, 1024, 1440 and 1920px; landscape, enlarged text, 200% zoom, long titles, missing imagery, full-width banner, mobile bottom nav and desktop rail. Inspect forms and ingredient groups, popover clipping and the toast's safe-area positioning.
- **Keyboard and screen reader:** Verify visible focus, labels, heading order, tab/arrow behavior in recipe sections, dialog focus containment and return, accessible status feedback and reduced motion. Verify Escape/soft dismissal does not steal focus from an outside-click target.
- **Navigation:** Test normal links, modified links, back/forward, search/filter URL updates, return from detail/editor, and quick repeated navigation. Outgoing graphic clones must not be interactive, duplicate IDs or enter the accessibility tree. Ensure fresh page content stays usable when JavaScript animation is unavailable.
- **Identity and access:** Use guest, anonymous session if supported, two distinct member accounts and admin fixtures; exercise signup/signin/recovery/signout. Confirm own/private vs public reads, grouped public recipe access, owner-only editing/deletion, private organizer records and reviews, and account-specific cache behavior after identity change.
- **Recipe data:** Exercise legacy flat recipes, grouped ordering, missing photos, photo analysis cancellation/review, note creation, save/update failures, and search/count/category mismatches. Test library paging, sorting, empty results, and long ingredient text.
- **Cooking and shopping:** Test numeric and ambiguous yields, fractions, ingredient ranges, preserved time/temperature, pause/resume with refresh, separate guest/account lists, duplicate items, aggregation, amount synchronization, purchase state, concurrent changes and retry.
- **Personal records:** Test repeated cooks and distinct count, private notes and journal search, one review per recipe/user, shared review totals, removal/clear recent history and legacy imports. Ensure removal of a collection or view never deletes the underlying recipe.
- **Chef Milo:** Deny guest/anonymous API calls and verify no OpenAI call. Test toast sign-in/link, continue browsing, explicit close, outside-click, Escape, identity change, close/reopen during streaming, maximize/restore, history persistence/import/deletion and error/retry.
- **Performance/PWA:** Compare initial JS, image bytes and layout shift. Verify production worker registration, update/dismiss, network failures and offline retry. Do not promise offline write or AI support.
- **Automated:** Run `npm run lint`, `npx tsc --noEmit`, `node --test tests/*.test.mjs`, `npm run build`, and relevant SQL tests on a disposable compatible database. Inspect worker changes if the production build regenerates them.

## Known limitations and follow-up

| Area | Status / safeguard |
| --- | --- |
| Database reproducibility | The historical schema is not a complete baseline (e.g. slug generation and current yield type). Capture and verify a complete development baseline before promising fresh-project bootstrap. |
| Recipe data access | Some visible recipe query keys are not account-specific; auth invalidation and sign-out clearing are in place. Retest identity switching and scope differences. |
| Image storage | Recipe image URLs are public, independent of recipe row access. Exercise failed image replacement, cancellation, orphan cleanup and separate group writes with fixtures. |
| AI route access | Chef has explicit auth enforcement. The analysis and dormant URL routes do not have the same server-side auth check; review access, request limits and URL-fetch security separately. |
| URL extraction | Implementation exists, but the editor integration is disabled. Pasted-text import and assistant-driven cookbook writes are not implemented. |
| Profile | Account deletion is temporarily disabled. Do not promise that it works. |
| Offline | Static/image/runtime caching and retry are implemented; robust offline private data synchronization and editing are not. |
| Other proposals | Standalone camera/barcode workflows, notifications and durable editor drafts are not implemented. Do not add controls unless backed by working behavior. |

This record describes checked-in application behavior. It does not establish live migration status, production configuration, design reference provenance or WCAG conformance.
