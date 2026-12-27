# The Recipe Room

**Your personal cookbook for the recipes you love.**

The Recipe Room is a responsive recipe management and cooking app built with Next.js, React, TypeScript, Supabase, and [Lumen UI React](https://github.com/khamudom/lumen-react). Its illustrated cookbook experience helps cooks collect recipes, find inspiration, prepare meals, and keep a record of what they make. Chef Milo provides conversational cooking help.

[Live application](https://www.thereciperoom.net/)

## What you can do

| Feature                                                                                  | Guests                   | Signed-in cooks                               |
| ---------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------- |
| Browse, search and read public recipes                                                   | Yes                      | Yes                                           |
| Adjust servings, check ingredients and use cooking mode                                  | Yes                      | Yes                                           |
| Build a shopping list and share public recipes                                           | Yes (browser-local list) | Yes (account shopping list)                   |
| Create, edit and delete your own recipes; import from photos, Instagram or websites      | Sign in first            | Yes                                           |
| Remove/restore public recipes in your own cookbook                                       | Sign in first            | Yes (account only)                           |
| Customize your cookbook spotlight                                                       | Sign in first            | Yes (your own recipes)                        |
| My Recipes, favorites, collections, cooking history and private journal                  | Sign in first            | Yes                                           |
| Ratings and reviews                                                                      | Read shared reviews      | Rate, review, edit and delete your own review |
| Chat with Chef Milo and revisit saved chats                                              | Sign in first            | Yes                                           |

Public recipes are explicitly marked with `is_public` by the configured publishing administrator. Guests see only public recipes; members see public recipes plus their own private recipes (marked **My Recipe**). New recipes default to private, including new admin recipes. **Featured** is independent editorial placement and requires public visibility. Members can remove any public recipe from their own cookbook without affecting anyone else, and restore all hidden recipes from My Recipes. Only private recipes owned by the member can be permanently deleted. Personal records are not made public by favoriting, cooking, rating privately, or adding a recipe to a collection.

### Public catalog administration

The configured publishing administrator sees **Admin** in the avatar menu. The separate `/admin` catalog lists all public recipes, including ones hidden in the administrator's personal cookbook. Search by title, filter by category or featured status, and add or edit public recipes using the existing recipe editor. **Delete for Everyone** permanently removes a public recipe and dependent recipe records only after confirmation. Ordinary personal removal still hides a recipe for one account.

Admin routes check the session on the server and client. Catalog operations also check the authenticated administrator identity in the database; they do not expose other users' private recipes or grant ordinary members additional privileges. Apply the admin catalog migration after recipe visibility before using the new page.

### Sign in and create an account

Use email and password, Google, or Facebook to access the same personal cookbook. Social sign-in also creates an account on the first successful login when registrations are enabled. Guests can still browse public recipes without an account.

### Privacy and account data

The public [Privacy Policy](https://www.thereciperoom.net/privacy), [Terms of Service](https://www.thereciperoom.net/terms), and [Data Deletion Instructions](https://www.thereciperoom.net/data-deletion) pages are linked from the authentication screens and About panel. The profile links to the email-based deletion request instructions; account deletion is manually handled, not automated. Review the contact address and published policies before release.

### Your cookbook

- The home page welcomes guests into the illustrated kitchen; returning cooks see their visible recent recipes, a personal cover story when available, and shortcuts to My Recipes, Favorites, Collections and Recently Cooked. Categories and featured recipes provide inspiration for both audiences.
- **Cookbook spotlight:** Open the cover story’s options to choose any of your recipes using a searchable visual picker, use Surprise me to pin a different recipe, or reset to the automatic selection (a recent recipe with a photo when available, otherwise the newest recipe). Your preference is private and follows your account across devices. Deleting the selected recipe restores automatic selection.
- **My Recipes** (`/my-recipes`) has visible-recipe title and ingredient search, All recipes/My own recipes/Public recipes filters, category filters, grid/list views, and sorting by Recently Added, Alphabetical, Recently Cooked or Highest Rated. The database returns 24 recipes per page and the full match count. Filters, view and page are represented in the URL.
- **Add Recipe** lets you build a recipe by hand or start with an import. Recipes support a cover photo, description, category, free-text yield and times, named ingredient and instruction groups, and optional recipe notes. Legacy flat recipes still render. See the import options below.
- **Favorites and Collections** let you organize visible recipes without duplicating them. Collections are private and user named.
- **My Recipe Journal** combines private recipe notes and cooking notes. Mark as Cooked records a date and optional private note; Cooking History lists each cook, including repeated cooks of the same recipe. The home Recently Cooked count measures distinct recipes.
- **Ratings & Reviews** allows one rating of 1–5 stars and optional text (up to 2,000 characters) per account and recipe. On public recipes, choose whether to share. Reviews on personal recipes are private. Only shared ratings contribute to the public average.

### Import recipes and add photos

Choose Add Recipe and use one of the three import options:

- **Import a recipe from photos:** Scan one or more pages, using the file picker, camera, drag-and-drop or clipboard paste. Chef Milo extracts the recipe for you to review; the first scan can become the cover photo.
- **Import from Instagram:** Add a post or Reel link plus up to three screenshots of its expanded recipe caption. Chef Milo reads only the supplied screenshots, not the post or video itself. Screenshots are used for extraction and are not saved as the cover photo. The app does not log in to Instagram, fetch posts or download media.
- **Import from a website:** Paste a public HTTPS recipe link. Supported pages use structured recipe metadata first, then AI extraction of permitted visible text if needed. If the page cannot be imported or restricts automated access, choose **Paste recipe text instead** with the original URL. No third-party photo is automatically copied.
- **Cover photo:** Add or replace a single photo in the create/edit editor using files, camera, drag-and-drop or clipboard. Camera capture and the Paste button depend on browser support; the normal file picker and keyboard paste provide alternatives. Each selected image must be 20 MB or smaller.

Imports fill the editor for review rather than saving immediately; they can replace existing unsaved recipe fields. Check missing details, quantities and directions before saving. Instagram and website imports retain editable original-source links that appear in recipe details and text shares.

**Recipe Notes** preserve supplied tips, variations, editor notes and nutrition facts (up to 8,000 characters). They are editable below Description, follow the recipe’s visibility, and are not the same as private Recipe Journal entries. Nutrition is preserved as supplied, not estimated or scaled.

### From recipe to shopping to cooking

1. Open a recipe and use Ingredients, Instructions, Notes and Reviews tabs. Notes is available to signed-in cooks and to guests when the recipe contains recipe-level notes; private journal entries require sign-in.
2. Adjust servings or batches to scale recognized ingredient quantities and matching quantities in instructions. Times, temperatures, unrelated numbers, and ambiguous amounts are intentionally not scaled. A numeric yield range uses a rounded midpoint; nonnumeric yields use batches. Review the amounts before cooking.
3. Select **Add to Shopping List** to choose ingredients. Checked cooking ingredients start unselected; existing unpurchased items are not duplicated, and re-adding a purchased item returns it to the list.
4. Open **Shopping List** from the account popover. Add extras, check off purchases and clear purchased items. Compatible quantities are aggregated for display while source rows remain distinct. Changing servings explicitly updates matching shopping list amounts (account or guest list) without changing the original recipe. Signed-in lists sync through Supabase; guests keep a separate browser-local list.
5. Select **Start Cooking** for a step-by-step view, ingredient checklist and keyboard navigation. Close or press Escape to pause; **Resume Cooking** restores step, checklist and yield in the same browser tab, including after refresh. Finishing resets the progress. Members can save the cook to history; guests can finish without saving.

### Sharing

The Share button opens a preview. Public recipes have a clean link on the live site. Owners can share a plain-text copy of a private recipe without changing its access. Copies include the recipe title, description, times, servings, ingredients, directions, recipe-level notes and original source links, but not private journal notes, photos or other private records. Device sharing is offered when supported; copy and text download are also available.

### Chef Milo

Chef Milo is a cooking assistant, not a cookbook agent. Ask about ingredients, substitutions, techniques, meal ideas and pairings while working on a recipe. He cannot inspect, create, edit or organize your cookbook records.

- A signed-in cook can open the chat from the cookbook navigation. Replies stream as text; the conversation supports Markdown, typed or browser-supported voice dictation, an auto-growing multiline composer, maximize/restore, close, history selection, new conversations and deletion.
- Reopening starts a fresh conversation. Saved history is account-scoped in Supabase and can be revisited; old owner-specific browser chats can be imported.
- Guests receive a nonmodal **Sign in required** notification with dedicated Milo artwork, a Sign in link, Continue browsing as a guest, close button, Escape and outside-click dismissal. The notification stays near the launcher and does not interrupt browsing or grant guest chat access.
- The server rejects missing or anonymous sessions at `/api/chef` before contacting OpenAI. The UI also clears the active chat when the account changes.
- Recipe photo analysis, Instagram screenshot extraction and Chef Milo chat use the centralized model configuration in [lib/openai-model.ts](lib/openai-model.ts): `gpt-6-luna`, with `reasoning_effort: "none"`. Website imports use structured recipe metadata first and the same model configuration for text extraction when needed.

AI output should be reviewed before use, especially extracted quantities and cooking instructions.

## Technology

| Layer                  | Implementation                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework              | Next.js 15.2.8 (App Router), React 18, TypeScript 5                                                                                                                 |
| Design system          | [`@khamudom/lumen-ui-react`](https://github.com/khamudom/lumen-react) ^0.7.0, CSS Modules, cookbook CSS custom properties, locally hosted serif fonts, Lucide icons |
| Server state           | TanStack React Query v5 with client-side account-aware queries, component-local state and context (no Redux)                                                        |
| Backend                | Supabase PostgreSQL, Auth, Storage, RPCs and Row Level Security (RLS)                                                                                               |
| AI                     | OpenAI SDK, server-side photo/text recipe extraction and streaming chef route                                                                                                    |
| Localization           | `next-intl`, English and Spanish message catalogs, account-menu language picker                                                                                    |
| Rendering and feedback | Next Image, route-level error/empty/loading states, Lottie loaders, React Markdown                                                                                  |
| PWA                    | next-pwa, manifest, custom service worker and update prompt                                                                                                         |
| Hosting                | Vercel-compatible Next.js app                                                                                                                                       |

The active home shelf uses responsive CSS layouts and horizontal scrolling; the older Swiper featured carousel remains in the codebase. The cookbook has bottom navigation on mobile and a side rail on wider screens, a full-width home banner, and a Lumen Popover account panel. Core navigation destinations are prefetched, and the selected destination updates immediately while navigation completes. Directional page transitions retain an inert outgoing page while the next page slides in and respect reduced-motion preferences. Opening a category from home or a recipe from a list slides the destination in from the right, including when reopening it. Shared first-paint skeletons cover cookbook lists and recipe detail. Recipe cards display compact times (e.g. 30 min) and icon-based prep, cook and servings metadata without changing stored quantities. The cookbook deliberately keeps its light paper palette when the operating system requests dark mode. The installable app uses the new Recipe Room favicon, Apple touch icon and PWA icons.

### Languages

The application UI supports English (`en`) and Spanish (`es`). The language picker in the account popover stores the selection in the `recipe-room-locale` cookie for one year and refreshes the current route. Without a saved selection, the server chooses from the request's `Accept-Language` header and falls back to English. The root document language and supported browser voice-dictation language follow the active locale. Privacy Policy, Terms of Service and Data Deletion Instructions currently remain English-only.

## Getting started

### Prerequisites

- Node.js and npm. Use Node 22.18+ or a newer supported release for the native TypeScript/module-hook based tests.
- A compatible Supabase project with the recipe schema, storage, and migrations installed.
- An OpenAI API key with access to the model configured in the code for AI features.

```bash
git clone https://github.com/khamudom/the-recipe-room.git
cd the-recipe-room
npm ci
```

Create `.env.local` in the repository root (there is no tracked `.env.example`):

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
OPENAI_API_KEY=YOUR_SERVER_SIDE_OPENAI_KEY
NEXT_PUBLIC_ADMIN_USER_ID=YOUR_ADMIN_ACCOUNT_UUID
```

| Variable                        | Usage                                                            |
| ------------------------------- | ---------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase project URL                                             |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public client key, used with RLS and authenticated sessions      |
| `OPENAI_API_KEY`                | Server-only OpenAI credential; never use a `NEXT_PUBLIC_` prefix |
| `NEXT_PUBLIC_ADMIN_USER_ID`     | Identifies the account offered public/featured recipe controls; must match the database publishing policy    |

The current application does not use a Supabase service-role key. Do not expose one in client code or commit local credentials.

### Database and storage

Start with [the Supabase setup and migration guide](supabase/README.md). The recipe visibility and admin public-recipe management migrations must be applied to the compatible database before deploying this version; verify the administrator identity and policies on staging first. The historical `schema.sql` is **not** a complete fresh-install schema; the current app also expects slug generation, grouping, featured ordering, current search/count functions, storage policies and the dated migrations. Use a verified compatible baseline before applying pending migrations in order. Configure Auth email verification and recovery URLs for your local and deployed origins. To enable Google and Facebook sign-in, follow the [social authentication setup](supabase/README.md#google-and-facebook-sign-in). Provider credentials belong in Supabase, not the application environment.

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Development and validation

```bash
npm run dev             # Development server
npm run lint            # Next.js lint
npx tsc --noEmit        # TypeScript validation
node --test tests/*.test.mjs  # Native Node unit/regression tests
npm run build           # Production build
npm start               # Serve the production build
```

The tracked tests cover Google/Facebook OAuth requests and callback redirects, localization and legal pages, public/private recipe visibility and administration, Chef Milo authentication/model/streaming, recipe quantity scaling and shopping aggregation, navigation direction, compact recipe times, image intake and camera preparation, Instagram and website imports, recipe notes and sharing, and cookbook spotlight selection. External services are mocked where needed. There is no npm test, coverage or watch script currently defined. Database access and RPC tests live in [supabase/tests/](supabase/tests/) and require a compatible test project with appropriately seeded accounts and recipes. See the [database guide](supabase/README.md) for test prerequisites and commands.

For UI changes, smoke-test guest and signed-in flows, keyboard/focus behavior, reduced motion, responsive layouts, account switching, loading/error recovery and private data access. See the [redesign implementation record](docs/design/redesign-plan.md) for the regression checklist.

## Project structure

```text
app/
  (with-navigation)/     Home, search, add, profile and cookbook pages
  (without-navigation)/  Recipe detail/edit, category, auth, legal and offline
  api/                   Recipes, category counts, upload, AI and chef routes
  fonts/                 Local WOFF2 font files
  globals.css            Global styles and compatibility variables
  home.module.css        Active illustrated home layout
  layout.tsx             Providers, navigation, transitions, chef, PWA
components/
  features/              Cookbook, recipe, AI, auth and search features
  layout/                Route protection and layout components
  providers/             Lumen, React Query and scroll locking
  ui/                    Account popover, feedback, transitions and utilities
design-system/tokens/    Cookbook tokens and legacy color definitions
hooks/                   Recipe and personal-data queries/mutations
i18n/                    Supported locales, cookie and request negotiation
lib/                     Database, auth, recipe utilities and OpenAI settings
messages/                English and Spanish UI message catalogs
types/                   Recipe types
public/                  Artwork, manifest, icons and worker assets
supabase/                 Baseline SQL, versioned migrations and policy tests
tests/                   Node regression tests
docs/design/             Design system, routes, assets and implementation record
middleware.ts            Legacy category redirects and auth-route session checks
next.config.mjs          Image, build and PWA configuration
```

## Deployment and security

- Connect the GitHub repository to a Next.js-capable Vercel project and configure the environment variables above; use the project dashboard to verify which branch publishes to production.
- Apply all required database migrations to the target Supabase project in order, including recipe sources and notes, cookbook spotlights, recipe visibility, public-catalog administration, hidden-recipe policy fixes and the removal of recipe-view tracking. Verify RLS and storage access using separate guest, member and admin fixtures; a client-side admin check is not a substitute for database authorization.
- The service worker is disabled in development. In a production build it caches static resources and images, uses network-only handling for account-dependent pages, Supabase REST requests and API routes, and supports an update prompt. Offline availability depends on cached content; full offline search, sync, editing and AI are not guaranteed.
- Chef chat, Instagram import and website import enforce non-anonymous authentication server-side. Photo analysis is available in the signed-in editor, but its API route does not yet independently enforce authentication. Account deletion requires a verified manual email request; standalone barcode scanning, notifications, and assistant-driven cookbook updates are not implemented.

## Documentation

- [Design system](docs/design/design-system.md) — implemented tokens, Lumen integration, layout and interaction conventions.
- [Page and API inventory](docs/design/page-inventory.md) — all routes, data contracts and shared infrastructure.
- [Artwork and asset inventory](docs/design/asset-inventory.md) — current cookbook illustrations, fonts and legacy assets.
- [Redesign implementation record](docs/design/redesign-plan.md) — shipped work, constraints and regression checklist.
- [Database guide](supabase/README.md) — baseline expectations, migration history and tests.

## Contributing

Create a feature branch from an up-to-date `main`, make focused changes, run the relevant checks and manual smoke tests, and open a pull request. Keep the README and corresponding technical documents current when changing features or data contracts.

No project-wide license file is currently tracked.
