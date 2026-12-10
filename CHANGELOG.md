# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.1.0] — Night brew, demlik chain, home-screen widget — 2026-12-10

### Added
- **Gece demi (night brew)**: a 15, 30 or 45-minute wind-down brew before sleep. The brewing screen switches to a very dark palette (still WCAG AA), the samovar sound fades to silence over ten minutes, and no "ready" notification rings. A finished night brew greets you with "Good morning" and brings one extra material.
- **Demlik chain**: 2, 3 or 4 rounds of 25 minutes with 5-minute breaks. The break ends by itself and the next round counts from the end of the break even if the app was asleep; every round and break-end notification is planned up front. Skip the break or end the chain from the break screen. Pouring out or a bitter round ends the chain. Finishing every round gives +10 leaves.
- **Home-screen widget** (own Kotlin code in `modules/steep-focus`, no new library): today's cups and minutes, the current streak, and a "Brew 25 min" button that opens `semaver://brew?start=25` and starts a brew. Follows the app language and light/dark mode; the day rolls over at 04:00 as in the app. Settings has an "Add the home-screen widget" button (launcher pin dialog).
- Brew screen: brew type chips (Single / Chain / Night).
- Two new badges: **Moonlit** (5 night brews) and **Long chain** (all 4 rounds); 21 badges in total.
- "Ready" notifications carry an id prefix, so they are cancelled correctly even after the app process restarts.
- 213 JS tests and Kotlin unit tests for the widget day/streak logic.

### Known issues
- The night brew dims the app, not the system brightness (that needs `expo-brightness`, a new library).
- The widget refreshes when the app changes something and every 30 minutes; right after 04:00 it can show yesterday's cups for up to half an hour.
- Starting a brew from the widget skips the notification permission question (it uses whatever was granted before).

## [1.0.0] — Advanced features and store prep (M5) — 2026-12-10

### Added
- **Focus labels**: tag a brew as Study, Work, Reading, Creating or Rest; the Journal shows where your phone-free minutes went over the last 30 days.
- **19 badges** (streaks, total hours, long and early/late brews, village, stories, blends, orders, festivals). Kept forever once earned; new ones appear on the result card.
- **Monthly calendar** heat map in the Journal, with previous/next month.
- **Share my journal**: a plain-text summary (totals, streak, blends, badges, labels, recent brews) through the system share sheet.
- **Samovar sound** while brewing (off by default): a soft procedural simmer, own work under CC0 (`scripts/generate-simmer.py`).
- **Store kit** in `docs/store/`: Play listing EN+TR, privacy policy and terms EN+TR (drafts with placeholders), filled Data safety table, reviewer notes, release checklist, feature graphic and captioned phone screenshots (`scripts/store/make-graphics.py`).
- Production and preview builds hide developer tools; the microphone permission that expo-audio would add is blocked.
- 183 unit tests.

### Known issues
- The samovar sound plays only while the app is open; it stops when the screen locks (background audio would need a foreground service, which Play reviews strictly).
- Privacy policy and terms are drafts: fill in the developer name, contact e-mail and governing law, and have them reviewed.
- In-app purchases (RevenueCat) are not included; that needs a pricing decision and a new library.

## [0.5.0] — Local rhythm and seasons (new M4) — 2026-12-10

### Changed
- **No accounts, no cloud, no shared pot** (decided 2026-12-10). Semaver is fully offline: everything stays on the phone. Removed the Supabase client, migrations, pgTAP tests and the database CI job. PLAN.md is now Rev. 4 and M4 is "Local rhythm and seasons".

### Added
- **"A call came in?"**: when a brew turns bitter because you were in another app, you can undo it once a day and the brew carries on (PLAN V7: Android shows an incoming call as an app switch, and we do not ask for the phone permission).
- **Festivals** (`content/seasons.json`, zod-validated): New Year, Lunar New Year, Nowruz, Eid al-Fitr, Hıdrellez, Eid al-Adha, International Tea Day, Diwali, Christmas. On those days the Brew screen shows a festival card and the first full brew brings one extra material.
- **Seasons in the village**: a light wash over the grass follows the real season (snowy winter, golden autumn).
- **Weekly chart** on the Brew screen: phone-free minutes for the last seven game days, each bar readable by screen readers.
- **Daily reminder** (off by default): one gentle notification at 08, 12, 17 or 21 o'clock, skipped on days you already brewed. Permission is asked when you turn it on.
- **Delete my data** in Settings: erases brews, village, stories and settings after a confirmation, cancels notifications and forgets the anonymous analytics id.
- 172 unit tests (rescue, festivals, reminder timing, weekly chart, settings screen).

### Known issues
- Moving festival dates (Eid, Lunar New Year, Diwali) are listed through 2027; a test fails in 2028 as a reminder to add the next year.
- The reminder and festival texts in Turkish have not been proofread by a native editor.

## [0.4.0] — Guests and stories (M3) — 2026-12-10

### Added
- **Guest stories**: Mira, Tomas and Ines each have a 12-page story (36 pages), written in English first and translated to Turkish. The three stories link up: an old tea garden, a torn village chronicle and where Mira really comes from.
- Page unlocking (PLAN V10): every completed brew opens the next page of the story you follow. If you follow no one, the newest guest with pages left moves on. Bitter or poured-out brews open nothing. Once every story is read, a completed brew gives one extra material instead.
- Story reader: opens at the first unread page, previous/next, follow or stop following, scales with system font size, headings and buttons labelled for screen readers.
- Journal now starts with a Guests section: pages unlocked, new-page badge, which story is moving on, and which building brings a guest who has not arrived yet.
- Result card shows the page a brew opened, with a "Read it" button.
- Content checks in tests: schema, 12 pages per guest in every language, word range (EN 80–120, TR 50–120), no untranslated pages.
- Developer tool: "Open the next story page" (dev builds only).
- 154 unit tests.

