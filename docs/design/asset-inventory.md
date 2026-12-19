# Artwork and asset inventory

The current application ships the illustrated cookbook artwork under `public/assets/cookbook/`. The December 2026 redesign established Chef Milo as the active identity. The old Phase 1 reference directory was not present at the time of the baseline audit; the following inventory describes files checked into the implementation, not independently verified original artwork provenance.

## Active cookbook art

Paths are relative to `public/`. The WebP illustrations are separate from live HTML labels and controls.

| Asset | Current use |
| --- | --- |
| `assets/cookbook/kitchen.webp` | Full-width illustrated home kitchen scene, with live masthead, welcome and search layered above it |
| `assets/cookbook/milo.webp` | Chef Milo launcher, chat introduction and About dialog |
| `assets/cookbook/milo-signin.webp` | Dedicated guest sign-in notification portrait, distinct from the home artwork and chat portrait |
| `assets/cookbook/recipe-room.svg` | Cookbook masthead emblem |
| `assets/cookbook/grain.webp` | Small repeating paper texture in cookbook tokens and selected panels |
| `assets/cookbook/profile.webp` | Profile chapter illustration |
| `assets/cookbook/favorites.webp` | Favorites chapter |
| `assets/cookbook/collections.webp` | Collections chapter |
| `assets/cookbook/history.webp` | Cooking History chapter |
| `assets/cookbook/journal.webp` | Journal chapter, reused by other personal surfaces |
| `assets/cookbook/room.webp` | Auth background and sharing/cooking preview fallback |
| `assets/cookbook/invitation.webp` | Empty cookbook cover-story invitation |
| `assets/cookbook/pen.webp` | Category/collection fallback illustration |
| `assets/cookbook/presenting.webp` | Cooking mode illustration |

The checked-in art is the production asset set. Local, untracked image-generation output is not an application asset unless intentionally reviewed, exported and committed to the correct public directory.

## Fonts and app identity

| Asset | Current use |
| --- | --- |
| `app/fonts/cormorant-garamond-latin-wght-{normal,italic}.woff2` | Variable Cormorant Garamond for titles and quotes, with checked-in license |
| `app/fonts/crimson-text-latin-{400,600,700}-normal.woff2` | Reading text |
| `app/fonts/playfair-display-latin-wght-normal.woff2` | Legacy typography utilities |
| `icons/recipe-room.webp` | Source artwork for the current app icon |
| `icons/recipe-room-32.png` | Browser favicon |
| `icons/recipe-room-180.png`, `icons/recipe-room-192.png`, `icons/recipe-room-512.png` | Apple touch icon and PWA manifest icons |
| `assets/lottie/Animation - 1751255045745.json` | Existing loading animation |
| `assets/lottie/chat-bubble/Animation - 1751394047556.json` | Chat loading animation |

Local fonts are loaded by `next/font/local` in the root layout. Preserve the manifest identity and check font licensing and glyph coverage when updating assets.

## Legacy material

The following artwork remains in the repository for older components or historical compatibility; do not use it as the basis for new cookbook screens.

- `logo-trr.{webp,png}`, `trr-logo.png`, `favrecipebox.webp`, `recipebox.png`: earlier brand/recipe-box assets.
- `favicon.svg`, `icons/favicon-32.png`, `icons/apple-icon-180.png`, `icons/icon-192x192.png`, `icons/icon-512x512.png`: previous icon artwork, retained for compatibility with cached installations.
- `assets/lechef.{png,webp}`, `assets/chef-gusto-arms-crossed.{png,webp}`: prior chef identity. Use the current Milo art instead.
- `assets/no-recipe.webp`, `placeholder.svg`: earlier empty/fallback artwork.
- `assets/worn-paper.webp`, `assets/worn-paper-optimized.webp`: earlier distressed paper treatment. Current pages use `grain.webp`.

Verify references before deleting legacy files. Do not rename persisted chat/storage identifiers solely to match the new display name.

## Runtime recipe media

Recipe cover images are stored in Supabase's `recipe-images` bucket and rendered from public storage URLs; older base64 records are also supported. Photo analysis may use a scanned recipe page as its cover. A recipe's row visibility is separate from the visibility of a public image URL. Do not treat a public URL as private storage for sensitive scans.

Use the actual recipe's image, or the neutral illustrated fallback when unavailable. Do not assign unrelated food photography to personal records.

## Asset maintenance

- Use compressed WebP for painterly artwork and SVG for simple vector marks. Keep aspect ratios, responsive image sizing and safe crops intentional. Prioritize the visible home/illustrated header; avoid unnecessary eager downloads.
- Keep artwork decorative unless it contributes unique meaning. Give functional controls text alternatives, not descriptions of their ornament.
- Do not ship full mockup images instead of live layouts or bake interface copy into illustrations.
- Record source/license/provenance for new assets and review rights before distributing. The repository inventory does not establish the origin or usage rights of every image.
- Check mobile and desktop compositions, loading, layout shifts, and reduced-motion alternatives for animated indicators.

See [design system](design-system.md) for color, typography and layout conventions.
