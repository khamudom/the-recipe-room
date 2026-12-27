# Current pages, API routes and behavior

Source audit of the checked-in application through December 27, 2026 (`69d021f`), including cookbook personalization, visibility and administration, social authentication, localization and the removal of recipe-view tracking. This is an implementation inventory; it does not certify deployed services, live policies or complete browser accessibility.

## Shared structure

Next.js 15.2.8 App Router, React 18, TypeScript 5. The root layout loads local Playfair Display, Cormorant Garamond and Crimson Text font files. Providers wrap the app in `next-intl`, React Query v5, Lumen's light ThemeProvider, Supabase AuthProvider and ChefProvider. PageTransition wraps the main landmark; OverlayScrollLock, BookNavigation, the dynamically loaded Chef Milo widget and service worker update handler remain outside the transitioning page. ExposeSupabase runs only in development.

The route group names are not URL segments. The with-navigation layout adds a Chapter header to search; other pages compose their own kitchen/Chapter headers. The root cookbook navigation is shared across both groups except auth, legal and offline. It switches between bottom navigation and desktop side rail at 900px, prefetches core destinations and shows the pending destination immediately after activation.

Account access uses a controlled Lumen Popover (v0.7.x), not details/summary or a menu widget. Profile and Recipe Journal are signed-in destinations; Shopping List and About are accessible to guests as well. Administrators also receive a link to the public catalog. The panel offers Sign Out for members or Sign In/Sign Up for guests, and About opens a separate dialog (not a route) explaining recipe imports, personal spotlight, cookbook organization, shopping/cooking, private journal and signed-in Chef Milo access.

The UI message catalogs support English and Spanish. The `recipe-room-locale` cookie stores an explicit choice from the account-panel language picker; otherwise the request's `Accept-Language` header selects a supported locale, with English as the fallback. The root document language and Chef Milo voice-dictation language follow that locale. Legal-page body copy remains English-only.

## 24 page files and one auth callback handler

### With-navigation group

| Route | Behavior |
| --- | --- |
| `/` | Fetches account-scoped recipe data after authentication initializes. Illustrated full-width kitchen header includes welcome, brand, avatar popover and search. Members see a visible-recipe recent shelf and personal cover story when available, including an account-scoped spotlight menu (choose via paginated cookbook search, surprise, reset to automatic), Favorites, Collections and distinct Recently Cooked counts; guests browse public recipes. Featured picks/categories remain available. Public browsing panel can load additional recipes. |
| `/admin` | Administrator-only public catalog, title search, category and featured filters, pagination, public creation/editing, confirmed global deletion. Separate from personal hidden recipe settings. |
| `/admin/add`, `/admin/[id]/edit` | Reuse RecipeForm in public catalog mode; public visibility fixed, featured controls available and private journal fields omitted. Server/client access guards and database-authorized operations. |
| `/my-recipes` | Signed-in library. Visible-recipe server pagination (24 per page + full count); title and legacy/grouped ingredient search, category, visibility filters, four sort modes, grid/list and restore hidden public recipes. URL query parameters `q`, `category`, `visibility`, `sort`, `view`, `page`; restores scroll on return when available. |
| `/search?q=…` | Global visible recipe search, editable input, loading/error/empty results. Searches title, description, category and ingredient text. Includes visible public and owned private recipes, excluding account-hidden public recipes. |
| `/add` | ProtectedRoute, shared RecipeForm with manual entry, photo import, Instagram caption import and website URL import, optional recipe-level notes and initial private journal note, create mutation and navigation to new slug. |
| `/favorites` | Sign-in prompt for guests; private saved recipe shelf for members, favorite removal and empty state. |
| `/collections` | Private collections with user-defined names and optional descriptions, creation and management controls, and automatic covers from member recipe photos (illustrated fallback). |
| `/collections/[id]` | Private collection detail: view, organize/remove recipes and edit or delete the collection. Does not duplicate or delete original recipes when removing membership. |
| `/history` | Signed-in cooking history, individual date/note entries and recipe-scoped view via `?recipe=`. Repeated cooks are distinct entries. |
| `/journal` | Signed-in searchable private recipe notes and cooking notes; cooking notes are sourced from history, not copied. |
| `/shopping-list` | Guest local list or private account list, recipe items and extras, combined compatible quantities, check purchased, remove/clear purchased, optional previous browser list import. |
| `/profile` | Guest sign-in fallback; member inside-cover profile with identity, own counts, name/bio editing, password and email changes, and journal access. Request Account Deletion links to public email-based instructions; no automated deletion. |

### Without-navigation group

