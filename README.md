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
| Create, edit and delete your own recipes; import from photos, Instagram or websites                             | Sign in first            | Yes                                           |
| My Recipes, favorites, collections, cooking history, private journal and recently viewed | Sign in first            | Yes                                           |
| Ratings and reviews                                                                      | Read shared reviews      | Rate, review, edit and delete your own review |
| Chat with Chef Milo and revisit saved chats                                              | Sign in first            | Yes                                           |

Public recipes include featured and admin-created recipes. A signed-in cook can also access their own private recipes. Personal records are not made public by favoriting, cooking, rating privately, or adding a recipe to a collection.

### Your cookbook

- The home page welcomes guests into the illustrated kitchen; returning cooks see their own recent recipes, a personal cover story when available, and shortcuts to My Recipes, Favorites, Collections and Recently Cooked. Categories and featured recipes provide inspiration for both audiences.
- **Cookbook spotlight:** Open the cover story’s options to choose any of your recipes using a searchable visual picker, use Surprise me to pin a different recipe, or reset to the automatic recent-photo selection. Your preference is private and follows your account across devices. Deleting the selected recipe restores automatic selection.
- **My Recipes** (`/my-recipes`) has owner-scoped title and ingredient search, category filters, grid/list views, and sorting by Recently Added, Alphabetical, Recently Cooked or Highest Rated. The database returns 24 recipes per page and the full match count. Filters, view and page are represented in the URL.
- **Add Recipe** supports manual entry or AI-assisted extraction from one or more recipe photos, selected from your device, dragged into the uploader, pasted from the clipboard, or captured using its camera on supported browsers. The cover photo in the editor supports the same options. You can also import from Instagram by pasting a post or Reel link and its recipe caption. Chef Milo organizes the supplied text, and the original link is saved with the recipe. You can also paste a recipe website URL: supported public pages are read using structured recipe metadata first, with Chef Milo organizing supplied text if necessary. Restricted or unavailable sites offer a pasted-text fallback. Imported website recipes retain their original source link and do not automatically copy third-party photos. Recipe imports preserve explicitly supplied cooking tips, editor notes, and nutrition facts in editable Recipe Notes, without estimating nutrition. Recipe Notes follow the visibility of the recipe and are distinct from the private journal. Review and correct the result before saving. Recipes can include a cover image, description, category, free-text yield and times, and named ingredient and instruction groups. Legacy flat recipes still render.
- **Favorites and Collections** let you organize visible recipes without duplicating them. Collections are private and user named.
- **My Recipe Journal** combines private recipe notes and cooking notes. Mark as Cooked records a date and optional private note; Cooking History lists each cook, including repeated cooks of the same recipe. The home Recently Cooked count measures distinct recipes.
- **Recently Viewed** tracks the latest opening of each recipe for an account, up to 30 entries. Reopening moves it to the front. Remove one entry or clear the list across devices; this does not delete recipes or other personal records.
- **Ratings & Reviews** allows one rating of 1–5 stars and optional text (up to 2,000 characters) per account and recipe. On public recipes, choose whether to share. Reviews on personal recipes are private. Only shared ratings contribute to the public average.

### From recipe to shopping to cooking

1. Open a recipe and use Ingredients, Instructions, Notes (signed in) and Reviews tabs.
2. Adjust servings or batches to scale recognized ingredient quantities and matching quantities in instructions. Times, temperatures, unrelated numbers, and ambiguous amounts are intentionally not scaled. A numeric yield range uses a rounded midpoint; nonnumeric yields use batches. Review the amounts before cooking.
3. Select **Add to Shopping List** to choose ingredients. Checked cooking ingredients start unselected; existing unpurchased items are not duplicated, and re-adding a purchased item returns it to the list.
4. Open **Shopping List** from the account popover. Add extras, check off purchases and clear purchased items. Compatible quantities are aggregated for display while source rows remain distinct. Changing servings explicitly updates matching shopping list amounts (account or guest list) without changing the original recipe. Signed-in lists sync through Supabase; guests keep a separate browser-local list.
5. Select **Start Cooking** for a step-by-step view, ingredient checklist and keyboard navigation. Close or press Escape to pause; **Resume Cooking** restores step, checklist and yield in the same browser tab, including after refresh. Finishing resets the progress. Members can save the cook to history; guests can finish without saving.

### Sharing

The Share button opens a preview. Public recipes have a clean link on the live site. Owners can share a plain-text copy of a private recipe without changing its access. Copies include the recipe title, description, times, servings, ingredients, directions, and recipe-level notes, but not private journal notes, photos or other private records. Device sharing is offered when supported; copy and text download are also available.

### Chef Milo

Chef Milo is a cooking assistant, not a cookbook agent. Ask about ingredients, substitutions, techniques, meal ideas and pairings while working on a recipe. He cannot inspect, create, edit or organize your cookbook records.

- A signed-in cook can open the chat from the cookbook navigation. Replies stream as text; the conversation supports Markdown, maximize/restore, close, history selection, new conversations and deletion.
- Reopening starts a fresh conversation. Saved history is account-scoped in Supabase and can be revisited; old owner-specific browser chats can be imported.
- Guests receive a nonmodal **Sign in required** notification with dedicated Milo artwork, a Sign in link, Continue browsing as a guest, close button, Escape and outside-click dismissal. The notification stays near the launcher and does not interrupt browsing or grant guest chat access.
- The server rejects missing or anonymous sessions at `/api/chef` before contacting OpenAI. The UI also clears the active chat when the account changes.
- Recipe photo analysis and Chef Milo use the centralized model configuration in [lib/openai-model.ts](lib/openai-model.ts): `gpt-6-luna`, with `reasoning_effort: "none"`. Website imports use structured recipe metadata first and the same model configuration for text extraction when needed.

