# Testing IronCalc

[Product acceptance criteria](PRD.md) · [Release workflow](../.github/workflows/android-release.yml) · [Android checks](../android/README.md#release-checks)

## Local gates

Use Node 24 or later from the repository root. On a clean checkout, install the locked dependencies with `npm.cmd ci`. The commands below are for PowerShell. On other platforms use `npm` in place of `npm.cmd`.

```powershell
npm.cmd run typecheck
node --test tests/records.test.ts tests/nutrition-backup.test.ts
npm.cmd test
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Check each exit code before proceeding. The last command starts a long-running local server. Use the resulting [preview](http://127.0.0.1:4173/) for browser tests, then stop it. Keep test records in a fresh browser profile.

## Unit and integration coverage

The project runs `node:test` with `node:assert/strict`. The npm test script discovers `tests/*.test.ts` and `tests/*.test.mjs`. Jest and Vitest are alternatives outside the current toolchain. Add a small deterministic fixture to the nearest existing suite.

| Behavior | Representative checks |
| --- | --- |
| Training and records | [Sets](../tests/sets.test.ts), [records](../tests/records.test.ts), [units](../tests/units.test.ts) and [plates](../tests/plates.test.ts). Check paired load, unilateral reps, a tied best, exclusion, undo and unit conversion. |
| Exercise library | [Search](../tests/exercise-library.test.ts) and [artwork](../tests/exercise-art.test.ts). Match the exact filter intersection and the three files per built-in ID. |
| Nutrition | [Diary](../tests/nutrition-diary.test.ts), [plans](../tests/nutrition-plans.test.ts) and [review](../tests/nutrition-review.test.ts). Preserve unknowns, isolate batches and require four eligible weeks. |
| Restore | [Training merge](../tests/merge.test.ts) and [nutrition backup](../tests/nutrition-backup.test.ts). Cover legacy input, conflicts, confirmations, archived decisions and repeated imports. |
| Network and offline | [Food service](../tests/food-service.test.mjs), [lookup](../tests/food-lookup.test.ts), [worker](../tests/offline.test.ts) and [timer](../tests/timer.test.ts). Stub provider responses. A worker simulation alone cannot establish that a browser will reopen offline. |

## Playwright end-to-end check

Use an existing Playwright browser harness with a fresh context. Playwright is not installed by this repository and there is no `npm run e2e` script. The following JavaScript helper accepts a Playwright Page and a preview URL. It tests both filters, decodes a real GIF and recovers from an empty result.

```js
async function checkLibrary(page, baseURL) {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto(baseURL)
  await button('Exercise library').click()
  await page.getByText('111 exercises', { exact: true }).waitFor()
  await page.getByRole('searchbox', { name: 'Search exercises' }).fill('squat')
  await page.getByRole('combobox', { name: 'Muscle' }).selectOption({ label: 'Quads' })
  await page.getByRole('dialog').getByRole('combobox', { name: 'Equipment' })
    .selectOption({ label: 'Barbell' })
  await page.getByText('3 exercises', { exact: true }).waitFor()
  await page.getByRole('button', { name: /^Back squat/ }).click()
  await button('Play demo').click()
  await page.getByRole('dialog').locator('img[src$="back-squat.gif"]')
    .evaluate((image) => image.decode())
  await button('Stop').click()
  await button('Back to results').click()
  await page.getByText('3 exercises', { exact: true }).waitFor()
  await page.getByRole('combobox', { name: 'Muscle' }).selectOption({ label: 'Chest' })
  await page.getByText('No matching exercises', { exact: true }).waitFor()
  await button('Clear filters').click()
  await page.getByText('111 exercises', { exact: true }).waitFor()
}
```

Run the helper once online and once in a new tab in the same context with networking disabled. Keep the origin and port unchanged so the second tab uses the installed worker. Close the disposable context when done.

```js
const url = 'http://127.0.0.1:4173/'
const page = await context.newPage()
await checkLibrary(page, url)
await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
await context.setOffline(true)
await page.close()
await checkLibrary(await context.newPage(), url)
```

### Additional journeys

1. **Save and correct.** Log 60 kg for 8, 8 and 6 reps. Finish the session and reopen History. Change the last set to 7. Expect 23 total reps and 1,380 kg of tonnage, with three entries.
2. **Stale write.** Load the same test log in two tabs. Save in one, then try to save the stale draft in the other. Expect a reload instruction. After reload the first write must still be present.
3. **Restore and review.** Start with a synthetic week containing five confirmed dates and three weigh-ins. Import a changed meal on one confirmed date. Compare local and backup choices in Review impact. Taking the edit reduces that week to four complete dates. Cancel must leave five. Confirm the edited merge, reconfirm the corrected day and repeat the import to check for duplicates.
4. **Scanner fallback.** Deny camera access, enter a barcode manually and simulate unavailable lookup. Manual labels must remain possible. Check the real camera, file picker, Android Back and screen wake separately on hardware.

## Loading, empty and error states

| Trigger | Expected feedback and recovery |
| --- | --- |
| IndexedDB opens slowly | “Opening your training log…” precedes editable content. A failed open offers Retry. |
| Nutrition bundle is delayed or unavailable | “Opening diary…” precedes the diary. A load failure explains recovery and leaves Workout reachable. |
| No matching exercises | The dialog displays the empty message and Clear filters restores the full list. |
| Pending save or full storage | A second submission cannot duplicate the set. A failed write keeps the draft and exposes Retry. |
| Unknown food value, missing product or 429 | Keep unknown values distinguishable from zero. Offer local lookup or label entry without counting a nonexistent meal. |
| Invalid backup or stale merge preview | Display the reason and leave committed data unchanged. Review the latest data before trying again. |

## Accessibility

Use the [design breakpoints](DESIGN_SYSTEM.md#breakpoints-and-checks) in light and dark themes. Record the results for each platform and identify any checks that still need manual review.

- At 320 CSS px and separately at 200% text size, check reflow, clipping, long lift names and access to the last control above the bottom bar.
- Use only the keyboard to skip navigation, log a set, open a dialog and return to its trigger. Verify visible focus, Escape behavior and no focus behind a modal.
- With a screen reader, verify field labels, selected units, result counts, status messages and errors. Check that essential chart values are available in text.
- Check both themes against [WCAG 2.2 contrast guidance](https://www.w3.org/TR/WCAG22/#contrast-minimum). Aim for at least 4.5 to 1 for normal text and 3 to 1 for large text. Check non-text controls and focus indicators separately. Prefer 44 × 44 px for frequent touch actions.
- Enable reduced motion, confirm that library images start still and verify that playback stops on request. Confirm timer status is understandable with sound muted.

## CI gates and release evidence

The [Android release workflow](../.github/workflows/android-release.yml) runs on newly created version tags. It checks the version and ancestry on `main`, installs locked packages, runs typechecking and tests, builds an unsigned APK and checks its contents. Another job verifies the input, signs with the original identity and checks the certificate and alignment. Only the stable publishing job has release write access.

A `-verify` tag exercises the signing path and skips signed artifact upload and publication. Both signing secrets are required. Verify their availability through an authorized maintainer before relying on a release. Never use a production tag as a routine test. See the [release procedure](../android/README.md#publish-an-android-release).

The repository has no general pull-request workflow for the browser, accessibility or standalone web build checks above. Run applicable checks locally and record the commit, commands, test counts, browser or device, observed outcomes and skipped paths. Treat [earlier verification](verification.md) as historical evidence.