### Changed
- Saved data version 3 (story progress); older saves start with no pages read.

### Known issues
- The Turkish story text has not been proofread by a native editor yet.
- No character portraits yet; guests appear only as text.

## [0.3.0] — Village building (M2) — 2026-12-10

### Added
- **Village building**: eight buildings in unlock order (tea stove, flower bed, fountain, bakery, cat house, library, vegetable patch, tea garden bench) with the PLAN section 8 costs. Catalog lives in `content/buildings.json`, validated with zod.
- Placement mode: the outline starts at the free spot nearest the centre; tap a tile or drag the outline to move it, rotate a quarter turn, green/red footprint for valid/blocked spots, collision and bounds checks on the 12x12 grid.
- Select a building on the map or in the list: level up (level 2 = leaves x2 + 2 materials, level 3 = x3 + 4; taller box and level pips), move or rotate for free.
- Guests arrive with their buildings: Mira with the tea stove (free, placed on day 0), Tomas with the bakery, Ines with the library. Daily orders now come only from guests who live in the village.
- Daily goal material: the first completed brew of each day also brings one material for the next building ("1 bag + 1 goal"), so a single 25-minute brew a day opens a new building every day of the first week.
- Economy simulation (`src/features/town/simulate.ts`) runs light/regular/heavy players for 30 days with the real reward and build rules, checked in tests.
- Village map is static (no idle redraw); accessible building list as an alternative to the map; two columns on tablets (map + panel).
- Developer tool: "Add test materials" (dev builds only, hidden when `EXPO_PUBLIC_SHOW_DEV_TOOLS=false`).
- 133 unit tests (catalog, placement, town operations, simulation, placeholder geometry, village screen flow).

### Changed
- Saved data version 2: older saves get the tea stove automatically.

### Known issues
- Buildings are geometric placeholder boxes until illustrated sprites exist; there are no characters walking yet.
- Story pages are not written yet (M3).
- Placement drag is untested on real touch screens; the emulator test uses taps and buttons.

## [0.2.0] — Semaver — 2026-12-09

### Changed
- Renamed the app to **Semaver** (Android package `app.semaver.focus`, scheme `semaver`). New samovar icon, adaptive icon and splash.
- Navigation is now four tabs: Brew, Village, Journal, Settings. Developer tools moved under Settings.

### Added
- Real brewing loop: duration presets (25/50/90) and custom 10–180 min, animated Skia samovar that fills a tulip glass, countdown on the monotonic clock, "pour it out" with confirmation.
- Bitter rule live: leaving for another app for more than 15 s turns the tea bitter (half reward); locking the screen never does. Reboot-safe (credits up to the last checkpoint).
- Notifications: "your tea is getting cold" only when you switch apps (not when you lock), "your tea is ready" at the end. Permission asked just in time with an explanation.
- **Blend journal**: 23 blends decided by brew length × time of day × season (+ First Pour, Patience Brew, Bitter Lesson). EN + TR names and notes.
- **Guest orders**: a daily request from Mira, Tomas or Ines (length + time of day); fulfilling it gives a bonus.
- Rewards: 0.4 leaves/min, one material per full 25 min from a fair shuffled bag, first-brew-of-the-day, new-blend and order bonuses. Result card with breakdown.
- Stats: today, this week, current streak (game day rolls over at 04:00).
- Three-step onboarding before the privacy choice.
- Emulator smoke test on GitHub Actions (API 34) with screenshots of every main flow.
- 106 unit tests (brew store with mocked native signals, settle, economy, blends, orders, stats, calendar).

### Known issues
- Story pages for the guests are not written yet (planned M3).
- Ready notification timing on Android may be late by a few minutes (inexact alarms); rewards are unaffected.

## [0.1.0] — M0 — 2026-12-09

### Added
- Expo SDK 58 project (TypeScript strict, Expo Router, New Architecture), ESLint + Prettier, Jest + React Native Testing Library, GitHub Actions CI.
- Design tokens with light/dark palettes; automated WCAG AA contrast tests.
- i18n with English (default) and Turkish, device-language detection and in-app override; key/placeholder parity tests.
- Settings store persisted in MMKV; first-run opt-in privacy consent screen (analytics and crash reports off by default).
- Consent-gated PostHog analytics (typed event list, no PII, bucketed durations) and Sentry crash reporting.
- Lazy Supabase client (app runs fully offline without configuration).
- `profiles` migration with RLS, auto-profile trigger and pgTAP tests; local DB test runner.
- `steep-focus` local Expo module (Android/Kotlin): `elapsedRealtime` monotonic clock, boot count, screen off/on/user-present receiver, app background/foreground signals with screen state, signal ring buffer.
- Pure, tested session logic: lock vs app-switch classification with 15 s grace, reboot-safe monotonic elapsed time.
- Isometric math (2:1, 128×64 tiles) with tests; Skia Atlas stress scene (144 tiles + 144 buildings = 288 sprites) with pan/pinch; UI-thread FPS meter.
- Developer screens: town stress test and lock-detection probe.
- EAS build profiles (development / preview APK, production AAB), asset manifest skeleton.

### Known issues
- The Kotlin module has not been compiled yet (no Android SDK in the build environment); first EAS build will verify it.
- FPS and lock-detection acceptance measurements need a real Android phone (see docs/m0-device-tests.md).
- Placeholder app icon/splash from the Expo template.