| Route | Behavior |
| --- | --- |
| `/auth/signin` | Shared AuthForm offers email/password sign-in and registration, Google and Facebook OAuth, and forgot password. Callback failures show a retry message; recovery URL points at reset route. |
| `/auth/signup` | Direct registration entry using AuthForm with email/password, Google and Facebook. |
| `/auth/callback` | Cookie-aware server PKCE code exchange. Fixed same-origin redirects to home on success or sign-in on cancellation/failure; never cached. |
| `/auth/reset-password` | New/confirmation password fields, show/hide, validation, Supabase password update, return to sign-in. |
| `/category/[category]` | Category slug lookup, back to home categories, visible results, invalid/empty/loading/error states and contextual Add or Sign In. |
| `/recipe/[slug]` | Slug detail, facts, serving/batch scaling, ingredient checklist, section tabs, favorites/share, original Instagram/website links, recipe notes for all authorized viewers, private journal notes for members, ratings and reviews, Add to Shopping List, cooking mode and Mark as Cooked. Public read and account-private ownership badge; owner-only edit/private delete and per-account removal of public recipes with confirmation. |
| `/recipe/[slug]/edit` | Protected prefilled RecipeForm, update by ID, editable cover, recipe notes and existing source links; save/cancel return to detail. Import actions are creation-only; retains slug/back behavior and grouped/legacy models. |
| `/privacy`, `/terms`, `/data-deletion` | Standalone public English-language legal pages with no sign-in requirement; linked from the auth layout and About panel, with deletion instructions linked from profile. |
| `/offline` | Standalone connection notice and retry; reconnect to load current recipes and save changes. |

`app/not-found.tsx` and `app/error.tsx` provide branded missing-page and error recovery surfaces in addition to local error boundaries, retry notices, loading skeletons and Lottie spinners. Cooking mode and Chef Milo are overlays, not separate routes.

## Recipe and data contracts

- **Identity:** Middleware handles permanent old category-name redirects. It checks and refreshes Supabase cookie state only for sign-in, sign-up and the legacy `/auth/protected` prefix so ordinary cookbook navigation does not wait on a remote auth lookup. The OAuth callback exchanges its own PKCE code and cookies. Add/edit use ProtectedRoute and auth context. RLS and verified server authentication are the actual authorization boundaries.
- **Visibility:** Recipe RLS allows public rows and privately owned rows, excluding public recipes hidden by the current account. Grouped content, category counts, search and the library inherit these rules. Admins explicitly mark recipes public; featured placement is independent and requires public visibility. Preserve all eight categories and the slug mapping in `lib/constants.ts`.
- **Queries:** Most recipe pages use `hooks/use-recipes-query.ts` → `lib/database.ts` with Supabase. Home reads visibility-scoped recipe data in the client after authentication resolves. Default freshness is five minutes, garbage collection ten minutes. Identity changes clear query data and shared recipe reads key by account. Removing/restoring recipes evicts inactive entries and refreshes recipe and category data.
- **Editor:** Required title/category, optional description and recipe notes, single cover photo upload (file picker, camera, drag/drop, clipboard)/preview/removal via shared PhotoUploader and useImageIntake; each input image is limited to 20 MB; camera originals are resized and converted to JPEG where supported, free-text prep/cook/yield, named ingredient and instruction groups. Empty entries are filtered. Store flattened arrays for compatibility alongside grouped rows. Admin controls use the configured admin UUID to publish and optionally feature recipes; members create private recipes. Preserve slug stability and review mutations/errors. No durable editor drafts.
- **Photo analysis:** Multi-image file selection/drag-drop/clipboard paste, native camera capture (rear camera preferred, file-picker fallback), preview/removal, cancellation, progress and editable analysis result. The first scan may become the recipe image; distinguish scans from food photographs. Timed progress messages are estimates, not backend completion metrics.
- **Instagram import:** Signed-in users paste a post or Reel link and its recipe caption. The importer sends only the supplied caption to Chef Milo, validates the result, and leaves missing information blank for review. The user-provided Instagram link is canonicalized (tracking parameters removed), stored as `recipes.instagram_url`, and displayed on recipe detail and included in text shares. No Instagram credentials, scraping, media download or link-only extraction. Caption limited to 16,000 characters; requires the source-link migration before saving imported recipes.
- **Website import:** Signed-in, non-anonymous users provide a public HTTPS recipe link. The server validates hosts and pins verified public IPv4 connections, checks robots policy and redirects, and limits time and response size. Recipe JSON-LD is read directly where available; permitted pages without structured metadata use bounded visible-text AI extraction. Restricted sites (including Allrecipes, Instagram and Facebook) or failed imports offer user-pasted text (up to 16,000 characters) without visiting the site. The fallback still requires a source HTTPS URL. Recipes retain `recipes.source_url`; no third-party image is automatically downloaded. Apply the website-source migration before saving imported recipes.
- **Recipe notes:** Optional editable recipe-level notes below Description, populated by photo and pasted-text imports when supplied; structured website nutrition is also preserved. Notes belong to `recipes.notes` (8,000-character maximum), follow the recipe’s existing visibility, appear under the Notes tab (also for guests when present) and travel with text shares. Nutrition is copied as provided, never estimated or scaled. Private journal entries remain separate in `recipe_notes`.
- **Cookbook spotlight:** The account-scoped preference in `cookbook_spotlights` overrides automatic home selection. The Lumen Popover/Menu offers Choose a recipe (searchable, paginated dialog using the owner-filtered visible library RPC), Surprise me (random different owned recipe), and Reset to automatic. A deleted selected recipe cascades to automatic selection; absent a personal recipe the public featured or invitation cover remains available. See [database guide](../../supabase/README.md).
- **Scaling:** `lib/recipe-scaling.ts` recognizes serving counts/ranges and ingredient quantities; ambiguous quantities and cooking time/temperature remain unchanged. RecipeMethod uses local progress, renders scaled ingredients and directions, syncs matching shopping records only on explicit serving change, and leaves the stored recipe intact.
- **Cooking mode:** Escape/close pauses; step, checkboxes and chosen yield are sessionStorage-backed by account, recipe and version. Finishing resets progress. Signed-in cooks can separately save a date/note in history; guests can cook without saving.
- **Personal data:** Favorites, collections, history, notes, reviews and shopping items have separate query hooks and Supabase tables/RLS. Shopping list reads refresh on focus and periodically while visible. Earlier browser-only shopping entries can be imported where offered; guest shopping remains separate. Public ratings aggregate shared reviews only, with star-only votes contributing to the average but not the written-review count.
- **Sharing:** Public recipes use a canonical live link; owners can share text copies of private recipes without modifying visibility. Text copies include recipe-level notes and original source links, but no private journal notes. The share preview supports copy/download and native share where available.
- **Chef:** ChefProvider gates chat for non-anonymous signed-in users and ties the open state to the account identity. Guests get a nonmodal sign-in toast with a dedicated illustration, sign-in link, continue browsing, close, outside-click and Escape. Chat is lazy loaded, starts fresh on each opening, supports an auto-growing multiline composer, browser SpeechRecognition dictation in the active app language, maximize/restore, Markdown, streamed replies, history selection/deletion and persistence retry. Preserve `chef-gusto:v1:` legacy local keys, `chat_sessions`, `chat_messages`, owner policies and `append_chef_messages`. Pending replies belong to their original chat. Chat sends conversation text, not cookbook records or tools.

