# IronCalc verification

**18 December 2026 · Windows · Node 24.18.0 · npm 11.16.0**

The local production build passed the automated checks below. Browser tests used isolated profiles with synthetic workouts, food records and weigh-ins. The build was served locally. It has not been deployed publicly.

## Reproduce the build

Run from the extracted IronCalc directory in PowerShell. The clean install was performed in a separate copy with no preinstalled dependencies.

| Command | Observed result |
| --- | --- |
| `npm.cmd ci --no-audit --no-fund` | Exit 0. Installed 84 packages from the lockfile. |
| `npm.cmd run typecheck` | Exit 0. Strict TypeScript check with no diagnostics. |
| `npm.cmd test` | Exit 0. 37 tests in 21 files passed, none skipped. This includes three service tests. |
| `npm.cmd run build` | Exit 0. Vite 8.4.4 produced the static app and service worker with 15 precached assets, including the food catalog, both fonts and both licenses. No build warnings. |
| `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort` | Local HTTP 200. The browser registered the worker and loaded the app from the offline cache. |

The repository includes the Node tests in `tests/`. The browser checks used a separate Playwright and axe-core harness outside the project. Those tools are not required to run the app. The project has no separate lint command.

## Browser and screen checks

Chrome 159.0.8154.108 and Edge 160.0.4443.21 ran the production app in headless desktop browsers. Each row links to the Chrome opening screen. The initial suggested workout has zero completed sets and the personal record history starts empty.

| Viewport in CSS pixels | Light | Dark | Chrome and Edge |
| --- | --- | --- | --- |
| 375 × 844 | [Phone](screenshots/workout-375-light.png) | [Phone](screenshots/workout-375-dark.png) | Passed |
| 768 × 925 | [Tablet](screenshots/workout-768-light.png) | [Tablet](screenshots/workout-768-dark.png) | Passed |
| 1280 × 925 | [Desktop](screenshots/workout-1280-light.png) | [Desktop](screenshots/workout-1280-dark.png) | Passed |

The matrix covered Workout, Load, Nutrition, Analyze and Records in both themes, plus the set editor, timer and settings. The light theme checks included all six nutrition sections. Tests reported no horizontal page overflow, clipped headings or cards, undersized visible buttons, selects or summary controls below 44 × 44 CSS pixels, or unexpected console warnings and errors. Chrome also exercised the four original views at 640 CSS pixels. Nutrition was checked down to 320 pixels, including a run with enlarged text.

Axe-core found zero automated WCAG 2.0/2.1 A and AA violations in the scanned Chrome states at 375 and 1280 pixels. The 375-pixel context requested reduced motion. Keyboard tests covered Tab, Enter, Space and Escape, with focus returning to the Settings button, timer button and set selector. Accessibility still needs human review with assistive technology.

## Offline typography

After the font update, Chrome and Edge installed the production worker in fresh profiles. Each browser closed the initial tab and opened a new one with the network and ordinary HTTP cache disabled. The worker served both WOFF2 files. The app made no requests to other origins. The cache also contained both license files.

The browsers reported Inter for headings, the compact timer and units. They rendered Geist Mono SemiBold for the [expanded timer](screenshots/timer-375.png), workout totals, [calculator results](screenshots/load-1280.png), analysis and sample records. All four timer presets had equal text widths. Calculator values stayed intact at 320, 375, 541, 768, 861 and 1280 CSS pixels with inputs of 82.5 kg and 2,499.99 kg.

The assets are the Latin WOFF2 files from `@fontsource-variable/inter` 5.3.2 and `@fontsource/geist-mono` 5.3.1. Inter covers weights 100–900. Only weight 600 is needed for Geist Mono.

## Nutrition and restore checks

[Phone diary](screenshots/diary-375.png) · [Desktop diary](screenshots/diary-1280.png) · [Four-week review](screenshots/check-in-1280.png)

