# IronCalc architecture

[Product](PRD.md) · [Storage and migrations](DATABASE.md) · [Security](SECURITY.md) · [Release checks](TESTING.md)

## System overview

The web app and Android package run the same React screens. Each client owns its training and nutrition history. A set save, meal entry or review decision completes on that device. The only application backend is an optional read-only food lookup.

```mermaid
flowchart TD
    Web["Browser / installed web app"] --> UI["React screens"]
    APK["Android WebView"] --> UI
    UI --> State["Zustand and domain functions"]
    State --> Log[("IndexedDB in this client")]
    Web --> Cache["Service worker and Cache Storage"]
    APK --> Package["Packaged assets and native bridge"]
    UI --> Search["Food search"]
    Search --> Local["Local catalog and saved foods"]
    Search -->|Online request| API["GET /api/foods on Vercel"]
    API -->|Name| USDA["USDA FoodData Central"]
    API -->|Barcode| OFF["Open Food Facts"]
```

The shared diagram represents two independent installations. The browser origin and Android asset origin have separate databases. To move history, the user exports a JSON backup and confirms a merge on the receiving device.

## Technology choices

| Boundary | Current implementation | Reason |
| --- | --- | --- |
| UI | React 19, TypeScript, Tailwind CSS 4, project CSS, Framer Motion and Recharts | Shared interactions, charts and themes for both clients |
| Client state | Zustand 5, immutable domain updates and IndexedDB | Save without a network round trip and detect conflicting writes |
| Web build | Node 24+, Vite 8 and a generated service worker | Package the local catalog, fonts, artwork and lazy chunks with the release |
| Lookup | Node HTTP handler behind Vite middleware locally or a Vercel function in production | Keep provider-specific mapping and the USDA API key on the server |
| Android | Java WebView, native message ports, ZXing Core and Android SDK tools | Package the interface for offline startup and decode supported barcodes on the device |

See [package.json](../package.json) for ranges and [package-lock.json](../package-lock.json) for resolved dependencies. The [Android manifest](../android/AndroidManifest.xml) defines the default Android identity. A release tag can override the staged version.

**How the example cloud stack maps here.** Vercel hosts the static build and food endpoint. IronCalc has no Next.js application server, Supabase database, Clerk account, Stripe checkout or Resend email flow. Introducing sync would require decisions about identity, ownership, conflict resolution, deletion and offline behavior first. Payments and email are outside the current product scope.

## Folder tree

```text
IronCalc/
├── src/
│   ├── main.tsx, App.tsx           Startup, navigation and lazy nutrition screen
│   ├── ui/, styles.css             Shared controls, layout and themes
│   ├── workout/, load/, timer/     Session UI, calculator and rest
│   ├── analysis/, records/         Derived training views
│   ├── domain/, data/              Training logic, prescriptions and catalogs
│   ├── nutrition/                  Diary UI, recipes, checks, plans and reports
│   ├── state/, storage/            In-memory state and persistence
│   ├── backup/, export/            Full restores and shareable summaries
│   └── offline/                    Worker source and registration
├── api/, server/                   Vercel adapter and shared food handler
├── android/                        WebView, native adapter, manifest and build
├── public/                         Fonts, illustrations, icons and manifest
├── scripts/                        Worker generation and artwork tooling
├── tests/, docs/                   Executable checks and reference material
└── .github/workflows/              Tag-triggered Android release
```

## Five-step data flow

For a saved bench press set, follow these calls in order.

1. **Collect.** [SetEditor](../src/workout/SetEditor.tsx) reads the slot, converts form text to an entry and retains an edited set's ID, timestamp and exclusion flag.
2. **Validate and update.** [checkEntry and putSet](../src/domain/sets.ts) check load, reps and effort, then replace one indexed log position. [saveSession](../src/domain/session.ts) updates or inserts the session in a candidate library.
3. **Compute.** [results](../src/domain/records.ts) scores the candidate history to decide whether the saved set earns a new personal record. No separately persisted leaderboard needs updating.
4. **Commit.** [commit](../src/state/store.ts) blocks overlapping saves and calls [write](../src/storage/database.ts). One read-write transaction checks the stored revision and writes the whole candidate with the next revision.
5. **Reflect.** After transaction completion, the store publishes the new library and runs the success callback. On failure the current history stays in place. A storage failure offers retry. A revision conflict asks the user to reload.

## Startup and offline operation

- [main.tsx](../src/main.tsx) mounts the UI, starts hydration and registers the worker. [App.tsx](../src/App.tsx) waits for device data, retains the main training views and loads Nutrition on demand inside its own error boundary.
- [The worker builder](../scripts/build-worker.mjs) checks the Vite manifest and derives a version from asset bytes and worker source. [The worker](../src/offline/worker.js) precaches listed assets, maps navigation to the app shell and retires older caches for its scope. Live food requests are outside that list. Test the production preview for offline behavior.
- [The Android build](../android/build.ps1) substitutes adapters in a staging build for file export, barcode detection, screen wake and offline status. [MainActivity](../android/MainActivity.java) serves the packaged web content under a local HTTPS origin and forwards only the food lookup to the configured service. See [Android packaging](../android/README.md).
- [Food search](../src/nutrition/lookup.ts) sends an explicit query to the [handler](../server/food-lookup.mjs). A name and a barcode use different providers. The client validates the normalized result before use. Manual entry remains available during outages.

## Scalability and failure boundaries

| Pressure | Evidence to collect | Next step if needed |
| --- | --- | --- |
| Long histories | Measure hydration, set-save and restore times at 100, 1,000 and 10,000 synthetic sessions. Track serialized backup size. | Profile whole-record copying and sorting first. Consider multiple stores only with a transactional migration and rollback plan. |
| Growing asset catalog | Measure first offline installation bytes and successful cold opens after a cache update. | Compress the largest assets first. Preserve the promise that all 111 demos are available offline. |
| Provider demand | Distinguish local throttling from upstream limits using aggregate status counts. | A shared quota across concurrent instances needs a separate design. Avoid storing raw search terms. |
| Multiple writers | Reproduce a stale save in two tabs. Test repeated imports on a second profile. | Preserve the revision guard and merge preview. A cloud replica would need explicit conflict semantics. |
