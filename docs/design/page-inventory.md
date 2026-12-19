# Pages and behavior to preserve

Source audit at `5feb127`. This describes the checked-in application and SQL. It does not verify live policies, deployed functions, credentials or browser behavior. For proposed scope see [redesign plan](redesign-plan.md).

## Shared structure

Next.js 15.2.8 App Router, React 18, TypeScript 5. The root layout loads four Google font families, globals, metadata, manifest and a main landmark. React Query v5 wraps Lumen's light ThemeProvider and Supabase AuthProvider. Preserve the development-only ExposeSupabase helper, PageTransition, OverlayScrollLock, dynamically loaded chef and service worker update handler. The latter two sit outside the page transition. The route group names never appear in URLs.

Navigation has a home link, Add (sign-in for guests) and AvatarDropdown. Retain Recipes, About dialog, sign-in/up or authenticated Add, Profile and Sign Out, with return home. Footer is part of home. Routes without Navigation still inherit the root widget. Preserve the focused layouts and their own return controls.

## All 11 page routes

| With Navigation | Current behavior | Design treatment |
| --- | --- | --- |
| `/` | Server prefetch and hydration of featured recipes. HomePageClient coordinates scroll restoration, HeroSection, SearchControls, FeaturedRecipes, CategoriesSection, footer, retry and error boundary. Featured uses order then recency, up to three desktop cards or six via lazy Swiper below 768px. | Compact masthead and personal shelf above public picks. Keep the categories anchor and ensure a failed public query cannot hide personal results. |
| `/search?q=…` | Suspense skeleton, query from URL with first letter capitalized, editable search, recipe cards, loading, empty and error branches. | Keep global search scope and encoded deep links. Show count with clear scope, clear search and retry. |
| `/add` | ProtectedRoute, RecipeForm, create mutation, replace with returned slug on success, cancel to home. | Illustrated manual and photo choices within this URL, then the same editable form. |
| `/profile` | Guest fallback. Email initial, email, account created and last sign-in dates. Dialogs update full name and bio metadata, password and email via Supabase. Includes success and error feedback. Camera has no handler. Account deletion confirmation returns a disabled message. | Inside cover with real metadata and verified own count. Retain account actions and confirmations. Avoid inert camera, fake name, implied deletion or inferred dates. |

| Without Navigation | Current behavior | Design treatment |
| --- | --- | --- |
| `/auth/signin` | Shared AuthForm switches between email/password sign-in, sign-up and forgot password. Sends recovery link to reset route. | Compact bookplate, clear mode heading and error/success announcements. |
| `/auth/signup` | Direct registration using AuthForm, sign-in link and success callback home. | Match embedded registration, keep both entry points. |
| `/auth/reset-password` | New and confirmation inputs, visibility buttons, validation, Supabase password update, success and return to sign-in. | Keep recovery flow, persistent labels and visible focus. |
| `/category/[category]` | Slug lookup, invalid branch, loading, error, results or guest/member empty action. Back to `/#categories`. Category hover on home prefetches results. | Chapter heading, matched cards, contextual Add or sign-in. Distinguish personal counts from all visible rows. |
| `/recipe/[slug]` | Client slug query, loading, unavailable and fallback states. Grouped or flat ingredients and numbered steps. Owner edit/delete controls, AlertDialog confirmation, home after deletion. Back uses history or home, including special `?from=edit` handling. | Photo and concise title block followed by two reading columns, stacked on mobile. Local checkboxes only. Preserve confirmation and escape routes. |
| `/recipe/[slug]/edit` | Slug lookup, loading/unavailable branch, ProtectedRoute and prefilled RecipeForm. Update by ID. Save and cancel return to detail with `?from=edit` when available. | Reuse editor, preserve group order, existing slug flow and admin controls. |
| `/offline` | Standalone connection notice and reload. Copy promises favorites and offline search without a corresponding guaranteed data layer. | Honest connectivity message, local ornament and Try Again. Verify actual offline behavior separately. |

No standalone library, favorites, collections, settings, assistant, journal or cooking routes. No custom App Router not-found, error or loading files. Preserve inline states, ErrorBoundary, LoadingSkeleton, LoadingSpinner, upload toast, dialogs, update prompt and About content. Add a branded missing-page path and coordinated error/loading treatments without masking route-specific recovery.

## Data and interaction contracts

