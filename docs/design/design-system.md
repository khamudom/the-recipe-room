# The Recipe Room design system

The implemented visual language is a warm, illustrated cookbook: wine-red binding, cream paper, gold accents, expressive serif type, handwritten-style quotes and Chef Milo artwork. The app uses Lumen UI React for reusable UI primitives and CSS Modules for recipe-specific composition. This document reflects the checked-in implementation, not a new design proposal.

## Source of truth

- [Cookbook tokens](../../design-system/tokens/cookbook.css) define the current paper, binding, ink, type, spacing and motion values. [Global styles](../../app/globals.css) import them, alias older variables and define reusable cookbook classes.
- [LumenProvider](../../components/providers/LumenProvider.tsx) imports `@khamudom/lumen-ui-react/styles.css` and sets the light theme with global theme management disabled. The dependency is ^0.7.0. Keep the cookbook's appearance in app tokens and scoped styles; preserve library control contracts rather than creating duplicate primitives.
- `design-system/tokens/colors.css` contains older definitions and is not the active imported cookbook token source.
- Individual `*.module.css` files define page layout and scoped component styles. Shared implementations live primarily in [components/features/cookbook/](../../components/features/cookbook/).

## Active tokens

| Token | Value | Use |
| --- | --- | --- |
| `--wine` | #780b25 | Primary action, focus, accents |
| `--wine-deep` | #4d0718 | Headings, dark surfaces and hover states |
| `--cream` | #fff3dd | Light paper/foreground on binding |
| `--paper` | #fbecd6 | Paper surface |
| `--foil` | #f2c46d | Gold trim |
| `--gold` | #ae742a | Rules and decorative edging |
| `--ink` | #38241b | Reading text |
| `--page-texture` | Cream overlay + `grain.webp` | Subtle paper background |
| `--raised-paper` | #fffaf0 → #fcebd3 gradient | Panels and controls |
| `--binding` | #600216 → #920f27 → #610116 | Wine-red binding and actions |
| `--paper-shadow` | Two warm, low-opacity shadows | Elevated paper |
| `--book-radius` | clamp(14px, 2vw, 24px) | Panel corners |
| `--book-gutter` | clamp(14px, 3.7vw, 48px) | Page gutters |
| `--book-gap` | clamp(8px, 1.6vw, 20px) | Responsive spacing |
| `--book-focus` | 3px solid var(--wine) | Visible focus |
| `--book-motion` | 160ms ease-out | Local interaction transitions |

Gold and texture are ornamental; use dark text and a visible boundary for interactive content. Evaluate contrast in the rendered page, including imagery, gradients and enabled/disabled states. The solid palette alone is not an accessibility conformance claim.

## Typography

Root [layout](../../app/layout.tsx) loads checked-in Latin WOFF2 files through `next/font/local`, avoiding runtime font fetches.

| Role | Family |
| --- | --- |
| Cookbook masthead and chapter titles (`--book-title`) | Cormorant Garamond, Georgia, serif (normal and italic variable 300–700) |
| Cookbook reading text (`--book-text`) | Crimson Text, Georgia, serif (400, 600, 700) |
| Legacy header utilities (`--font-family-header`) | Playfair Display (400–900) |
| Standard form fields | System sans where defined by global cookbook styles |

Keep meaningful headings and labels as HTML, not baked into illustration pixels.

## Shared UI patterns

