# M0 device tests (Android)

Two measurements in M0 need a real phone. Use a **preview** build (release mode, JS minified) for FPS; a development build is slower and not representative.

## Build
Every push to `main` builds a test APK on GitHub (workflow **Android APK**).
1. Open the repository → **Actions** → latest *Android APK* run (green ✓).
2. Scroll to **Artifacts**, download `semaver-apk-N` (a zip), unzip it, copy the `.apk` to the phone and open it (allow "install unknown apps" once).

You can also start a build by hand: Actions → Android APK → *Run workflow*.
Alternative with an Expo account: `npx eas-cli@latest build --profile preview --platform android`.

## 1. Town stress test (acceptance: smooth scroll with all 144 tiles filled)
1. Home → *Developer tools* → **Town stress test**.
2. Tap **Reset stats**, then pan continuously around the town for 20 s (pinch in/out a few times).
3. Note *UI fps*, *worst frame* and *jank %*.
4. Turn on **Animate all sprites** (redraws all 288 sprites every frame), Reset, wait 20 s, note values again.

Target: average ≥ 55 fps, jank ≤ 5 %. Below 50 fps → we reopen the Skia vs Godot decision (PLAN §3).

| Device (model, Android version) | Mode | Avg fps | Worst frame ms | Jank % |
|---|---|---|---|---|
| | static pan | | | |
| | animate all | | | |

## 2. Lock detection probe
Home → *Developer tools* → **Lock detection probe**, tap **Clear log**, then for each scenario come back to the app and read the last entry (green = not bitter, red = bitter).

| # | Scenario | Expected | Result |
|---|---|---|---|
| 1 | Press power button, wait 30 s, unlock | Screen locked · not bitter | |
| 2 | Press power, wait 30 min, unlock (acceptance: 25 min) | Screen locked · not bitter | |
| 3 | Home button, open another app 5 s, come back | Switched app · 5 s · not bitter | |
| 4 | Home button, another app 20 s, come back | Switched app · bitter | |
| 5 | Home, then press power within 10 s, unlock after 1 min | Screen locked · not bitter | |
| 6 | Screen times out by itself (don't touch the phone) | Screen locked · not bitter | |
| 7 | Pull down notification shade only | No background event | |
| 8 | Incoming phone call during probe (if possible) | Switched app (known limit, PLAN V7) | |

Please also note the phone brand: Samsung and Xiaomi handle background apps differently from Pixel.