AI output should be reviewed before use, especially extracted quantities and cooking instructions.

## Technology

| Layer                  | Implementation                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework              | Next.js 15.2.8 (App Router), React 18, TypeScript 5                                                                                                                 |
| Design system          | [`@khamudom/lumen-ui-react`](https://github.com/khamudom/lumen-react) ^0.6.0, CSS Modules, cookbook CSS custom properties, locally hosted serif fonts, Lucide icons |
| Server state           | TanStack React Query v5, server prefetch and hydration, component-local state and context (no Redux)                                                                |
| Backend                | Supabase PostgreSQL, Auth, Storage, RPCs and Row Level Security (RLS)                                                                                               |
| AI                     | OpenAI SDK, server-side recipe analysis and streaming chef route                                                                                                    |
| Rendering and feedback | Next Image, route-level error/empty/loading states, Lottie loaders, React Markdown                                                                                  |
| PWA                    | next-pwa, manifest, custom service worker and update prompt                                                                                                         |
| Hosting                | Vercel-compatible Next.js app                                                                                                                                       |

The active home shelf uses responsive CSS layouts and horizontal scrolling; the older Swiper featured carousel remains in the codebase. The cookbook has bottom navigation on mobile and a side rail on wider screens, a full-width home banner, and a Lumen Popover account panel. Directional page transitions retain an inert outgoing page while the next page slides in and respect reduced-motion preferences. Opening a category from home or a recipe from a list slides the destination in from the right, including when reopening it.

## Getting started

### Prerequisites

- Node.js and npm. Use a recent Node release; Use Node 22.18+ or a newer supported release for the native TypeScript/module-hook based tests.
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
| `NEXT_PUBLIC_ADMIN_USER_ID`     | Identifies the account offered featured/admin recipe controls    |

The current application does not use a Supabase service-role key. Do not expose one in client code or commit local credentials.

### Database and storage

Start with [the Supabase setup and migration guide](supabase/README.md). The historical `schema.sql` is **not** a complete fresh-install schema; the current app also expects slug generation, grouping, featured ordering, current search/count functions, storage policies and the dated migrations. Use a verified compatible baseline before applying pending migrations in order. Configure Auth email verification and recovery URLs for your local and deployed origins.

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

The tracked tests cover Chef Milo authentication/model/streaming (mocked Supabase and OpenAI) and recipe quantity scaling/shopping aggregation. There is no npm test, coverage or watch script currently defined. Database access and RPC tests live in [supabase/tests/](supabase/tests/) and require a compatible test project with appropriately seeded accounts and recipes. See the [database guide](supabase/README.md) for test prerequisites and commands.

For UI changes, smoke-test guest and signed-in flows, keyboard/focus behavior, reduced motion, responsive layouts, account switching, loading/error recovery and private data access. See the [redesign implementation record](docs/design/redesign-plan.md) for the regression checklist.

## Project structure

```text
app/
  (with-navigation)/     Home, search, add, profile and cookbook pages
  (without-navigation)/  Recipe detail/edit, category, auth and offline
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
lib/                     Database, auth, recipe utilities and OpenAI settings
types/                   Recipe types
public/                  Artwork, manifest, icons and worker assets
supabase/                 Baseline SQL, versioned migrations and policy tests
tests/                   Node regression tests
docs/design/             Design system, routes, assets and implementation record
middleware.ts            Session refresh and redirects
next.config.mjs          Image, build and PWA configuration
```

## Deployment and security

- Connect the GitHub repository to a Next.js-capable Vercel project and configure the environment variables above; use the project dashboard to verify which branch publishes to production.
- Apply required database migrations to the target Supabase project before releasing dependent app features. Verify RLS and storage access using separate guest, member and admin fixtures; a client-side admin check is not a substitute for database authorization.
- The service worker is disabled in development. In a production build it caches static resources and images, uses network-only handling for API routes, and supports an update prompt. Offline availability depends on cached content; full offline search, sync, editing and AI are not guaranteed.
- Do not present standalone URL import, account deletion, barcode scanning, notifications, or assistant-driven cookbook updates as shipped features. Account deletion is currently disabled.

## Documentation

- [Design system](docs/design/design-system.md) — implemented tokens, Lumen integration, layout and interaction conventions.
- [Page and API inventory](docs/design/page-inventory.md) — all routes, data contracts and shared infrastructure.
- [Artwork and asset inventory](docs/design/asset-inventory.md) — current cookbook illustrations, fonts and legacy assets.
- [Redesign implementation record](docs/design/redesign-plan.md) — shipped work, constraints and regression checklist.
- [Database guide](supabase/README.md) — baseline expectations, migration history and tests.

## Contributing

Create a feature branch from an up-to-date `main`, make focused changes, run the relevant checks and manual smoke tests, and open a pull request. Keep the README and corresponding technical documents current when changing features or data contracts.

No project-wide license file is currently tracked.
