# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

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
