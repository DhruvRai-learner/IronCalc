# IronCalc security and privacy

[Architecture](ARCHITECTURE.md) · [Storage](DATABASE.md) · [Food sources](food-sources.md) · [Release controls](../android/README.md#signing-environment)

## Trust boundaries and authentication

IronCalc has no account system, login middleware or remote user-history API. Workout history, nutrition profiles, notes and weigh-ins live in the local app or browser profile. Protect access to that device. A person sharing the unlocked profile can access the same log.

| Boundary | Current control | Limit or required care |
| --- | --- | --- |
| Browser to lookup | [Vercel adapter](../api/foods.mjs) rejects requests explicitly marked `Sec-Fetch-Site: cross-site` with 403. The [shared handler](../server/food-lookup.mjs) serves GET requests. | Fetch metadata is a request signal. The endpoint remains public. Local Vite middleware calls the shared handler directly. |
| Browser to local log | Origin-scoped IndexedDB with revision checks | Revision checks prevent stale writes. They provide no user authentication or encryption. Avoid inserting untrusted HTML into the app. |
| App to backup file | User initiates export and reviews a restore candidate before writing | A backup is readable JSON containing sensitive history. Store it privately. Use synthetic data for bug reports and tests. |
| Android to native code | [MainActivity](../android/MainActivity.java) checks the local HTTPS asset origin, uses a message channel and disables direct file and content access in WebView settings. | Keep untrusted pages outside the privileged web context. Recheck permission and origin handling after bridge changes. |

If a future feature adds accounts, require server-side session validation and resource ownership checks for each private operation. Define sign-out, offline retention and deletion behavior before exposing any history remotely. No Clerk or equivalent middleware is deployed today.

## Input validation

IronCalc uses explicit runtime checks. Zod is not a dependency. Keep validation at each trust boundary even when the UI already checks the field. If a schema library is approved later, run the same acceptance and rejection fixtures against both parsers before switching. See the [OWASP input validation guide](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html).

| Input | What the code checks | Failure behavior |
| --- | --- | --- |
| Food query | The handler expects a trimmed `q` of 2–100 characters or a `code` of 8, 12, 13 or 14 digits. Supplying both is invalid. | Invalid query returns 400. Unsupported method returns 405. |
| Provider response | Fixed provider URLs, redirects rejected, bounded upstream wait, product-code comparison and normalized nonnegative nutrients. [Client lookup](../src/nutrition/lookup.ts) checks response type, food shape and matching barcode. | A missing product can return an empty array. A provider failure can return 502. Preserve manual entry and distinguish unknown values from zero. |
| Set entry | [checkEntry](../src/domain/sets.ts) enforces a finite valid load, whole reps from 1 to 999 per required side and effort in range. Bodyweight work permits zero added load. | Show the field problem and retain the editor. A manual record can omit effort. |
| Full backup | [BackupPanel](../src/backup/BackupPanel.tsx) checks a 50 MiB limit. [decode](../src/backup/format.ts) checks identity, version, IDs, relationships and nested values. | Reject malformed input before applying a merge. Revalidate the result and its revision before committing. |
| Meal plan | [Plans](../src/nutrition/Plans.tsx) limits files to 1,500,000 bytes. [parsePlan](../src/nutrition/exchange.ts) checks the format, version, identifiers, portions and references. At most 70 recipes and 140 scheduled items. | Display a preview only for valid plans. Importing a plan never logs consumption. |

## Secrets and data leaving the device

- **Client bundles.** Treat all public files, JavaScript, service worker assets and APK contents as inspectable. [Vite exposes client-prefixed values](https://vite.dev/guide/env-and-mode.html) in the build. Never put a credential in a `VITE_` variable.
- **Server configuration.** `FDC_API_KEY` belongs in the food handler's server environment. Without it the handler uses `DEMO_KEY`. `IRONCALC_CONTACT` supplies provider contact information. On Vercel the adapter can derive a fallback from `VERCEL_PROJECT_PRODUCTION_URL`. Avoid logging provider URLs because they may include the API key or a query.
- **Search.** A submitted term or barcode goes to the service and corresponding provider. Treat the query as potentially sensitive. The client omits credentials, referrer and cache use. The server sends `private, no-store`. This does not control infrastructure logs.
- **Camera.** [Scanner](../src/nutrition/Scanner.tsx) stops media tracks when the scan ends or the view closes. In Android, ZXing decodes frames locally. Denial must leave typed entry available. A barcode lookup sends the digits, never a camera image.
- **Android storage.** The [manifest](../android/AndroidManifest.xml) sets `allowBackup` and `usesCleartextTraffic` to false. The user can still export a full unencrypted backup through the system file picker.
- **Release signing.** Only the signing job needs `IRONCALC_KEYSTORE_B64` and `IRONCALC_KEYSTORE_PASSWORD` in the tag-restricted `android-release` environment. Base64 is an encoding. Never commit key material, export it in diagnostics or post it in chat. Verify the original certificate before distribution. Missing signing secrets must stop publication.

[vercel.json](../vercel.json) sets frame denial, MIME sniffing protection, no-referrer and a permissions policy restricting camera to self and disabling microphone and geolocation. Validate deployed headers independently after hosting changes.

## Rate limiting and idempotency

The handler counts GETs in one process. It accepts up to 30 in a window that resets after 60 seconds. Requests in that instance share the counter, including invalid GETs. Cold starts or multiple instances can produce separate counters. A 429 can also come from an upstream provider. Do not claim per-user limits or a deployment-wide quota. The upstream timeout is 6.5 seconds and the web client allows 8.5 seconds.

Repeated lookups can consume quota but do not write to the diary. Durable saves follow different rules.

1. [commit](../src/state/store.ts) refuses a second pending write. A revision mismatch aborts the transaction and requires a reload.
2. Editing a set replaces one slot position. A dated weigh-in reuses the existing ID for that day. Distinct portions can represent separate servings.
3. A repeated import skips identical entries. Review lookalikes and explicit conflict selections before applying a snapshot. Preserve deletion markers and recheck the preview revision.
4. For a future remote mutation, design authenticated ownership and replay handling before enabling retries. The current GET endpoint has no remote write operation.

## Reporting and release review

Report a suspected exposure through a private maintainer channel. Include the affected build, platform, operation and a minimal synthetic reproduction. Keep logs free of identifying data, reports, credentials and signing files. If a secret is suspected to have leaked, stop the affected release and coordinate recovery with its owner. Android signing identity affects whether existing installations can update. Never silently substitute a new key.
