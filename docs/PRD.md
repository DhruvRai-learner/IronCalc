# IronCalc product requirements

[Open IronCalc](https://ironcalc-iota.vercel.app/) · [Android installation](../android/README.md#install-on-your-phone) · [Acceptance tests](TESTING.md)

## Product overview

IronCalc is a strength training log and food diary for Android and the web. A lifter can choose a session, load a bar, record what happened and review meals on one device. The web app needs an initial online load. The APK ships with the app, food catalog and movement demos.

**Problem.** A workout plan can look complete even when the last set fell short. A nutrition log can look precise even when a label omitted a nutrient. Both errors can influence the next training or eating decision. Network access in a gym is also unreliable.

**Goal.** Make the next action easy between sets, preserve the evidence behind each record, and let the user decide when a recommendation or imported change should take effect.

## Who uses it

| User | Need | What a successful session looks like |
| --- | --- | --- |
| Lifter with limited time or equipment | Find a suitable workout and see how to perform a lift | Generate a 30-minute dumbbell session and find a replacement by muscle and equipment without a connection. |
| Lifter following progressive overload | Distinguish targets from completed work | Enter three different rep counts, inspect the total, and trace a personal record to its source set. |
| Cook or meal planner | Reuse a recipe despite changing ingredients and yield | Log leftovers from the correct batch after editing the recipe template. |
| Person reviewing a training block | Understand when tracking supports a change | See which week is incomplete, correct it and decide whether to accept a proposed target. |

## Core features and acceptance criteria

| Area | Required behavior | Example to verify |
| --- | --- | --- |
| Workout | Generate from split, goal, available equipment, duration and experience. Save load, reps, effort and notes per set. Allow later corrections. | Plan 3 × 8 at 60 kg. Complete 8, 8 and 6. The log shows 22 reps and 1,320 kg. The plan still shows 24 reps. |
| Exercise library and rest | Search 111 exercises, combine filters and open two still poses or an offline GIF. Support timed rest, pause, sound settings and optional screen wake. | Open a demo and return to the same results. Denying screen wake leaves the timer usable. |
| Load and records | Show warm-ups and plates per side. Derive records from completed work and manual entries. Keep calculator assumptions separate. | A first result sets the baseline. A tie preserves it. Excluding a later best restores the previous best while keeping workout volume. |
| Food diary | Search local foods, scan or type a barcode, or enter a label. Preserve confirmed zeros and mark unknown nutrients. | An unknown fat value leaves the day incomplete. Entering an actual zero clears that gap. A failed online lookup still allows manual entry. |
| Recipes and plans | Support custom measures, templates, dated batches, plan import and a shopping list. | Logging a quarter of a cooked batch uses its actual yield. Importing a schedule alone adds no calories to the diary. |
| Review | Provide Diary only, Manual and Guided modes. Show evidence for a recommendation and allow accept, edit or decline. | A weigh-in changes the review data. The strength setting changes only after a separate approval. |
| Continuity | Reopen saved sessions, export a full JSON backup and preview merges before committing. | Restore the same backup twice without multiplying identical entries. Canceling a preview leaves the original log intact. |

### Decisions that protect history

- A weighted single uses actual load. Weighted sets of 2–15 use the Epley estimate from completed reps. Bodyweight sets and sets over 15 compete on reps at a given load. For paired dumbbells enter one dumbbell's weight. For unilateral lifts use the lower side for the record and count both sides for volume.
- Review the last four complete Monday–Sunday weeks. Each needs at least five confirmed food days with all four nutrient totals known and three distinct weigh-in days. Guided recommendations also check goal continuity, time on target, trend stability and earlier decisions. Meeting the counts alone does not guarantee a suggestion.
- A changed diary date needs confirmation again. For example, reopening one of five complete days reduces the count to four. Show this change before a merge. Restored target history cannot silently replace a local approval.

## Success metrics

These are proposed release targets. Measure them in consented usability sessions or with synthetic fixtures. IronCalc has no built-in product analytics that establishes these results.

| Metric | Target | Measurement |
| --- | --- | --- |
| First set saved | At least 9 of 10 new participants within 90 seconds | Start on Workout after initialization. Stop at the first persisted set. Reopen to confirm it survived. |
| Offline task completion | All scripted cases pass on each tested platform | After setup, disconnect, restart, record a set, view a demo, log a local food and restart again. Record browser and device versions. |
| Integrity after restore | Zero unintended duplicates or lost confirmed values | Compare IDs, amounts, exclusions and day status before and after two imports of the same fixture. |
| Decision control | Zero unapproved target or strength-weight updates | Test incomplete weeks, decline, archive restore and separate weight approval. Compare settings before and after each case. |

## Scope and limits

No sign-in, billing, cloud sync or shared coaching account is required. Browser and Android logs are separate. Use a private backup to transfer them. New online product matches depend on a network and provider availability. Device support for wake locks, camera access and background audio varies.

## Engineering guides

[Design system](DESIGN_SYSTEM.md) · [Architecture](ARCHITECTURE.md) · [Database](DATABASE.md) · [Security](SECURITY.md) · [Code style](CODE_STYLE.md) · [Testing](TESTING.md) · [Agent workflow](AGENTS.md)
