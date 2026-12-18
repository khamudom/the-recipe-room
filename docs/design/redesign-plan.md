# The Recipe Room redesign plan

**Archived Phase 1 brief · Predates the supplied artwork and implementation**
Baseline `5feb127` · [Page and API inventory](page-inventory.md) · [Design system](design-system.md) · [Asset inventory](asset-inventory.md)

The source audit covers 11 pages, seven API routes, shared components, styles, public assets, configuration and checked-in SQL. The reference directory was absent. The visual proposal below follows the written brief. Review all supplied images and reconcile these decisions before moving to implementation. No application changes or deployment in this phase.

## Recommended direction

Open on the reader's own recipes. A returning cook should be able to search, open the cookbook or add a recipe immediately. The most recent personal recipe becomes the cover story, with its actual title, image if available and cooking details. Label it “Latest addition” and keep the admin-controlled Featured section distinct. Milo welcomes the reader at the margin and steps back once cooking or editing begins.

| Reader | First screen | Next section |
| --- | --- | --- |
| Returning member | Masthead, My Cookbook, Add Recipe, account menu, compact search, latest personal entry | Next recent entries without repeating the lead, categories, public Featured |
| Member with an empty cookbook | Same controls, illustrated empty page with Write a recipe and Import a photo | Categories and clearly labeled public recipes |
| Guest | Brand, supporting line, search, sign-in and Add via existing sign-in path | Public Featured and category index |
| Identity or data unresolved | Stable shell and shelf skeleton, isolated retry on failure | Leave independent public and search controls usable |

### The three core journeys

1. **Find dinner.** Add a signed-in My Cookbook destination at proposed `/library`. Keep `/`, global `/search?q=`, public categories and existing links. Use the authenticated owner filter from `getUserRecipes` for the library, home shelf and profile count. Offer scoped search, category, newest/oldest and title sorting, result count, grid/list and Clear filters. Distinguish an empty cookbook from no matches. Use measured totals, preserve search and sort on return, and never treat an admin feature flag as a favorite.
2. **Keep a recipe.** On `/add`, introduce “Found something delicious? Let’s give it a home in your cookbook.” Two illustrated choices lead to manual entry or multi-photo analysis. Keep the form mounted while choosing or reviewing. Make scan replacement of existing text explicit. Show the proposed cover separately and allow corrections. Keep group management and admin fields intact. Use Save Recipe and announce success only after the mutation succeeds. Reuse the same editor for existing slugs.
3. **Cook from the page.** Place title, compact facts and Ingredients/Method links before a long image on small screens. Preserve source order and numbered groups. Offer accessible ingredient checks that reset on leaving or changing recipes, with no write to the recipe. Keep owner edit and confirmed delete available. Omit absent metadata and unsupported personal sections.

## Component decisions

| Retain | Revise | Introduce where useful |
| --- | --- | --- |
| Root providers, route groups, hydration, auth helpers, query hooks, middleware, Supabase clients | Navigation, AvatarDropdown, HeroSection and Footer typography and hierarchy | Masthead, chapter heading and shared ornament |
| SearchControls query navigation, FeaturedRecipes order and lazy carousel, CategoriesSection links | RecipeCard, category index, home composition, grid/list presentation | Owner-only shelf, library toolbar, RecipeMetadata, contextual empty state |
| RecipeForm state and mutations, AIRecipeAnalyzer extraction, grouped and flat models | Form layout, feedback, image review, RecipeDetail, Lumen confirmation dialogs | Import choice, labeled group rows, ingredient checklist and step presentation |
| Chat transport, persistence, fresh-open behavior, AuthForm logic, account actions | Chef launcher, window, message styles, About, profile, auth, offline and shared status surfaces | Milo introduction, supported prompt shortcuts, shared bookplate and missing-page treatment |

Keep data access in existing hooks and helpers. Pass typed data and actions into presentation components. Keep static decoration server-renderable, client logic local and asset decisions independent from persistence. No new UI or animation framework.

## Implementation sequence after approval

### Phase 2 · Foundations

Review reference images first, recording any changes in the asset inventory. Capture baseline screens for guest and authenticated flows in a suitable test environment. Consolidate tokens, type and Lumen integration before changing page layouts. Build responsive masthead, navigation, dividers, buttons, fields, dialogs, cards and state patterns. Check a desktop spread and narrow screen with long text, missing photography, keyboard focus and reduced motion before scaling out.

### Phase 3 · Core recipes