| Check | Observed result |
| --- | --- |
| Offline diary | Chrome and Edge reloaded offline, found the 12,827-food catalog, logged dal and a partial yogurt label, blocked confirmation, corrected the missing values and confirmed the day. A cooked batch, an imported schedule and an edited portion survived a backup round trip. |
| Portions and meal plans | Tests compared 225 g from 900 g and 1,200 g batches, checked saved katoris and distinguished a missing nutrient from zero. Selected recipes and a full plan imported independently. Importing the same schedule twice retained the actual portion. Grocery totals adjusted after a skip. |
| Weekly eligibility | In offline Chrome, changing a backed-up lunch from 150 g to 200 g showed 5/3 → 4/3 in the preview. After restore the day needed confirmation. Reconfirming it restored eligibility. Moving a meal reopened both dates in the unit tests. A week with only four confirmed days failed even with 20 days across the month. |
| Approvals | Isolated Guided fixtures began at 2,600 kcal. Accepting, editing and declining produced 2,700, 2,650 and 2,600 respectively. The separate 76 kg strength setting stayed unchanged. Manual and Diary only did not suggest adjustments. A separate strength approval copied a selected 80 kg weigh-in. |
| Restore conflicts | A previously removed workout that also resembled a saved one stayed removed by default. Selecting the backup restored it once. Cancellation preserved the export. Both choices retained the existing exclusion. A 75 kg backup did not override 80 kg on a device with no workouts. Another tab saving a weigh-in invalidated an older merge preview. |
| Migration and resilience | A library without nutrition opened with an empty diary. Version 1 and 2 backup decoding, repeated imports, invalid dates and duplicate weights were exercised. Restored targets appeared in historical reports without activating them. Blocking the nutrition JavaScript still allowed a workout set to be saved. |
| Reports and skill | Summary and detailed reports used the same review result. Tests checked that meal names stayed private. The personal skill passed `quick_validate.py`. Its example was accepted by the app’s plan parser. |
| Food service | Live public test queries returned results for USDA name search and Open Food Facts barcode lookup. `node --test tests/food-service.test.mjs` passed three tests. Browser fixtures exercised denied and successful simulated scans, camera cleanup, repeat barcode reuse, a bad serving, HTML responses and a late reply. The final export contained one confirmed portion. A failed offline lookup was saved as a draft and corrected after reload. |

## Workout and offline regression evidence

| Workflow | What was verified |
| --- | --- |
| Workout setup | Logic tests exercised all 1,344 split, goal, equipment, duration and experience combinations. Browser checks changed the filters, generated sessions, swapped a movement, opened the warm-up and rep guide and copied the workout. |
| Set history | Logged 60 kg × 8, reloaded and recovered the 480 kg set. Edited sets, finished a partial workout, opened it from History and returned to the current session. An aborted IndexedDB write retained the input and Retry succeeded. A stale window could not overwrite a more recent save. |
| Analysis | Verified 8 + 8 + 6 reps at 60 kg gave 22 reps and 1,320 kg against 24 reps and 1,440 kg planned. Checked volume thresholds at 3, 4, 10 and 11 sets and tested paired and asymmetric lifts. |
| Load | Changed the numeric weight, slider, effort, formulas, unit and all six bar choices. For each unit, all 12 rep-max and five warm-up rows loaded the expected displayed weight onto the sleeve, 34 selections in total. |
| Personal records | Entered and corrected working sets, observed a new record, excluded and reinstated a set, logged a custom lift, filtered and sorted history, copied CSV and removed a manual lift. Opened and exited the sample preview. Tested ties and high-rep scores. |
| Timer | Exercised all four presets, the exercise rest badge, pause, reset and persistence across views. Checked countdown math with simulated elapsed time. A muted expiry created zero tones and an unmuted foreground expiry created two. Simulated denied audio and wake requests left the app usable. |
| Restore | Exported a JSON file, merged it into an empty profile and compared the full data on re-export. Tested cancellation, an unsupported file and conflicting edits. Logic tests merged 40 sessions into two twice, with a stable result of 42, and covered active workouts and excluded entries. |
| Offline operation | Opened all four views after closing the tab and relaunching offline. Logged a second set offline and verified both survived reload. A local test host returned HTTP 503 during a worker update. The previous shell and chart remained usable offline. Retrying succeeded, retired the old cache and retained both sets. |

## Remaining checks on physical devices

Test the camera on supported phones with actual barcodes, including dim light, camera denial and manual entry. Automated scans used a simulated detector and video stream. Use HTTPS and check provider quotas before hosting online search. The skill was validated structurally and its file example was tested locally. Automatic discovery in a new Codex conversation was not exercised.

Before a mobile release, use an HTTPS test origin on a real iPhone and Android phone. Install to the home screen, open in standalone mode, log a set with the software keyboard visible, test file export and restore, then relaunch in airplane mode. Check text enlargement and screen-reader announcements. Test audible chimes after a gesture, a denied wake request, backgrounding and locking the screen. Desktop automation verifies the timing and audio calls only. A locked device can suppress alerts.

## Project contents

The archive contains the project source, screenshots and generated `dist/` build. It omits installed dependencies and test profiles.

| Area | Location |
| --- | --- |
| Project setup and startup | Root configuration and lockfile, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/ui/` |
| Exercise library and calculations | `src/data/`, `src/domain/` |
| Nutrition and optional food lookup | `src/nutrition/`, `src/data/foods.json`, `server/food-lookup.mjs`, [sources and setup](food-sources.md), [exchange formats](nutrition-exchange.md) |
| User features | `src/workout/`, `src/timer/`, `src/load/`, `src/analysis/`, `src/records/` |
| Durable state, backup and export | `src/state/`, `src/storage/`, `src/backup/`, `src/export/` |
| Installation and offline cache | `public/`, `src/offline/`, `scripts/build-worker.mjs` |
| Tests and instructions | `tests/`, [README](../README.md), this report and its screenshots |
