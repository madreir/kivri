---
title: Quick start with signed OTA updates
description: Install the CLI, connect an existing React Native app and verify a signed update on iOS or Android.
---

Connect your React Native app to local Staging. Build it once, then change a line of text without reinstalling.

## Install the CLI [#install-cli]

Use **Node.js 24 and npm**. Run from the root of a clean app copy, next to `package.json`.

```sh
npm install -g --ignore-scripts @kivri/cli@1.0.0
kivri init --dry-run
```

Only the CLI is global. The second command previews the files, platforms and app versions without changing your project. Local Staging runs without Docker.

## Connect your app [#connect-app]

**Already have a Console project?** [Connect to that project](/docs/cli/#connect-a-console-project) instead of starting local Staging. If you have an existing OTA loader, [plan the transition](/docs/quick-start/#move-to-signed-ota) first.

If the plan lists the right platforms and versions, apply it and check the connection. In a standalone npm app the CLI installs the SDK locally.

```sh
kivri init
kivri init --check
```

Look for `Local Staging is ready`. The CLI connects the native loader and creates `nowpush.config.json`. Console and the device API run on separate local ports. **Keep this profile out of production.**

**No plan?** For Yarn, pnpm, Bun or a workspace, add `@kivri/react-native-sdk@1.0.0` to the app with its package manager and retry `kivri init --dry-run`. Automatic setup expects one registration in `index.js` and a standard Swift or Kotlin host. For a custom entry point, [configure the SDK manually](/docs/sdk/).

## Build once in Release [#build-release]

Choose one platform and follow the output of `init`.

- **iOS simulator** — with Xcode on macOS, run `(cd ios && pod install)` for CocoaPods or `npx --no-install react-native spm update` for SwiftPM. Use only the command the CLI prints.
- **Android emulator** — start the emulator and run the printed `adb reverse` command. It uses the device API port, which differs from the Console port.

Build and install your app in **Release** mode using your usual tools. Open it without Metro and note the original text. Debug builds skip OTA.

## Send the change [#send-update]

Change a visible string in JavaScript, for example to `Hello from Staging`. Leave the installed app in place. Check the target before submitting.

```sh
kivri deploy --plan
```

Check the platform, app version and `Staging`. The plan does not build, sign or upload. To check the signature before submitting, use the [release preview](/docs/cli/#deploy-from-the-app).

```sh
kivri deploy -i -c Staging
```

If prompted, type `ios` or `android`. Confirm with `y` only for the intended target. The CLI builds and signs one update. Note its label, usually `v1`.

## Verify the launch [#verify-launch]

With the default local profile, fully close and reopen the app to download the update. Check its state from the app root.

```sh
kivri status
```

Find the row for the platform you chose. A platform with no releases yet shows `empty`.

- `unseen` — no report yet. Wait for the first screen and run `kivri status` again. If nothing changes, check the Release build, network and [Android port forwarding](/docs/cli/#local-build).
- `staged` — the update is ready. Fully close and reopen the app to run it.
- `confirmed` — a launch was reported. Check that you see **Hello from Staging** and the same release label in `kivri status`.

If a trial exits before confirmation, the next launch restores the [last working bundle](/docs/sdk/#launch-recovery). For native changes, build a new binary with a new runtime.

**Finished testing?** Run `kivri init --stop` to stop local services. To restore unchanged project files, [undo the connection](/docs/cli/#disconnect-local). Keys and data remain on disk.

## After your first update [#own-server]

### Set up your own server [#server-and-keys]

[Create a Staging deployment and keys](/docs/server/#server-and-keys) for each platform. If a team already manages these, [connect to their Console project](/docs/cli/#connect-a-console-project) from a clean checkout.

### Release and rollback [#release-and-rollback]

After [linking your app](/docs/cli/#push-a-signed-update), you can send subsequent updates with a command such as `kivri push Wallet 1.0.0`. If a release fails, [pause new offers](/docs/rollout/#stop-or-recover) first.

### Targeting and flags [#targeting-and-flags]

[Limit a release to a group](/docs/rollout/#targeting-and-flags) or [change a feature flag](/docs/flags/) independently of the bundle.

### Match a crash report [#incident]

Use the package hash and a private source map to [locate a stack frame with `kivri trace`](/docs/doctor/#incident).

### Check data before rollback [#saved-data]

[Verify that the old code can read recent data](/docs/rollout/#saved-data). If it cannot, ship a compatible fix.

## Explore the demo [#run-the-local-demo]

[Open the Console demo](/demo/?lang=en) in your browser. Review a release and try a rollback with sample data. To see an update on a device, [try the timer app](/docs/sdk/#first-bundle-from-console).