- **Identity.** Middleware refreshes Supabase cookie state, redirects authenticated visitors away from sign-in/up, redirects old category names permanently and guards the `/auth/protected` prefix. Actual add/edit gating uses ProtectedRoute and auth context. Route visibility alone does not establish ownership. Follow existing server helpers and browser client.
- **Visibility.** Checked-in recipe row policies allow own rows and public featured or admin-created rows. `database.getRecipes` and category queries rely on those policies. Even `useRecipesWithUser` calls the mixed query. `getUserRecipes` filters by authenticated user ID and sorts newest first. The checked-in counts function counts only owned rows for members and public rows for guests. Category result totals can therefore differ. Preserve all eight categories and slug mappings in `lib/constants.ts`, including Side Dish → side-dish.
- **Reads and writes.** Most pages use `hooks/use-recipes-query.ts` → `lib/database.ts` directly via Supabase. Keep `lib/recipe-keys.ts`, mutation invalidations, count refresh, sign-out clear and sign-in/update invalidation. Default cache freshness is five minutes with ten-minute garbage collection. Search covers title, description, category and both legacy and grouped ingredient paths. Check search results across identities.
- **Form.** Required title and category, description, cover upload/preview/removal, free-text prep, cook and servings, named ingredient and instruction groups with add/remove rows and groups. Empty entries are filtered. Preserve flattened arrays alongside grouped tables and fallback rendering for older records. Preserve admin-only featured toggle and numeric order, and existing admin ID checks. Local state only, no durable recipe drafts found.
- **Analysis.** New recipes allow file selection or drag/drop, multi-image preview/removal, progress, cancel, errors and review in the editor. The analyzer attempts to store the first scan as the image. Distinguish source scans from dish photography. Keep correction possible before saving. Current progress messages are timed estimates.
- **Chef.** Lazy chat overlay for signed-in members only. Guests receive a sign-in notification without opening the window. Fresh session per opening, maximize/restore, close, new conversation, history selection, deletion, save retry, warnings, Markdown messages and streamed text. Keep pending responses with their original chat. Preserve owner-specific browser history import and the `chef-gusto:v1:` namespace, Supabase `chat_sessions`, `chat_messages`, owner policies and `append_chef_messages`. Chat receives conversation text and has no cookbook tools.

## All seven API routes

| Endpoint | Existing contract to retain |
| --- | --- |
| `/api/recipes` | GET chooses q, category, featured=true or visible list in priority order. Authenticated POST validates title, ingredients and instructions and returns created recipe (201). |
| `/api/recipes/[slug]` | GET single row with mapped fields and 404 handling. Distinct from the grouped detail hook. |
| `/api/category-recipe-counts` | GET cookie-aware category_recipe_counts RPC, returns a category-to-count object with no-store headers. |
| `/api/upload-image` | Authenticated multipart POST file, 20 MB limit, public URL and path in recipe-images storage. DELETE accepts JSON path. Keep legacy base64 display. |
| `/api/analyze-recipe` | POST imageData string or array, GPT-6 Luna extraction, multi-image combination and structured recipe response. |
| `/api/extract-recipe-url` | POST url, fetch page and extract with GPT-6 Luna. URLRecipeExtractor exists but its RecipeForm integration is commented out. Keep dormant. |
| `/api/chef` | Authenticated POST message and conversationHistory (401 for guests), OpenAI GPT-6 Luna streaming plain text. Keep the provider and wire format. |

## Rendering and deployment

CSS Modules plus global variables, utility classes, Lumen controls and inline styles. Lucide icons, Lottie loaders, Swiper and react-markdown have distinct roles. Breakpoints span 380–1024px with many 768px rules. Existing keyboard handlers on card divs, native category buttons, labeled search, alert/status regions, Lumen dialogs and reduced-motion CSS provide a starting point. Check heading skips, icon labels, modal focus, JavaScript animation and clipping under global overflow rules. See [design system](design-system.md).

`next.config.mjs` transpiles Lumen, enforces build lint/type errors, configures Supabase public image paths and AVIF/WebP, and enables next-pwa outside development. Preserve custom worker registration, update flow, network-only API handling, static/image caches and network-first fallback. Manifest sets portrait standalone mode. README describes Vercel and other Next hosts. No checked-in hosting pipeline establishes live settings. Keep environment, auth, deployment and generated workers untouched during design work.
