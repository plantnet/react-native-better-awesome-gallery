---
name: e2e-gate
description: Run the Maestro E2E suite against the example app on the iOS simulator and require it green before pushing a branch or opening a PR. Use this whenever the user asks to "push", "open a PR", "create a MR", "run the e2e tests", "check e2e before merge", or ships any change that touches src/, the example app, or gesture/animation behaviour — even if they don't mention E2E explicitly. Also use it standalone when the user just wants the E2E suite run.
---

# E2E gate (Maestro on iOS simulator)

Purpose: no branch gets pushed / no PR gets opened while the Maestro flows fail.
The flows live in `example/.maestro` and exercise the real gesture stack
(Reanimated + react-native-gesture-handler) that unit tests cannot cover.

## Preconditions

Check these first; fix or tell the user what is missing instead of failing mid-run:

- `maestro` on PATH (`which maestro`). Install: `curl -fsSL "https://get.maestro.mobile.dev" | bash`
- Xcode + CocoaPods available. CocoaPods needs a UTF-8 locale in non-interactive
  shells: `export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8` before anything that runs
  `pod install`, or it crashes with `Encoding::CompatibilityError`.
- A booted simulator (`xcrun simctl list devices | grep Booted`); boot one if needed.

## Steps

1. **Install example deps** if missing: `yarn --cwd example install`.
2. **Build & install the app** on the simulator: `yarn example ios`
   (runs `expo run:ios`; prebuild + pods happen automatically).
   Known quirk: the expo CLI sometimes exits 1 at the very end on
   "ensureSimulatorAppRunningAsync" — the app is still built and installed.
   Treat that specific failure as non-fatal if `example.app` was installed.
3. **Ensure Metro serves THIS project on port 8081.** A Metro from another
   project may be squatting the port — the app then red-screens with foreign
   file paths. Check `lsof -nP -iTCP:8081 -sTCP:LISTEN`; kill a foreign process,
   then start `npx expo start --port 8081` in the background from `example/`
   and wait for an `iOS Bundled … index.js` line before continuing.
4. **Relaunch the app** so it picks up the bundler:
   `xcrun simctl terminate booted com.awesomegallery.example; xcrun simctl launch booted com.awesomegallery.example`
5. **Run the flows**: `yarn example e2e:ios` (equivalent: `cd example && maestro test .maestro`).

## Gate rule

- All flows pass → proceed with the push / PR workflow (e.g. the branch-and-pr
  skill), and mention "E2E: N/N flows passed" in the PR test plan.
- Any flow fails → do NOT push. Take a simulator screenshot, diagnose, fix,
  re-run. Only override the gate when the user explicitly says to push anyway,
  and then record the failing flow in the PR body so reviewers know.

## Notes

- Flows assert on testIDs (`home_image_0`, `photos_counter`, `photos_next`,
  `photos_previous`, `photos_screen`, `home_screen`) and counter text like
  "1 of 10". If you rename these in the example app, update the flows in the
  same change.
- Debug builds need Metro alive for the whole Maestro run; keep the background
  Metro process running until the flows finish, then it can be stopped.
