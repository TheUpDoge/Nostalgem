# NostalGem 2.0 development preview

Version 1.24.0 offers 125 optional stations from 94 packs. See the [dial and source audit](packs/PACK-INDEX.md).

Try Menu → Mix with → Sin City colors. Compare red + blue and yellow + cyan on the same color film in Auto, Light and Full. Clear both filters in the picker. Try channels 033, 034, 052, 053, 065, 066, 073 and 074. In Video Club, check out a Robin Hood box, play into an episode, renew and resume. The Reading Room has 73 books and eight comics. Renew a book, check the stamp and return it. Confirm the saved page survives borrowing it again.

On TV, try VHS + Vaporwave, Matrix + Vaporwave and Stained glass + Sin City red. Compare Auto and Full on the same film, then pause, resume and change channels. Check 064, 072 and 092 with the expanded catalog off.

On a clean install close the welcome and choose **No**. Check that the 83 standard channels remain available after restarting. Choose **Menu → Expanded catalog → Yes**, then try CH 151, 167, 170, 182, 183 and 199. Verify that 111, 155, 172 and 202–204 still reach their original stations. In Menu → Recent channels, return to a previous station. Open Program source during playback and scan the code on a phone. Check rights and content before public release.

## Try the preview

The Android pull request artifact contains **nostalgem-preview.apk**. It installs as **NostalGem Preview**, uses a separate app ID and opens the bundled interface, even when the published website has an older version. Its settings are separate from the normal app. CI generates a temporary test signing key. A later preview may require removing the older preview first, which clears its settings. Production signing and startup are unchanged.

On Windows, extract the preview artifact and open **NostalGem_1.24.0_x64-setup.exe**. The installer is unsigned and shares the earlier desktop preview’s identity.

## Television eras

Open **Menu → Television eras** or press **E**. Select an era with OK. Choose **Watch TV** to close the menu. The set remembers the choice. Use **Cabinet** to keep the guide, banner and tuning sound while hiding the physical frame. **Original** restores the full-screen look. The + and − buttons change channels and SET reopens the selector.

Try **154** for Gulf Wire, **062** for Case Files and **204** for Carpathia. For a favorite chapter, open Find and search for Dracula. The 158 additional programs passed initial media range checks. Playback still depends on Archive availability and the device’s decoder. The broadcast clock may join any title in progress.


## Home Broadcast

1. Open **Menu → Home Broadcast**. Choose TV or radio. In the desktop app choose a folder, including subfolders. In a supported browser choose files or a folder.
2. Scan up to 500 matching files. For TV try MP4, M4V, WebM or MOV. For radio try MP3, WAV, M4A, AAC, Ogg, Opus or FLAC. Codec support depends on the player. The scanner skips unreadable metadata and clips shorter than one second.
3. Name the station and select **In order** for numeric filename order or **Shuffle** for a repeatable mix. The first program starts immediately. CH 300–399 share the guide, favorites, Find and Tonight. Station breaks follow each program.
4. Reopen **Home Broadcast** and pick a station to tune live, play a single title from the beginning or remove it. On Windows, **Rescan folder** picks up changes, lets you rename and reorder, then restarts the station clock. Reconnect a missing drive before rescanning.

The desktop app catalogs file paths, order, running times and start times in its local SQLite database. It reads the original files in place. Removing a station deletes its catalog entry and leaves media untouched. Restart the app to clear session file grants. Browser stations use temporary object URLs and disappear on reload. Favorites, reminders and diagnostic history use ordinary local settings. Paired phones can see station and program titles. Local media is never uploaded or served to other devices.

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

The window can toggle always-on-top and fullscreen from the menu. It bundles the local interface and checks the published lineup like the Android fallback copy. Programs still need the network. Folder selection happens in a native picker. The renderer has no general filesystem or shell commands.

Before release, verify Archive playback, YouTube embed identification, phone pairing, pack import, both window toggles and offline startup on a real Windows machine. The web tests use simulated players. Verify a local folder with a mix of playable and broken files, restart offline, test seeking and rescan, then remove the station and confirm the originals are intact. Era themes and automatic updates are future work.

## Android signing

This preview leaves existing sideload installations unchanged. Treat the historic shared signing key as public. Before broader distribution, prepare a separate private signing identity outside the repository, test migration and backup on a spare device, and document whether a new package or reinstall is required. Removing a file from the current tree alone cannot retire a key in repository history.
