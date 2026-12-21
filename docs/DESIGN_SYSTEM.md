# IronCalc design system

[Product requirements](PRD.md) · [Main stylesheet](../src/styles.css) · [Nutrition styles](../src/nutrition/nutrition.css) · [UI primitives](../src/ui/Navigation.tsx)

## Brand and hierarchy

The slanted three-bar mark, bold Inter titles and orange actions identify IronCalc. Lead with the lift or meal, then the numbers a user needs to make the next decision. Put the unit beside the value. Use short verbs such as **Save set**, **Log food** and **Play demo**. Pair every color cue with text, a shape or a state.

<p align="center">
  <img width="30%" src="screenshots/timer-375.png" alt="Light rest timer with one primary Start action">
  <img width="30%" src="screenshots/exercise-library-375-dark.png" alt="Dark exercise library with filter controls above the results">
  <img width="29.79%" src="screenshots/diary-375.png" alt="Diary with calories first and three labeled macronutrient totals">
</p>

## Color tokens

The root element uses the light palette by default. [App.tsx](../src/App.tsx) sets `data-theme="dark"` from the saved preference. Use the existing semantic pairs when adding a screen.

| CSS token | Light | Dark | Role |
| --- | --- | --- | --- |
| `--paper` | `#f6f5f1` | `#121315` | Page and browser theme |
| `--card` | `#ffffff` | `#1b1d20` | Cards, dialogs and fields |
| `--ink` | `#171717` | `#f0efe9` | Primary text |
| `--muted` | `#57534e` | `#babbbd` | Supporting text and units |
| `--quiet` | `#737068` | `#b8b7b5` | Low emphasis details |
| `--line` | `#dcd8ce` | `#383b3e` | Separators and card borders |
| `--edge` | `#9a968b` | `#87878a` | Stronger control edges |
| `--wash` | `#f0efe9` | `#282a2e` | Inset groups |
| `--hover` | `#e6e3da` | `#34363b` | Hover surface |
| `--accent` | `#c84b24` | `#e56b44` | Primary action and focus indication |
| `--contrast` | `#ffffff` | `#121315` | Text on accent |

## Typography

The [bundled fonts](../public/fonts/) work offline. `--font-ui` is Inter, then Arial and sans-serif. `--font-readout` uses Geist Mono 600 before the UI stack. Body numerals are tabular. Reserve mono for prominent totals, timer digits and calculated results.

| Role | Base CSS size | Detail |
| --- | --- | --- |
| Page title | `clamp(38px, 4.1vw, 54px)` | Weight 760, line height 1.09. Small workout headers use `clamp(27px, 8.4vw, 36px)`. |
| Section / exercise / subsection | 20 / 22 / 19 px | Let long names wrap. |
| Summary number | 32 px | Keep the adjacent unit legible at narrow widths. |
| Body / summary control | 14 / 15 px | Body line height 1.45. |
| Metadata, standard buttons and labels | 13 px | Avoid relying on placeholder text as the field label. |

## Spacing and radius

For new layouts, start on an **8 px rhythm**. Use 8 px within a control, 16 px for a related group, 24 px inside a roomy card and 32 px between major sections. Use 4 px for optical adjustments. These are design defaults. Existing CSS also uses 7, 10, 14, 18 and 26 px gaps or insets. Preserve component-specific values when matching an existing screen.

| Element | Radius | Sizing |
| --- | --- | --- |
| Field and segmented option | 8 / 7 px | Standard fields are at least 45 px high. |
| Button and segmented group | 9 px | Base buttons have a 44 × 44 px minimum. Check overrides and the full hit area. |
| Card | `var(--radius)` = 14 px | 1 px line border |
| Dialog | 19 px | Base width `min(94%, 495px)`, max height 88dvh, internal scrolling. The library uses its own sizing. |

## Components and interaction

- **Btn.** Use `className="primary"` for the main action. A save shows pending feedback, rejects repeat submissions, then confirms only after the storage transaction completes. Preserve drafts on a failed write.
- **Modal.** Supply a visible title and accessible close control. Test Escape, focus return, and reopening. In the [library](../src/workout/ExerciseLibrary.tsx), Back returns from the demo to the filtered results before closing.
- **Select and segmented controls.** Keep labels visible and reflect selection with the native value or `aria-pressed`. Keep the data unit visible after switching kg and lb.
- **Status and motion.** Announce failures with an alert and confirmations with a status. Honor reduced motion. Exercise demos start on a still pose and offer explicit playback and stop controls.

### Icons and Lucide

`Icon` uses the local typed SVG path map in [Navigation.tsx](../src/ui/Navigation.tsx). The default is 18 px in a 24 × 24 viewBox, with a 1.8 stroke, round caps and `currentColor`. Decorative SVGs are hidden from assistive technology. Name the button itself, for example `aria-label="Close"`.

Lucide is an optional reference for future icons. It is not installed. Current names include `Workout`, `Load`, `Nutrition`, `Analyze` and `Records`. If a switch is approved, map those actions to the corresponding dumbbell, calculator, utensils, chart and trophy symbols behind the existing `Icon` API.

## Breakpoints and checks

| Viewport width | Expected behavior |
| --- | --- |
| Above 1080 px | Main wrapper caps at 1160 px. The standard two-column layout has a 346 px side rail. |
| 861–1080 px | The standard rail contracts to 305 px. The calculator has a separate layout. |
| 860 px and below | Main content stacks. Workout setup moves above the exercise list. |
| 759 px and below | Library results use one column. Filters stay above a locally scrollable list. |
| 740 px and below | Five destinations move to the bottom with safe-area padding. Nutrition adapts at the same threshold. |
| 540 px and below | Compact header and workout title. At 390 px and below the wrapper leaves 13 px per side. |

Check both sides of each affected boundary, 320 px reflow, 200% text and both themes. Test keyboard focus with the sticky navigation visible. See the [accessibility checks](TESTING.md#accessibility).
