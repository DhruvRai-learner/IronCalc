# IronCalc for Android

Version 1.2.0 (3) · app.ironcalc.training · Android 8.0 (API 26) or later · target API 36

## Update from 1.0.0 or 1.1.0

Save a backup under **Settings → Download backup**. Open **IronCalc.apk** on your phone and choose **Update**. Keep the existing installation in place. This build uses the original package ID and signing certificate.

## Exercise library

In **Workout**, choose **Exercise library** beside **Exercises**. You can browse all 111 movements offline, including ones outside your current workout. Search by name, muscle or equipment. Combine the **Muscle** and **Equipment** filters to narrow the list. **Clear filters** resets both and clears the search.

Tap a result to see two still poses. Select **Play demo** to loop its GIF. Select **Stop** or either pose to stop playback. Android Back or **Back to results** returns to the same search and position. Press Back again to return to your workout. Browsing leaves the current workout and log unchanged.

The same demos are available by tapping illustrations in a workout. The drawings are stylized and omit fine details such as grip rotation and individual range of motion.

## Install on your phone

1. Transfer **IronCalc.apk** to the phone, for example by USB file transfer or Quick Share. Open the APK in Files and choose **Install**. Follow the Android prompts for that file source. Keep Play Protect on. A managed device or local policy can restrict direct installs. [Android installation help](https://support.google.com/android/answer/9457058?hl=en-IN)
2. Open **IronCalc**. The APK includes the app, fonts and food catalog. Use a current Android System WebView (Chromium 116 or newer) for the web features. This package uses Android WebView for the existing IronCalc interface and native Android code for permissions, file selection and barcode decoding.
3. If you have an existing log in a browser, open that copy of IronCalc and choose **Settings → Download backup**. Transfer the JSON file to the phone. In the installed app choose **Settings → Restore from JSON**, review the merge, then confirm. Targets and the bodyweight used for strength ratios need separate approval. The installed app stores its own log and does not sync with the browser.
4. Open **Nutrition → Log food → Scan**. Allow camera use while using the app. Hold the product upright and center the bars so that the entire number fits across the preview. Use the included EAN-13 test image on another screen, or enter 3017620422003. The online lookup should return Nutella. Check the label and save a portion.
5. Close and reopen in airplane mode. Look up that saved product and log a portion or a workout set. Unfamiliar products require a connection for lookup. Manual label entry works offline.

Back up regularly, including before uninstalling or clearing app storage. The exported JSON is unencrypted. Keep it private.

## Packaging and privacy

The APK serves packaged files under the WebView local HTTPS origin. Only the food request is forwarded by the native handler to [IronCalc](https://ironcalc-iota.vercel.app/). The handler sends the submitted food name or barcode. Camera frames are processed locally by ZXing Core 3.5.4. No camera image, weight history, meals or workout logs are added to that request. An online search can be subject to the providers' quotas. See the [food source notes](../docs/food-sources.md).

The app requests Internet and camera permissions. Camera access is optional. Android's document picker handles backups, meal-plan imports and exports without broad storage access. The screen-awake setting applies during a foreground rest timer.

The Android build adds its own adapters during Vite compilation. It leaves the web build and deployed service unchanged. The release includes the unchanged [ZXing Core](https://github.com/zxing/zxing/tree/zxing-3.5.4) dependency, its [license](vendor/ZXING-LICENSE.txt) and the bundled fonts with their respective licenses.

## Publish an Android release

Push the release commit to `main` first. Then tag that commit with a new stable version such as `v1.2.1`. Use one tag per push. The following commands create a real release.

```powershell
git switch main
git pull --ff-only
git tag v1.2.1
git push origin v1.2.1
```

The [Android release workflow](../.github/workflows/android-release.yml) runs only for newly created version tags. It checks that the commit belongs to the history of `main`, installs locked dependencies, typechecks, tests, builds and validates an unsigned APK. A separate runner signs the APK and checks the original certificate, package name, version and alignment. Only the publishing job can write releases. It checks the signed bytes before creating a release with **IronCalc.apk** and **IronCalc.apk.sha256**, then compares the uploaded digest with the signed artifact.

The workflow accepts three numeric components with no leading zeros. It sets the version in a temporary manifest, leaving the tracked manifest unchanged. The Android code is `major × 1000000 + minor × 1000 + patch`. Major is at most 2099. Minor and patch are at most 999 each. For example, `v1.2.1` produces version `1.2.1` and code `1002001`. Choose a newer version than the current stable release. Keep the original local signing files for future updates.

### Signing environment

The repository must have an [Actions environment](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) named `android-release` with a selected **tag** policy of `v*.*.*` and no branch policies. Limit tag creation to trusted maintainers. Inspect the workflow before tagging because a tag can carry changes to its own signing job.

An authorized maintainer must provision two environment secrets directly in GitHub using the original signing credentials.

| Secret | Required value |
| --- | --- |
| `IRONCALC_KEYSTORE_B64` | Single-line Base64 of the original PKCS#12 keystore containing the `ironcalc` alias |
| `IRONCALC_KEYSTORE_PASSWORD` | Original keystore password, also used by the key |

The local `.dpapi` file contains a Windows-protected credential and cannot serve as the password on the runner. Keep both secrets out of Git, logs and support messages. GitHub supports [local encryption with its CLI](https://cli.github.com/manual/gh_secret_set). The release job fails closed on missing credentials or a mismatched signing certificate. If a run fails before publication, correct the problem and rerun failed jobs in Actions while the tag and build artifacts exist. Do not move a published version tag.

### Test without publishing

Use a new tag ending in `-verify`, for example `v1.2.1-verify`. Push it to test the build and signing jobs. This suffix always skips uploading the signed APK and creating a release. After checking the [workflow run](https://github.com/DhruvRai-learner/IronCalc/actions/workflows/android-release.yml), remove the temporary tag from the remote and local checkout. Use `-ReleaseTag v1.2.1-verify` with the local build command below to test the same version locally. Use a scratch output path for verification builds.

## Rebuild

Use PowerShell 7 on Windows, Node 24, a JDK with javac, jar and keytool (JDK 17 recommended), Android SDK Platform 36 and Build Tools 36.0.0. From the source root containing package.json, set ANDROID_HOME to the SDK root and run the following.

```powershell
npm.cmd ci
npm.cmd run typecheck
npm.cmd test
./android/build.ps1 -WorkDir "$PWD/../android-build" -OutputApk "$PWD/../IronCalc.apk"
```

The script accepts explicit -Tools and -Platform paths to the build tools folder and android.jar. It checks the pinned ZXing hash, creates a new staging folder and packages only the app assets, native classes, resources and licenses. It runs signature, file alignment, launcher and embedded asset checks before writing the final APK.

The first run in a new work directory creates a private 3072-bit RSA signing key and a password encrypted for the current Windows account. The password is never placed in the build arguments. The key and password are excluded from the source archive. For this original build the work directory is **work/android-build** within the Codex workspace. Preserve its **private-signing** folder and Windows account for updates. Use the same directory and a higher versionCode for a future update. If only the source archive is available, a new key will be generated. Android cannot use a differently signed package as an in-place update. [Android app signing](https://developer.android.com/studio/publish/app-signing)

Release certificate SHA-256 fingerprint

```text
5abad86c0536e0394bd43d04ab67f7ac6fd5a536c8ed2619bdea5304032f86f0
```

## Exercise artwork

The source includes all 333 images in public/exercises. A normal APK build uses them directly. To regenerate the originals, use Node 24 with Chrome, FFmpeg on PATH and playwright-core available to Node. Run `node scripts/exercise-art.mjs` from the project root. Pass exercise IDs to regenerate a subset, for example `node scripts/exercise-art.mjs back-squat bench-press`. Set IC_ART_OUT to preview in another folder. These tools are only needed for regeneration.

## Release checks

The release passed the web typecheck, all 44 tests and the production build. Android SDK tools confirmed APK Signature Scheme v2 and v3, package identity, permissions and alignment. All 349 packaged assets matched their input hashes. A JVM test ran the compiled barcode reader against the supplied EAN-13 and a blank image. A desktop browser loaded the extracted APK resources with the network blocked. It opened all 111 exercise details, decoded all 333 images, combined filters with search and checked that Android Back restored results and scroll position. Separate checks covered importing a web workout backup, recording food, looking up a simulated scan online, rescanning offline and exporting data through a simulated Android message port. The test used the real compiled Java decoder. Installation, camera permission prompts, the system file picker and device-specific WebView behavior still need testing on a physical phone.
