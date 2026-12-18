# The Recipe Room design system proposal

Phase 1 specification only. Derived from the written brief and existing assets. The mockups and Chef Milo reference are pending review. Revisit proportions, illustration style, type and palette against those images before implementation.

## A cookbook in use

**Every recipe has a story worth keeping.** Reserve this line for the inside cover, About and Milo's signature. Use **Your personal cookbook for the recipes you love.** as the guest introduction. On repeat visits, let the cook's own recipe title occupy the most prominent space after the masthead.

Picture a cream page with a fine double rule. The heart-shaped recipe box sits beside The Recipe Room in burgundy type. Below the rule, a short welcome shares a line with a small drawing of Milo holding his journal. Search and Add stay in reach. A wide dish photograph meets the recipe title across an open gutter. The next two recipes appear as smaller entries beside it. A sprig at the outer edge marks the start of the category index. A cook with one recipe gets one complete lead entry, with no empty frames.

## Token contract for Phase 2

`app/globals.css` is the active source. `design-system/tokens/colors.css` has conflicting defaults and no import found. Consolidate primitives there, layer semantic properties alongside them, import once through globals and alias old variables during migration. For example, map `--primary-color` to `--action` and `--foreground-color` to `--ink`. Keep Lumen's provider and control behavior, map supported styles at the boundary, and scope layout in CSS Modules. Check both portal and in-page controls. Retire duplicated literals after the last use.

| Proposed properties | Value | Role |
| --- | --- | --- |
| `--page`, `--surface`, `--inset` | #FBF3E4, #FFFCF6, #F1E2C8 | Paper, form fields and reading areas, chapter bands |
| `--ink`, `--ink-muted` | #38241B, #684F40 | Body, metadata and hints |
| `--action`, `--action-hover`, `--on-action` | #780B25, #4D0718, #FFFCF6 | Primary button, pressed/hover, label |
| `--rule`, `--border-control` | #C69A49, #82653A | Decorative hairlines, functional boundaries |
| `--focus`, `--focus-inverse` | #780B25, #FFFCF6 | 3px outline with 3px offset. Use a contrasting backing on imagery |
| `--olive`, `--clay` | #69754B, #B65C3C | Herb and pottery illustrations |
| `--success`, `--warning`, `--error`, `--info` | #536039, #984328, #780B25, #684F40 | Dark status text paired with icon and explicit wording |
| `--selected`, `--disabled-ink` | #F1E2C8, #684F40 | Selected uses check and burgundy border. Disabled uses native semantics and subdued surface |

Calculated solid-color contrast on cream is 13.26:1 for ink, 10.17:1 for burgundy and 6.85:1 for muted text. Gold is only 2.35:1, olive 4.48:1 and clay 4.15:1. Reserve these three for ornament. Darkened success and warning exceed 5:1 even on parchment. Recheck rendered interactions and texture overlays against WCAG 2.2 AA targets of 4.5:1 for ordinary text, 3:1 for large text and 3:1 for essential controls and graphics.

| Scale | Proposed tokens and use |
| --- | --- |
| Type | `--type-masthead` Playfair Display 700, clamp(2rem, 5vw, 4rem). `--type-title` Playfair 600, 1.75–3rem. `--type-card` Playfair 600, 1.25–1.625rem. Headings 1.15–1.25 line height with room to wrap. |
| Reading | `--type-body` Crimson Text 1.125rem/1.55, up to 65ch. `--type-step` 1.25rem/1.55. `--type-ui` system sans 1rem/1.5. `--type-caption` 0.9375rem/1.45. Use an italic serif signature pending artwork. |
| Space | `--space-1…8` in rem equivalents of 4, 8, 12, 16, 24, 32, 48, 64px. Use 8 within metadata, 16 within groups, 24 between cards and 32–64 between chapters. |
| Shape and depth | `--radius-photo` 4px, `--radius-control` 8px, `--radius-panel` 12px. `--shadow-page` 0 4px 16px rgb(56 36 27 / 8%). `--shadow-overlay` 0 12px 36px rgb(56 36 27 / 18%). Keep article pages flat. |
| Ornament | `--chapter-rule` two 1px gold strokes with 3px gap. `--paper-opacity` up to .04 for edge grain. One focal drawing per spread. Keep reading columns and inputs clear. |
| Motion | `--motion-feedback` 120ms, `--motion-enter` 200ms, `--ease-out` cubic-bezier(.2,.7,.3,1). Focus is immediate. Limit card lift to 2px on hover-capable devices. No blocking reveals. |

## Layout and interaction rules

- **Phone, below 48rem.** 16px gutters, compact wordmark with Add and avatar, full-width search, then the first saved title or empty action. Use one reading column and a compact list option. Collapse secondary art first. Provide jump links between Ingredients and Method. Test 320px and text enlargement.
- **Tablet, 48–64rem.** 24px gutters, two cards across, wrapping filter controls. Keep a single recipe column when two readable measures cannot fit. Verify 767/768/769px around the existing Swiper switch.
- **Desktop and wide.** Twelve columns in a centered 80rem maximum, 24–32px gutters. Home lead spans eight beside four for recent entries. Three or four library cards per row. Detail uses five columns for ingredients and seven for method. Limit editor line length and align short fields together.
- **Cards.** Use one native link to the slug with sibling controls. Preserve category and ownership text, hide empty metrics and avoid redundant image announcements. Use a 4:3 crop for food, fit whole scanned pages, and allow an uncropped detail view. Only a real saved state may use a bookmark toggle. No nested interactive elements.
- **Editor.** Keep title, category, ingredients and steps discoverable. Expand any optional section with saved data or errors. Label repeated rows and removal controls with section and position. Move focus predictably on insertion/removal. On failure retain values, associate messages and focus the first error. Announce successful creation after navigation.
- **Dialogs and chat.** Named dialog, focus entry, containment, Escape, focus return and scroll lock. Keep destructive confirmation separate from ordinary save. Announce complete assistant replies once, preserve manual scroll and expose progress without reading each token. Ensure mobile keyboards leave the composer visible.
- **Every route.** Skip link, one clear h1, ordered heading levels, visible text alternatives, 44px preferred touch areas, no hover-only tasks. Keep the launcher and update prompt clear of actions, including at zoom. Under reduced motion disable optional transitions, Lottie loops and animated scrolling. Keep static progress text.
