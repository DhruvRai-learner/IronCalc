# IronCalc code style

[Architecture](ARCHITECTURE.md) · [Testing](TESTING.md) · [Working agreement](AGENTS.md)

## TypeScript contract

Use Node 24 or later and the checked-in [TypeScript configuration](../tsconfig.json). It enables strict checking, unused-local and unused-parameter checks, isolated modules, explicit type imports and erasable TypeScript syntax. Vite builds the client. The compiler checks types with `tsc --noEmit`.

- **No new `any`.** Use `unknown` at untrusted boundaries and narrow it. Prefer a typed result, discriminated union or type predicate to a cast. The existing service worker event doubles in [offline.test.ts](../tests/offline.test.ts) use explicit `any`. Strict mode alone does not ban those annotations.
- Use `import type` or inline `type` imports. Include the source extension on relative imports. Reuse `Load`, `Unit`, `Library` and nutrition types instead of repeating their shapes.
- Distinguish zero, null and omitted fields. A zero nutrient is known, null represents missing data, and an optional field may be absent. A slot with a null log position has no completed set.
- Keep numbers unrounded until the documented calculation or presentation step. Preserve the saved load and unit when the display unit changes.

For example, a parser at a label boundary can distinguish an omitted measurement from invalid text. Validate the full food object separately.

```ts
function readNutrient(value: unknown): number | null {
  if (value === null) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw Error('Enter a nonnegative nutrient value or leave it unknown.')
  }
  return value
}
```

## Names and file conventions

| Kind | Convention | Existing example |
| --- | --- | --- |
| React component and file | PascalCase, `.tsx` | [ExerciseLibrary](../src/workout/ExerciseLibrary.tsx) |
| Functions and variables | camelCase, verbs for actions | `saveSession`, `currentTarget`, `findOnline` |
| Types and components | PascalCase, specific to their module | `Slot`, `Portion`, `Nutrition` |
| Domain or helper file | Lowercase or lower camel case, `.ts` | [exerciseSearch.ts](../src/workout/exerciseSearch.ts) |
| Deployment and Node scripts | Descriptive kebab-case, `.mjs` where already used | [food-lookup.mjs](../server/food-lookup.mjs) |
| Test | Feature name and `.test.ts` or `.test.mjs` | [nutrition-review.test.ts](../tests/nutrition-review.test.ts) |
| Exercise asset | Stable lowercase hyphenated ID, matching SVG, PNG and GIF | `back-squat.svg`, `back-squat.png`, `back-squat.gif` |

Follow nearby code. Use two spaces in TypeScript and JavaScript, single quotes for strings, double quotes for JSX attributes and no trailing statement semicolons. Keep Java and PowerShell in their existing styles. Avoid unrelated formatting churn.

## Client and server boundaries

| Where | Responsibility | Keep out |
| --- | --- | --- |
| [Domain](../src/domain/) | Pure calculations, immutable transformations, validation and unit conversion | DOM, storage transactions, network requests and UI state |
| [React views](../src/workout/) and [nutrition](../src/nutrition/) | Input drafts, accessible controls, user choices and rendering | Provider credentials and unconfirmed history changes |
| [State](../src/state/store.ts) and [storage](../src/storage/) | Hydration, revision checks, serialization and commit callbacks | Success feedback before a write completes |
| [Backup](../src/backup/) | Parse, validate and preview conflict choices | Side effects while previewing or canceling |
| [Server](../server/food-lookup.mjs) and [API](../api/foods.mjs) | Provider requests, normalization, limits and HTTP behavior | Training history, raw camera frames and client imports of secrets |
| [Android adapter](../android/bridge.js) | Platform-specific file, scanning and wake behavior | Duplicating record scoring or nutrition logic in Java |

## Change a behavior once

For a scoring change, start with a failing example in [records.test.ts](../tests/records.test.ts). Trace the editor, [sets](../src/domain/sets.ts), [record board](../src/domain/records.ts) and export callers. Keep calculator estimates independent from official records. Test the correction, exclusion and undo paths. Avoid storing a second copy of a calculated best.

For UI changes, reuse the theme tokens and shared controls in the [design system](DESIGN_SYSTEM.md). Retain labels, focus return and error recovery. For storage changes, agree on a [migration](DATABASE.md#migration-checklist) before editing.

## Atomic commits

1. Check `git status -sb`. Identify existing user changes and keep them separate.
2. Group a behavioral change with the regression test and directly affected documentation. Split unrelated cleanup or generated assets into independently reviewable commits.
3. Stage explicit paths. Inspect `git diff --cached` and run `git diff --cached --check`. Keep backups, builds, credentials and local settings out of the commit.
4. Use a short imperative subject such as *Preserve confirmed zeros when importing food labels*. Record the motivation and verification in the change description.
5. Run the [relevant gates](TESTING.md). Push, tag or publish only within the user's authorization. A version tag starts a release workflow.
