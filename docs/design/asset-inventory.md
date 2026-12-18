# Artwork and asset inventory

## Reference review status

`docs/design/references/` was absent at `5feb127`, in the other local project checkouts and in available branch history. Remote branch heads matched known commits. The supplied attachment contained the written brief only. **No reference mockups or Milo character sheets were available for review.** Existing production illustrations were inspected separately. No artwork was created or substituted.

When supplied, log each filename, screen and viewport here. For each image record the reading order, relative space occupied by food and character, type hierarchy, palette, surface, navigation, controls, cards and edge ornaments. Identify reusable isolated art and accessibility changes. Compare Milo's proportions and expression across poses. Tie decisions back to the [design system](design-system.md) and resolve differences before final visual approval. Build layouts with HTML and CSS. Never ship a mockup as the page.

## Checked-in material

Paths below are relative to `public/` unless specified.

| Material | Observation and disposition |
| --- | --- |
| `logo-trr.webp` (80×90), `logo-trr.png` (664×746), `trr-logo.png` (400×363) | Navigation currently uses the small burgundy heart and recipe box. Retain the motif, assess larger source for high-density use and check the white outline alternate on dark surfaces. Typeset the name separately. |
| `favrecipebox.webp`, `recipebox.png`, `favicon.svg`, `icons/{apple-icon-180,icon-192x192,icon-512x512}.png` | Metadata uses the WebP. Manifest uses the three PNGs. Keep install identity. The 512 icon occupies roughly 752 KiB on disk, worth a later compression check. |
| `assets/lechef.{png,webp}`, `assets/chef-gusto-arms-crossed.{png,webp}` | Launcher uses spoon pose (300² WebP), About uses folded arms (400² WebP). Flat circular portraits with brown backing, white toque and red scarf. Neither establishes the requested Milo identity. Legacy only. |
| `assets/no-recipe.webp` (400×310), `placeholder.svg` | Laptop, printed recipe and vegetables in empty category. Generic fallback used by RecipeCard and referenced in form. Replace with related illustrated states. |
| `assets/worn-paper.webp`, `assets/worn-paper-optimized.webp` | Both 1380² with strong distressed edges. Global texture reference is commented out. Optimized variant occupies about 520 KiB on disk versus 452 KiB for the other. Prefer a small subtle repeat or plain cream. |
| `assets/lottie/Animation - 1751255045745.json` and `assets/lottie/chat-bubble/Animation - 1751394047556.json` | Loading and chat indicators. Preserve fallback text and cache behavior. Review for reduced motion. Lucide provides functional and category icons. |
| `app/fonts/` in repository | Local variable Playfair Display and Cormorant Garamond plus Crimson Text 400/600/700 WOFF2. Layout currently uses next/font/google for those families and EB Garamond. Verify weights, licensing and glyph coverage before consolidating. No script face required. |
| Recipe media | Runtime Supabase storage URLs and legacy data images. No curated dish photo set in public. Treat a photographed recipe page as a document. Do not assign unrelated food to a personal recipe. |

## Proposed art commissions

All entries below are missing or awaiting reference confirmation. Dimensions are production targets, not claims about supplied files.

| Priority and placement | Direction | Fallback until approved |
| --- | --- | --- |
| P0 Milo model and launcher | Establish expressive eyes behind round glasses, distinctive mustache, soft hat, cream jacket, burgundy apron and small gold emblem. Square portrait legible at 48px, transparent 256px export. | Labeled chef-hat icon |
| P0 welcome and Kitchen | Waist-up Milo opening a leather recipe journal, gaze toward the reader's page. Transparent 960px master export with safe crops for compact welcome and larger chat introduction. | Text greeting without portrait |
| P0 recipes and empty library | 4:3 ink drawing of a recipe card, wooden spoon and sprig. Separate open recipe box illustration for an empty shelf. | Typeset category with decorative rule |
| P1 Add | Matched pen and recipe page, camera and handwritten card. Separate 160px spot drawings. Reserve URL and paste concepts until supported. | Lucide icons and visible action labels |
| P1 ornament | Original herb sprigs, gold emblem, fine chapter divider, tiny seamless grain. Optional shallow kitchen vignette for About or guest welcome with clear text area. | CSS rules and solid paper |
| Future collections | Cloth spine and removable bookplate with live title, optional user-selected photo. Bookmark ribbon only for implemented favorites. | Omit until approved |

Keep source provenance and usage rights with each new asset. Use SVG for simple line work, compressed alpha WebP for painted figures and responsive Next Image sizes for photos. Reserve aspect ratios, lazy-load below the fold, prioritize only the visible lead and avoid downloading desktop scenery on phones. Compare page weight and layout shift with baseline. Hide decorative art from assistive tech, label the action itself and use meaningful alternatives for unique content. Keep all functional text live.
