# IronCalc

IronCalc is an offline workout and nutrition tracker for Android and the web. Plan a session, see which plates to load, log each set and track meals on the same device. No account required.

**[Open the web app](https://ironcalc-iota.vercel.app/)** · **[Download the latest Android APK](https://github.com/DhruvRai-learner/IronCalc/releases/latest/download/IronCalc.apk)** · [Installation guide](android/README.md#install-on-your-phone) · [Run locally](#run-locally)

## App previews

<p align="center">
  <a href="docs/screenshots/timer-375.png"><img src="docs/screenshots/timer-375.png" width="31%" alt="Rest timer set to 90 seconds with chime and Keep Screen Awake controls"></a>
  <a href="docs/screenshots/exercise-library-375-dark.png"><img src="docs/screenshots/exercise-library-375-dark.png" width="31%" alt="Dark mode exercise library with muscle and equipment filters and illustrated results"></a>
  <a href="docs/screenshots/diary-375.png"><img src="docs/screenshots/diary-375.png" width="31%" alt="Food diary showing daily calories, protein, carbs and fat against targets"></a>
</p>

<details>
<summary>Desktop previews · Load calculator and weekly check-in</summary>

**Load calculator** · An 82.5 kg bench press for eight reps gives an estimated one-rep max of 104.5 kg. For six reps, the nearest available load is 87.5 kg.

![Barbell loader showing a 20 kg bar with 25, 5, 2.5 and 1.25 kg plates on each side](docs/screenshots/load-1280.png)

**Weekly check-in** · Review four weeks of food logs alongside your weigh-in trend before deciding whether to change a target.

![Four complete tracking weeks and a graph of nine weigh-ins over 28 days](docs/screenshots/check-in-1280.png)

</details>

## Features

| Tool | What you can do |
| --- | --- |
| [Workout log](#log-your-first-set) | Generate a session for your equipment, goal and time. Record weight, completed reps, effort and notes for each set. Start a rest timer between sets. |
| [Exercise library](#exercise-demos) | Search 111 exercises by name and combine muscle and equipment filters. Compare two poses or play a looping demo offline. |
| Load calculator | Estimate a one-rep max, plan warm-up sets and see the plates to put on each side of the bar in kg or lb. |
| [Progress and records](#how-records-work) | Compare planned and completed reps, review volume by muscle and track automatic personal records. Bodyweight and high-rep sets have separate rep records. |
| [Food diary](#use-nutrition) | Search 12,827 local foods, scan a barcode or enter a label. Save recipes, weigh cooked batches and log leftovers by portion. |
| Weekly check-in | Review four full weeks of food logs and weigh-ins. Accept, edit or decline suggested targets in Guided mode. |
| [Backup and restore](#keep-your-history-safe) | Download your log as JSON, preview duplicates and resolve conflicts before merging a backup. |

## Exercise demos

In **Workout → Exercise library**, choose a movement and tap **Play demo**. You can also open a demo from the illustration on a workout card.

| Back squat | One-arm dumbbell row | Push-up |
| :---: | :---: | :---: |
| <picture><source media="(prefers-reduced-motion: reduce)" srcset="public/exercises/back-squat.png"><img src="public/exercises/back-squat.gif" alt="Barbell back squat"></picture> | <picture><source media="(prefers-reduced-motion: reduce)" srcset="public/exercises/one-arm-dumbbell-row.png"><img src="public/exercises/one-arm-dumbbell-row.gif" alt="One-arm row with a dumbbell and bench"></picture> | <picture><source media="(prefers-reduced-motion: reduce)" srcset="public/exercises/push-up.png"><img src="public/exercises/push-up.gif" alt="Bodyweight push-up"></picture> |

[Browse the illustrations](public/exercises/) · [Download all 111 exercises as SVG, PNG and GIF](https://github.com/DhruvRai-learner/IronCalc/releases/download/v1.2.0/IronCalc-exercises.zip)

## Open the app

- **Android 8.0 or newer** · Install the [signed APK](https://github.com/DhruvRai-learner/IronCalc/releases/latest). It includes the exercise demos, food catalog and barcode scanner. Looking up an unfamiliar barcode requires internet access.
- **Web** · Open [IronCalc](https://ironcalc-iota.vercel.app/) online once and wait for **Settings → Ready offline**. You can then use the workout tools, diary and guides without a connection.

The Android app and browser keep separate logs. To move your history between them, [export a backup and restore it](#keep-your-history-safe) on the other device.

## Log your first set

1. Start with the suggested **Push day**, or open **Workout setup**, choose the split, goal, equipment, duration and experience, then select **Generate workout**.
2. On an exercise, enter the working weight and tap **S1**. Confirm the actual weight, completed reps and effort. Add a note if useful. Select **Save set 1**. A check mark appears after the device saves the set.
3. Tap the rest badge to start that exercise’s timer. The header timer also offers presets, pause, reset, mute and **Keep Screen Awake**. Keep the app visible for the chime. A device can deny a wake request or suspend audio while locked.
4. Use **Calc load** to estimate a working weight. Choose any rep-max or warm-up row to see the plates per side. Switch back to **Workout** to continue.
5. Select **Finish workout** to save the session and open **Analyze**. For a correction, open **Workout → History**, choose the session and tap the saved set. **Current workout** returns to the active session.

For example, 60 kg for 8, 8 and 6 reps produces 22 reps and 1,320 kg of logged tonnage. A prescription of 3 × 8 at 60 kg remains 24 reps and 1,440 kg planned.

## How records work

- **Records** draws from saved sets and manual entries. The first performance establishes a baseline. A higher score earns a new personal record. Equal results keep the earlier best.
- A weighted single uses the actual load. For 2–15 completed reps IronCalc uses Epley, `load × (1 + reps / 30)`. Effort and the calculator’s formula selection affect estimates in **Load** only.
- Bodyweight exercises and sets above 15 reps earn rep records by exercise and load. Enter only added weight for bodyweight work. Zero added weight still counts for sets and reps.
- Enter the weight of **one dumbbell**. Paired volume counts both dumbbells. For a single-arm exercise, enter both sides. Tonnage includes every rep and the record uses the lower rep count.
- **Exclude** removes a workout set from record comparisons while retaining its workout volume. **Undo** reinstates it. **Delete** removes a manual entry. Sample records are a temporary preview.
- Add bodyweight in **Settings** to see ratios for lifts with a recorded best. Switch between kg and lb there. Saved loads retain the original values and units.

## Use Nutrition

1. **Diary** opens on today. Choose a meal and type a name or barcode. Select a food, check the preparation, and enter the amount actually eaten. **New food** accepts your own label. Use zero only for a known zero. Leave an unknown value blank. An all-blank label saves a draft. Open its portion to correct the label and save once.
2. **Recipes** stores templates. Add each ingredient and the finished yield in grams or servings. Choose **Cook batch** for a dated batch and update the actual ingredients and yield. Select that batch for leftovers. A quarter of a batch is 0.25 with **batch** selected as the measure. To define a katori, choose **Custom measure** and enter its weight for that particular food.
3. **Plans** previews a [sample schedule](docs/sample-meal-plan.json) or a file from the `sports-nutrition-coach` skill. Save selected recipes or the full schedule and grocery list. Edit or skip portions and choose **Log eaten** to record what you consumed. A planned meal by itself adds nothing to the diary.
4. **Targets** offers Diary only, Manual and Guided. Guided estimates are for eligible adults who opt in. Edit the estimate and approve it to start today. Switch modes without deleting past entries. **Guides** includes an offline portion comparison and notes on training, protein and supplements. With exclusions entered, suggestions stay off. Check actual ingredients and preparation.
5. **Check-in** accepts a dated weigh-in. Confirm each complete day in the diary when finished. The review uses the last four full Monday–Sunday weeks. Every week needs at least five confirmed dates with all four nutrients and three separate weigh-in dates. Expand a week to revisit an incomplete date. A Guided change also needs a comparable goal, a stable trend and a full week on the current target. Review any proposal and accept, edit or decline it. **Approve strength weight** separately copies a selected weigh-in into Settings. A later weigh-in does not change that setting.
6. For coaching in Codex, preview and copy or download **Summary** or **Detailed report**. The detailed version includes daily totals, gaps, dated weights and target history. Both omit individual foods, recipes, notes and workouts. Share only the report you choose. See [exchange formats](docs/nutrition-exchange.md).

**Online food search** sends a submitted term or barcode to the lookup service. Scanning requires permission, a secure context and browser support for barcode detection. Use typed digits or a manual label if scanning is unavailable. The local catalog contains 12,827 foods. New provider searches require internet access and are subject to quotas. See [food sources, limitations and configuration](docs/food-sources.md).

## Keep your history safe

Wait for **Settings → Ready offline** before relying on offline access. IndexedDB holds the log within this browser profile. Clearing site data, deleting the profile or losing the device can erase the log. Avoid private browsing for a lasting history.

**Back up regularly.** In **Settings**, choose **Download backup** and keep the JSON file somewhere private outside the device. It contains workout plans, saved sets, notes, history, custom lifts, manual records, exclusions, deletion markers, preferences and all nutrition history including targets, check-ins, recipes, cooked batches, saved foods, plans and weigh-ins. The file is unencrypted. A running timer stays on its device. The workout text, Markdown and records CSV exports are for sharing and omit data needed for a full restore.

**Restore or combine logs.** Choose **Restore from JSON** and review the merge preview. Identical entries are skipped. Matching IDs with different content keep the device version unless you choose the backup. This replaces the whole matching workout, including PR exclusions. Possible lookalikes with distinct IDs are kept separately unless you select **Skip this incoming copy**. If two unfinished workouts conflict, finish the current one and import again to recover the other. Choose whether to use backup preferences and select **Confirm merge**. Cancel leaves the log unchanged.

Version 2 backups include nutrition. Version 1 workout backups leave nutrition intact. Similar food portions with separate IDs are skipped unless you choose **Keep both**. Check **Review impact** for the affected food dates and the before and after weekly counts. A changed date reopens for confirmation. An intact new date can keep its confirmation. Restored targets are available as history and can be reopened in **Targets**. Restored check-ins do not apply decisions. The strength weight has its own opt-in checkbox, independent of general preferences.

If a save fails, keep the draft open and select **Retry** after addressing available storage. If another window saved a newer revision, note any unsaved input, reload and reapply the change in one window.

## Development and hosting

### Run locally

Use Node.js 24 or later with npm. From the repository root, run the following in PowerShell.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [the local preview](http://127.0.0.1:4173/) and keep the terminal open. Subsequent starts only need the preview command if the build is unchanged. Use the same address and browser profile each time. Changing the port, host, profile or browser opens a different local log.

### Commands

| Command | Purpose |
| --- | --- |
| `npm.cmd run dev` | Start Vite for development. Use the production preview to test offline startup. |
| `npm.cmd run foods` | Start just the optional loopback lookup service. Vite dev and preview already include lookup. |
| `npm.cmd run typecheck` | Check source code, tests and configuration with strict TypeScript. |
| `npm.cmd test` | Run the Node test suites. |
| `npm.cmd run build` | Generate the static site in `dist/` and its versioned offline cache list. |
| `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort` | Serve that build on the current computer. |

For a phone, serve the contents of `dist/` over HTTPS at a stable address. Serve `sw.js` with revalidation and keep the manifest, icons, fonts and hashed assets together. Open the site online once, wait for offline readiness, then use the browser’s install or Add to Home Screen option where available. Close all app windows and reopen to pick up a waiting update. Opening `index.html` as a local file bypasses the server needed for the app.

The app uses React, TypeScript, Tailwind CSS, Zustand, Recharts, Framer Motion, IndexedDB and a service worker. See the [verification report](docs/verification.md) for the tested environments and remaining device checks.

## Offline fonts

IronCalc bundles [Inter](public/fonts/OFL.txt) for the interface and [Geist Mono](public/fonts/GeistMono-OFL.txt) at weight 600 for workout totals, calculator results, analysis, personal records, the daily calorie readout and the expanded rest timer. Compact controls and units stay in Inter. Both WOFF2 files and their licenses are included in the offline cache. No font service is required.
