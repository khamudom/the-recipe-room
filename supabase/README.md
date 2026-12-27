# Supabase database guide

The Recipe Room uses Supabase Auth, PostgreSQL (RLS and RPCs), and the `recipe-images` storage bucket. Application reads/writes generally use the authenticated browser or cookie-aware server client with the public anon key. Server-side OpenAI credentials are separate.

## Baseline and setup

**Important:** The checked-in `schema.sql` and undated SQL scripts represent earlier stages of the project. They are not a complete or independently verified fresh-install database. Do not run all SQL files indiscriminately against an existing project.

For a development/staging project:

1. Obtain a verified schema baseline compatible with the current application. Confirm that it contains `recipes` (including a generated/unique usable `slug`, current text yield/timing fields, `image_path`, `featured_order`), `ingredient_groups`/`ingredients`, `instruction_groups`/`instructions`, associated constraints/policies and the search and category-count functions.
2. Configure email/password Auth, site URL and allowed recovery/redirect URLs for your origins. The app's password reset URL is `/auth/reset-password`.
3. Configure the `recipe-images` storage bucket and compatible authenticated upload/delete policies. The app obtains public URLs and renders legacy base64 images too. Public image visibility is not the same as private recipe row access.
4. Determine which dated migrations are already applied. Apply only pending scripts in timestamp order to the compatible baseline, using the project's controlled migration workflow. Do not execute historical proposals or design drafts.
5. Test with disposable guest/member/admin fixtures before connecting to production.

The repo does not contain a Supabase CLI `config.toml` or a complete bootstrap migration. In particular `schema.sql` does not establish the current slug generation, and has an older integer servings definition. Inspect the target schema and reconcile these baseline gaps rather than assuming the legacy files alone can initialize a working project.

## Google and Facebook sign-in

The shared sign-in/sign-up form uses Supabase Auth's OAuth flow with PKCE. On the first successful provider login, Supabase creates a user if registrations are enabled; subsequent logins use the existing identity. The app exchanges the authorization code at `/auth/callback` using the existing cookie-backed server client and returns to the home page. Email/password and password recovery continue to work independently. No SQL migration or additional app environment variables are needed.

Before deploying the new buttons, configure the same Supabase project the app uses:

