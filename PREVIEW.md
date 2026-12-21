# NostalGem 2.0 development preview

The first milestone uses web version 1.20.0 and the same bundled frontend on Windows. The live site and APK keep their existing delivery paths.

## Find a show

Open **Menu → Tonight**. On now skips station breaks. Starting soon lists the next scheduled start per visible station in the next hour. Evening picks chooses the longest remaining program starting on each station between 7 and 11 PM local time. After 11 PM the list switches to tomorrow.

Select a show to join a current broadcast, start a recorded program immediately or set a reminder. **My reminders** lets you cancel a selection. Reminders belong to this device, appear while the set is on and never switch channels. A changed schedule can invalidate a reminder. When browser storage is blocked, reminders last only for this session.

In the guide, press **Info** or **I**, or tap the detail panel. A block of shorts opens as individual shows. **OK** on a guide cell still tunes directly.

## Test the Windows preview

On Windows with Rust stable (MSVC), Visual Studio C++ Build Tools, WebView2 and Node 22, run from the repository root:

```powershell
npm ci
npm test
npx --yes @tauri-apps/cli@2 dev
npx --yes @tauri-apps/cli@2 build --bundles nsis
```

The desktop preview workflow builds an unsigned test installer under `src-tauri/target/release/bundle/nsis/`. It uploads a short-lived artifact and the resolved Cargo lockfile. It does not publish a release. Pin the tested dependency versions and commit the validated lockfile before distribution.

The window can toggle always-on-top and fullscreen from the menu. It bundles the local interface and checks the published lineup like the Android fallback copy. Programs still need the network. The remote web player gets no native filesystem or shell permissions.

Before release, verify Archive playback, YouTube embed identification, phone pairing, pack import, both window toggles and offline startup on a real Windows machine. The web tests use simulated players. Personal media folders, era themes and automatic updates are future work.

## Android signing

This preview leaves existing sideload installations unchanged. Treat the historic shared signing key as public. Before broader distribution, prepare a separate private signing identity outside the repository, test migration and backup on a spare device, and document whether a new package or reinstall is required. Removing a file from the current tree alone cannot retire a key in repository history.