Implement the owner-scoped reading path and library, then home, search, categories, Add, shared editor and detail. Preserve public access, category anchors, prefetch, cache invalidation and slug navigation. Check the three journeys above with no recipes, one recipe, many entries and legacy data. Confirm only the owner sees mutation controls and only admins see featured options.

### Phase 4 · Supporting experiences

- Give profile an inside-cover layout with real name and bio when present, email, account dates, owner count and existing settings. Keep registration, recovery, About, offline, update banner, dialogs, error, loading and missing-page states visually aligned.
- Rename the current character to **Chef Milo** in the launcher, window title, errors, accessible labels, About, artwork, assistant system instruction in `app/api/chef/route.ts` and relevant documentation. Preserve API identifiers, historical messages and local storage keys. Present him as a patient keeper of the reader's book. Use “Every recipe has a story worth keeping.” sparingly.
- Open the Kitchen with portrait, “Welcome back! What delicious thing shall we work on today?” and prompts for substitutions, planning dinner and techniques. Keep History and New chat visible. Link to real search or Add for cookbook actions. Never imply that chat can inspect, save or organize records.
- Include favorites or collections only if separately approved and backed by working storage. Otherwise omit their controls across all screens.

### Phase 5 · Validation

1. Compare the same page states against every available mockup. Inspect 320, 390, 768, 1024, 1440 and 1920px layouts, landscape phone, enlarged text, 200% zoom and narrow reflow. Check long titles, dense groups, missing images, scan legibility and the first visible recipe.
2. Test keyboard-only paths, focus return and scroll lock, screen reader names and announcements, contrast, reduced motion, touch and mobile keyboard overlap. Verify forms preserve inputs on errors and send focus to actionable feedback.
3. Use disposable test records for guest, two member accounts and admin. Exercise sign-up, login, recovery, account changes, sign-out, search, counts, old category redirects, grouped and legacy recipes, photo import, cancel, create/edit/delete, permission failures and stale cache transitions. Verify chat reopen during streaming, history import, resume, retry and deletion.
4. Compare initial JS, image bytes, layout shift and time to usable search against baseline. Check public image resizing, lazy loading, PWA update/dismiss and offline retry in a production build. Confirm no account data survives an identity switch in visible UI.
5. Run `npm run lint`, `npx tsc --noEmit` and `npm run build` after implementation. No test or typecheck npm script or tracked automated suite was found. Run any tests added by then and record manual results and failures. Inspect generated worker diffs. Do not deploy.

## Risks to resolve during implementation

| Evidence | Safeguard |
| --- | --- |
| Mixed public/own queries and category count scope differ. Existing query keys omit user ID. Full lists read groups per recipe. | Key new private queries by identity, wait for auth and test switching users. Fetch lightweight owner summaries for cards if needed. Avoid per-card group reads and check totals against pagination. |
| RecipeForm deletes stored images on replacement/removal before save. Analysis may upload the first scan into public storage. Group writes are separate operations. | Make upload consequences clear. Test cancel, failed replacement, interrupted save and partial failure on fixtures. Isolate any change to storage deletion timing for explicit review. Avoid destructive cleanup as a styling change. |
| Runtime code uses slugs but checked-in SQL does not establish their generation. | Treat current slugs as authoritative. Verify existing create and edit flows against test data. Do not regenerate URLs or infer migration requirements. |
| Overlapping token definitions, font sources, custom chat overlay and fixed controls | Migrate with aliases, test portal styling, focus and safe areas, and compare layout before and after font loading. |
| Stored worker assets and network-only API calls | Test updates and cached routes separately. Avoid promising full offline access. |

## Separate product proposals

These capabilities are absent or dormant in the current UI. Approval of the visual foundations alone does not authorize them.

- **Favorites and collections.** Store membership by user and recipe ID without copying recipes. Give favorites the library filters. Offer user-named books with a selected cover, real count and optional description. Never seed collections. Decide access to public recipes that later become unavailable before designing persistence.
- **New fields and activity.** Cuisine, source attribution, personal notes, stories, journal, recently viewed, cooking history and persistent drafts need explicit data and privacy decisions. Creation timestamps support Recently added only.
- **Additional import.** Review URL fetching, permissions, attribution and error handling before activating the dormant extractor. Pasted text parsing, dedicated camera capture and assistant-driven writes require separate work. Preserve existing image file selection.
- **Cooking mode.** No dedicated flow exists. A later opt-in reader could show one large step, group context, progress, relevant ingredients, Previous, Next and Exit. Consider timers and optional help separately. No inferred cooking history.

**Approval requested:** review the missing artwork together with this direction, then approve Phase 2. The proposed library is a new destination over existing data. No changes to deployment, environment variables, authentication or schema are included.