1. In **Authentication → URL Configuration**, set the Site URL to the canonical deployed origin (`https://www.thereciperoom.net`). Add `https://www.thereciperoom.net/auth/callback` and `http://localhost:3000/auth/callback` as allowed redirect URLs. Keep the existing recovery URLs. Add exact callback URLs for any other origins used for testing.
2. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), configure the consent screen, audience and basic identity scopes (`openid`, email and profile). Create a **Web application** OAuth client. Set its authorized redirect URI to the **Supabase** OAuth callback URL from **Authentication → Sign In / Providers → Google** (typically `https://<project-ref>.supabase.co/auth/v1/callback`). Add the application's origins as authorized JavaScript origins when required. Enable Google in Supabase and save the OAuth client ID and secret there.
3. In [Meta for Developers](https://developers.facebook.com/), create a Facebook Login application. Configure the required `public_profile` and `email` permissions. Add the Supabase OAuth callback URL from **Authentication → Sign In / Providers → Facebook** to Valid OAuth Redirect URIs. Complete the Meta app's required settings and publish it when ready for users outside the test roles. Enable Facebook in Supabase and save the app ID and app secret there.
4. Ensure account registrations are enabled if you want first-time provider users to join. Do not enable unverified-email linking or bypass provider email verification to resolve account issues. Supabase manages identity linking; the app does not merge accounts or copy recipes based on email.
5. Test each provider in a disposable account: first-time signup, repeat sign-in, sign-out, cancellation, and an existing email/password account with the same verified email. Confirm that the account's private cookbook and administrator access remain scoped to its legitimate Supabase user ID.

The provider redirect URI (`/auth/v1/callback` on Supabase) and the application's redirect URL (`/auth/callback` on The Recipe Room) are different. Never commit OAuth client secrets, store them in `NEXT_PUBLIC_*` variables, or ask users to share them. See the official [Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google), [Facebook](https://supabase.com/docs/guides/auth/social-sign-in/auth-facebook) and [redirect URL](https://supabase.com/docs/guides/auth/redirect-urls) guides.

## Meta app review and manual data deletion requests

Once deployed, use these public URLs in Meta App settings: `https://www.thereciperoom.net/privacy`, `https://www.thereciperoom.net/terms`, and `https://www.thereciperoom.net/data-deletion` (select Data deletion instructions URL). Verify that each loads without a session. Review the policy content and confirm the contact mailbox in `lib/legal-pages.ts` is actively monitored before publication.

The application offers a manual email request workflow, not automated account deletion. For an incoming request:

- Reply to the verified account email and confirm ownership and the requested scope before making any changes. Do not ask for passwords or tokens. A provider-only request may require removing the linked identity or provider-derived data; confirm another sign-in method if the account will remain.
- For full deletion, identify the exact Supabase user ID, review the actual project's foreign keys and affected recipe/storage references, and revoke sessions through trusted administrative tools. Never expose service-role credentials or enable client-side admin deletion. Remove the account and its personal records through the verified administrative process; check all related tables and any provider-derived metadata.
- Inspect owned uploaded files in the `recipe-images` bucket separately because database row cascades do not delete storage objects. Check for shared references before deleting files. Review relevant provider retention and backup/log exceptions, verify the result, and respond to the requestor regarding completion and any retained data.
- Test these operational steps on a disposable account before handling a production request. The automatic deletion implementation and hosted provider retention settings have not been verified by the repository tests.

## Dated migrations

These are the canonical incremental SQL scripts in `migrations/`; source presence does not prove they have been applied to any particular database.

| Migration | Capability |
| --- | --- |
| [20261214073828_chef_chat_history.sql](migrations/20261214073828_chef_chat_history.sql) | `chat_sessions`, `chat_messages`, owner policies and `append_chef_messages` RPC; preserves browser-generated conversation IDs for legacy import |
| [20261217082221_favorites_collections.sql](migrations/20261217082221_favorites_collections.sql) | Private favorites, collections and membership; visible-recipe access |
| [20261217180525_recipe_cooks.sql](migrations/20261217180525_recipe_cooks.sql) | Private individual cooking records, dates and optional notes |
| [20261217193441_recipe_notes.sql](migrations/20261217193441_recipe_notes.sql) | Private recipe notes for journal and detail |
| [20261217232911_shopping_list_items.sql](migrations/20261217232911_shopping_list_items.sql) | Private account shopping lists and identified recipe ingredient source rows |
| [20261217234452_recipe_reviews.sql](migrations/20261217234452_recipe_reviews.sql) | One rating/review per recipe and account, optional sharing, summary of shared ratings |
| [20261218001658_public_recipe_groups.sql](migrations/20261218001658_public_recipe_groups.sql) | Public read policies for grouped ingredients and instructions on recipes already public; no public write access added |
| [20261218002704_recipe_views.sql](migrations/20261218002704_recipe_views.sql) | Private latest-view records by account/recipe |
| [20261218073100_my_recipe_page.sql](migrations/20261218073100_my_recipe_page.sql) | Owner-scoped paginated library RPC with full count, title/ingredient search, category filter and creation/title/cooked/rating sorts |
| [20261218094519_sync_shopping_amounts.sql](migrations/20261218094519_sync_shopping_amounts.sql) | Allows owner-only shopping quantity updates using source rows and previous content to reject stale changes |
| [20261220072325_add_instagram_recipe_source.sql](migrations/20261220072325_add_instagram_recipe_source.sql) | Adds a nullable, validated Instagram source URL to recipes; apply before enabling Instagram import |
| [20261220090816_add_recipe_website_source.sql](migrations/20261220090816_add_recipe_website_source.sql) | Adds a nullable, validated HTTPS `source_url` to recipes imported from websites; apply before saving website imports |
| [20261220144236_add_recipe_notes.sql](migrations/20261220144236_add_recipe_notes.sql) | Optional `recipes.notes` for source tips and nutrition; follows recipe visibility, unrelated to private journal |
| [20261220150754_add_cookbook_spotlight.sql](migrations/20261220150754_add_cookbook_spotlight.sql) | Private account-scoped spotlight preference with recipe ownership checks, cascade reset, and random owned recipe RPC |
| [20261221194453_recipe_visibility.sql](migrations/20261221194453_recipe_visibility.sql) | Explicit public/private visibility, owner-only private recipes, per-account hidden public recipes, visible library/search/counts and grouped content policies |
| [20261221213837_admin_public_recipe_management.sql](migrations/20261221213837_admin_public_recipe_management.sql) | Admin-only public catalog search, read, create, edit and global delete (including account-hidden public rows) |
| [20261222180500_hidden_recipe_insert_policy.sql](migrations/20261222180500_hidden_recipe_insert_policy.sql) | Lets members hide a public recipe without recursive RLS between `hidden_recipes` and `recipes` |
| [20261227063000_drop_recipe_views.sql](migrations/20261227063000_drop_recipe_views.sql) | Removes recipe visit tracking and its stored account history |

The `recipe_views` creation migration appears earlier because the list preserves the full incremental migration history. After the complete migration chain runs, the database table does not exist and the application does not track recipe openings.

`proposals/` and `../docs/design/*.sql` are historical SQL drafts corresponding to shipped migration files. They are preserved for context, not operational setup instructions. Use the dated versions above instead.

## Recipe import and spotlight data

Ensure all four December 20 migrations are applied before deploying the current editor and home spotlight features. Existing recipes have null source URLs and recipe notes when these columns are added; no backfill is required.

| Field or operation | Contract |
| --- | --- |
| `recipes.instagram_url` | Optional canonical Instagram post/Reel/share URL (not media or caption storage); validated by the app and a database check. |
| `recipes.source_url` | Optional normalized HTTPS recipe website link, maximum 2,048 characters; separate from Instagram attribution. |
| `recipes.notes` | Optional recipe-level supplemental text, maximum 8,000 characters; separate from the private `recipe_notes` journal table. Nutrition is copied from source content, not computed. |
| `cookbook_spotlights` | One optional row per account, foreign keys to user and recipe with deletion cascade; RLS allows non-anonymous members to choose only owned recipes. Reset deletes the preference. |
| `random_cookbook_recipe(excluded_recipe_id)` | Security-invoker RPC returning a different owned recipe ID or null if none is available. The client persists the selected recipe as the spotlight. |

Source fields and recipe notes are mapped to `instagramUrl`, `sourceUrl` and `notes` in application recipe objects. They follow existing recipe read/write policies, appear on the detail page, and are included in recipe text shares. The source constraints validate stored URL shape; website fetching has separate server-side validation and network restrictions.

## Privacy and data ownership

- `recipes.is_public` is the authoritative visibility flag. The migration backfills only previously visible featured/admin-created rows; new recipes default to private. Guest readers get public rows; members get public rows plus their own private rows, minus their own `hidden_recipes` entries. Group/item policies and shared reviews inherit recipe visibility. Public rows are not deletable through the member delete action; permanent public deletion is available through the administrator catalog.
- `hidden_recipes` is an account-only exclusion table. The application inserts only a recipe ID, with the account derived from the session; the primary key prevents duplicates. The insert policy checks catalogue visibility through `catalogue_recipe_exists`, a security-definer helper, so hiding a recipe does not recurse through the member recipe policy. Removing a public recipe preserves its content, image and other members’ data. Restoring deletes only the current owner's exclusions. Favorites, collections and history references remain stored and become visible again on restore.
- The configured publisher UUID is explicitly enforced in the migration's database insert/update policies (matching the existing `NEXT_PUBLIC_ADMIN_USER_ID`). Review this UUID on the target database before applying the migration; change both settings through a trusted migration when transferring publishing authority. Ordinary members cannot turn on public/featured flags through the Data API.
- `visible_recipe_page` gives members a paginated visible library with `all`, `mine` (private owned), `public`, or `owned` (spotlight picker) filters. It runs as the caller and uses recipe RLS. Category counts and legacy ingredient search also run as the caller.
- Favorites, collections, cooking logs, private journal notes, account shopping lists and chat history belong to the account; do not duplicate recipes or expose these records in public shares. Guest shopping lists and per-tab cooking progress remain browser-side. Recipe-level `recipes.notes` are visible to anyone authorized to view the recipe and are included in its text copy; private `recipe_notes` journal entries are not.
- Reviews are private unless explicitly shared on public recipes; public aggregates count shared ratings. One member cannot author or alter another member's review.
- `cookbook_spotlights` stores at most one private recipe preference per non-anonymous account. Only recipes owned by the account can be selected; deleting the recipe or account removes the preference. `random_cookbook_recipe` selects a different owned recipe with no caller-supplied owner ID.
- The legacy `my_recipe_page` remains owner-scoped for compatibility; the current library uses `visible_recipe_page` with the same caller-derived identity.
- `sync_shopping_amounts` updates matching rows for the signed-in owner/recipe with an expected previous value; it preserves purchase status and does not edit recipes. Account shopping changes are distinct from guest local changes.
- The app uses `NEXT_PUBLIC_ADMIN_USER_ID` to offer admin public/featured controls. The migration enforces matching publishing authorization at the database level. Verify actual policies and grants on the target database before release.
- Chef chat route verifies an authenticated non-anonymous user; conversation persistence uses separate owner-scoped chat tables and RPC. Instagram screenshot import independently verifies an authenticated non-anonymous user and never fetches the supplied URL. Website import also verifies a non-anonymous user; it checks website policy and public IPv4 DNS addresses before sending bounded requests. Other AI routes require separate security review.

## Public catalog administration

- `public.admin_public_recipes` is a security-invoker RPC calling a guarded function in the **non-exposed** `recipe_admin` schema. Do not add that schema to the Data API exposed schemas. Only authenticated callers have execution grants; the implementation checks the exact existing administrator UUID and rejects anonymous sessions before any operation.
- This deliberately bypasses personal hide preferences for public catalog management only. Normal recipe visibility, personal hide/restore, and private user records retain their existing RLS policies. Update and delete require a currently public row; editorial updates preserve ownership and slug and replace ingredient/instruction groups atomically. Public creation forces administrator ownership and public visibility, regardless of client-provided fields.
- Global deletion cascades existing favorites, collections, history, notes and review references. Shopping list items follow their existing foreign-key behavior (recipe reference set to null). Storage files are retained when editing/deleting here, since another recipe might use the same photo.
- Review the deployment administrator UUID against the existing recipe visibility migration and `NEXT_PUBLIC_ADMIN_USER_ID`. Use a disposable staging database with the configured admin and one registered member for the authorization regression test.

## Verification

Use a disposable compatible database with migrations applied and fixture accounts/recipes. The provided psql tests are transactional/rollback-only or read-only; still **do not** point them at production. They depend on existing records rather than being a standalone seed suite. Inspect each test's fixture selection before execution.

Example with a test database connection string already set in your shell:

```bash
psql "$TEST_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/my_recipe_page.sql
psql "$TEST_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/sync_shopping_amounts.sql
psql "$TEST_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/recipe_content_notes.sql
psql "$TEST_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/cookbook_spotlight.sql
psql "$TEST_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/recipe_visibility.sql
psql "$TEST_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/admin_public_recipe_management.sql
```

| SQL test | Checks |
| --- | --- |
| [admin_public_recipe_management.sql](tests/admin_public_recipe_management.sql) | Admin-only catalog RPC, hidden public rows, cross-owner editorial updates, private isolation, atomic group/content updates, public create and global delete |
| [recipe_visibility.sql](tests/recipe_visibility.sql) | Guest, owner and second-account access, publish denial, per-account hide/restore, grouped content, counts, search and permanent deletion of private recipes |
| [favorites_collections.sql](tests/favorites_collections.sql) | User-scoped access and membership; needs two users and private/public recipes |
| [recipe_cooks.sql](tests/recipe_cooks.sql) | Cooking history access; private recipe, another user, shared recipe |
| [recipe_notes.sql](tests/recipe_notes.sql) | Note privacy and allowed recipe visibility; similar fixtures |
| [recipe_content_notes.sql](tests/recipe_content_notes.sql) | Recipe notes length, owner edit and public/private recipe visibility (rolled back) |
| [cookbook_spotlight.sql](tests/cookbook_spotlight.sql) | Account ownership, guest denial, surprise, reset and recipe deletion cascade; two fixture accounts |
| [shopping_list_items.sql](tests/shopping_list_items.sql) | Owner policies, source item behavior; two existing accounts |
| [recipe_reviews.sql](tests/recipe_reviews.sql) | Review authorship, visibility and aggregates |
| [public_recipe_groups.sql](tests/public_recipe_groups.sql) | Read-only public vs account group visibility |
| [my_recipe_page.sql](tests/my_recipe_page.sql) | Owner-scoped search, count, sorting and paging; two users and existing recipe |
| [sync_shopping_amounts.sql](tests/sync_shopping_amounts.sql) | Owner, recipe and previous-value checks, preservation of purchase state |

Run the JavaScript regression tests from the repository root:

```bash
node --test tests/*.test.mjs
```

They cover mocked Chef and import routes, source validation, recipe notes, spotlight selection, scaling, shopping logic, image intake and navigation without making live Supabase or OpenAI requests. Test the actual deployed authentication/recovery, RLS, RPC, image storage, and page behavior separately. Migration status and production data have not been inspected; the visibility migration and SQL tests require a compatible disposable database. Apply the migration and release updated frontend together; legacy clients cannot publish new featured recipes after the public constraint is added.