| Pattern | Implementation |
| --- | --- |
| Brand and chapter header | `Masthead`, `Sprig`, `Chapter`; illustrated chapter variants for journal, favorites, collections, history and profile |
| Navigation | `BookNavigation`: Home, My Recipes/Search, Add Recipe, Chef Milo, Profile/Sign In; mobile bottom bar and desktop side rail |
| Account panel | Controlled Lumen `Popover`, `PopoverTrigger`, `PopoverContent` with Avatar and Separator. Native links for navigation, buttons for actions. Not a details/summary disclosure and not an ARIA menu. |
| Language picker | Native select in the account popover for English and Spanish. It stores `recipe-room-locale`, updates the document language and refreshes the current route. |
| About | Lumen Dialog with focus return to the account trigger, scrollable body and branded headings; concise user-facing feature overview for guests and members |
| Confirmation and form controls | Lumen dialogs, alert dialogs, buttons, inputs and other primitives where used; native controls for simple contextual interactions |
| Paper surfaces | Global `.book-page`, `.book-width` (68rem), `.book-sheet`, `.book-panel`, `.book-action`; layout managed in modules |
| Recipe shelf | `CoverStory`, `RecipeShelf`, `RecipePhoto`; separate favorite action and native link, missing-image sprig fallback, grid/list and responsive horizontal shelf |
| Cookbook spotlight | CoverStory with a separate Lumen Popover, Menu/MenuItem controls and searchable visual picker Dialog; padded hover/focus targets, status/error feedback and focus return to options trigger |
| Recipe card | Shared `RecipeCard` composes Lumen interactive `Card`, `CardContent`, `CardHeader`, `CardTitle`, `CardDescription` and `CardFooter`. The recipe is a native link, with an independent favorite button; cookbook styles map to scoped Lumen card tokens. ChefHat, CookingPot and Users convey prep/cook/yield with screen-reader labels; `formatShortRecipeTime` abbreviates minutes for display only. |
| Recipe editor | Lumen form controls and native grouped fields; visible Servings, Prep Time and Cook Time labels with metadata icons; optional recipe notes below Description |
| Image intake | Shared PhotoUploader and useImageIntake support file picker, native camera, drag/drop and clipboard (keyboard paste fallback); one cover or multiple analysis images, busy/error states and preview/removal |
| Recipe import | Photo analyzer plus Instagram and website import panels; shared text-import styles, review notices and source fields in the editor. |
| Recipe detail | `RecipeFacts`, `RecipeMethod`, Lumen `Tabs`, serving controls, checklist, Add to Shopping List, cooking mode, source links, reviews and recipe-level/private notes |
| Loading skeletons | Shared `LoadingSkeleton` variants backed by Lumen `Skeleton` for stories, shelves, lists, forms and recipe detail first paints |
| Chef composer | Auto-growing multiline textarea with an optional browser SpeechRecognition control that follows the active app language |
| Guest chef access | Lumen Toast styled with raised paper and a separate `milo-signin.webp` portrait; nonmodal, status-announced, no auto sign-in |

Account popover items close on ordinary navigation, outside focus/click and Escape through component behavior; modified link clicks can open elsewhere without closing. About opens separately. Verify focus restoration and keyboard navigation when upgrading Lumen.

The guest chef toast has explicit sign-in, continue browsing and close actions. Escape dismisses it, restoring focus to the trigger when appropriate; outside clicks dismiss without taking focus or blocking the clicked action. Keep it anchored above mobile navigation or beside the desktop rail and preserve safe-area spacing.

## Layout and motion

- Home uses a full-width kitchen header/background within the available content area, with constrained inner art and content on wide screens; the recipe content below is centered and responsive. Do not constrain the entire header to the inner content max-width.
- At 900px the cookbook switches between bottom navigation and a side rail. Shared pages reserve space for navigation and safe areas. Auth and offline are standalone screens. Home and feature modules contain additional breakpoints.
- The root metadata and global CSS declare `color-scheme: only light`; the cream paper and wine binding remain unchanged when the browser or operating system prefers dark mode.
- Use responsive `next/image` sizes, avoid redundant artwork announcements, and keep meaningful information and controls outside decorative imagery.
- [PageTransition](../../components/ui/page-transition/page-transition.tsx) uses [usePageTransition](../../hooks/use-page-transition.ts) for directional 300ms slides. For eligible same-origin links and browser history navigation it captures the previous page as an inert, aria-hidden visual clone with duplicate IDs removed. It retains that layer during the incoming animation, then clears it. Reduced motion skips the effect; query-only navigation does not trigger a pathname slide. Direction rules live in `lib/page-transition.ts`: home-to-category and list-to-detail openings slide from the right, including repeat visits; returning from edit to detail slides from the left. Recipe openings slide in immediately with the current view, whether that is the loading skeleton or the loaded recipe.
- Use the centralized overlay scroll-lock helpers for dialogs and chat, and do not animate focus changes. Global reduced-motion styles suppress optional animation and smooth scrolling.

## Accessibility and validation

Treat the following as design/engineering requirements, not completed audit results:

- Prefer semantic HTML, label controls, use correct heading order and visible focus, and keep nested interactive elements separate. Avoid ARIA menu semantics for the account navigation popover.
- Aim for 44px touch targets, usable at narrow widths, enlarged text and zoom.
- Test native link activation, keyboard tab order, Escape, focus entry/return, dialogs, recipe tab arrows/Home/End, status announcements, and click-away behavior. Ensure cloned outgoing pages never appear in the accessibility tree.
- Check long titles, missing photos, compact metadata wrapping, camera/clipboard availability and errors, scrolling ingredients, spotlight menu padding and picker search/focus, About body scrolling, mobile keyboard overlap, safe areas and reduced motion.
- Verify WCAG AA contrast and reflow in the rendered interface; no full conformance test is recorded here.

See [asset inventory](asset-inventory.md) and [page inventory](page-inventory.md) for usage by route.