## API routes (eight route files)

| Endpoint | Current contract |
| --- | --- |
| `GET /api/recipes` | Chooses search, category, featured or visible list in priority order. |
| `POST /api/recipes` | Authenticated recipe creation; validates title, ingredients and instructions, returns created recipe (201). |
| `GET /api/recipes/[slug]` | Single recipe by slug with mapped fields (including source URLs and notes) and not-found handling. Separate from grouped client detail query. |
| `GET /api/category-recipe-counts` | Cookie-aware `category_recipe_counts` RPC; category/count object, no-store response. |
| `POST /api/upload-image`, `DELETE /api/upload-image` | Authenticated image upload (multipart file, 20 MB limit) to `recipe-images`, returns public URL and path; delete accepts JSON path. |
| `POST /api/analyze-recipe` | Image data string or array, structured recipe extraction/combination via OpenAI. Shown in signed-in editor; route itself does not currently check authentication. |
| `POST /api/import-instagram` | Signed-in, non-anonymous caption-to-recipe extraction; validates and returns the original Instagram link without fetching it. |
| `POST /api/extract-recipe-url` | Authenticated website recipe import. Validates public HTTPS targets, DNS-pins requests and respects website restrictions. Extracts recipe JSON-LD or uses AI with permitted visible text or user-pasted content; returns an editable recipe and original URL. |
| `POST /api/chef` | Verifies non-anonymous user server-side before reading request or calling OpenAI; 401 for guests. Accepts message and conversationHistory, streams plain text replies. |

There are eight route files (recipes supports two methods, upload supports two). All OpenAI call sites use [lib/openai-model.ts](../../lib/openai-model.ts), with model `gpt-6-luna` and reasoning effort `none`. This configuration is centralized; the installed SDK type needs a cast for the reasoning setting.

## Rendering and PWA

CSS Modules, cookbook tokens, Lumen primitives and Lucide icons compose the UI. The active home uses CSS shelf layouts, not the older Swiper component. Next Image optimizes suitable image sources; local fonts avoid external font fetching. Shared Lumen Skeleton variants cover first paints for the home story, shelves, lists and recipe detail. Directional page slides capture eligible outgoing pages as inert visual clones and honor reduced motion. Category and recipe openings enter from the right, even on repeated visits. Recipe openings slide in with the current view, including the loading skeleton when the recipe is still fetching; returning to detail from its editor enters from the left. Recipe cards use compact display-only time formatting (e.g. 30 min), Lucide metadata icons and independent favorite controls. The root metadata and global CSS force the light color scheme so browser or operating-system dark mode does not recolor the cookbook. See [design system](design-system.md).

`next.config.mjs` transpiles Lumen, enforces lint/type errors on build, configures public Supabase image URLs and WebP/AVIF, and enables next-pwa outside development. The custom worker uses network-only API handling, static/image caches and network-only account-dependent requests and legacy runtime cache cleanup. The manifest targets standalone portrait orientation, with Recipe Room 192px and 512px app icons and a 180px touch icon; the root metadata references the new 32px favicon and 180px Apple touch icon. Full offline account data, writes and AI are not guaranteed. Deployment configuration must be verified in the hosting project, not inferred from this repository.

See [database guide](../../supabase/README.md) for schema/RPC dependencies and tests.
