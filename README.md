# Semaver (repo: Hearthleaf-Demlik)

Phone-free focus + cozy tea village. Press **Brew**, put the phone down and the samovar brews. How long, when and in which season you brew decides the blend you collect in your journal; guests visit with daily orders, and materials will build your village. See [PLAN.md](PLAN.md).

**Platform:** Android first (phone + tablet). iOS is phase 2.

## Stack
Expo SDK 58 (RN 0.88, New Architecture) · TypeScript strict · Expo Router · Zustand + MMKV · TanStack Query · Supabase · Skia + Reanimated + Gesture Handler · i18next (EN default, TR) · Sentry · PostHog (opt-in, no PII).

## Getting started
```bash
npm install
cp .env.example .env          # optional: app runs fully offline without it
npx eas-cli@latest build --profile development --platform android   # dev client APK
npm start                     # then open the dev client on the phone
```
Expo Go is not supported (native modules: Skia, MMKV, steep-focus).

## Scripts
| Command | What it does |
|---|---|
| `npm run verify` | typecheck + lint + prettier check + Jest with coverage |
| `npm test` | Jest unit/component tests |
| `npm run test:db` | applies `supabase/migrations` to a throwaway Postgres and runs pgTAP RLS tests (needs Postgres 16 + pgTAP locally, or use `supabase test db`) |

## Layout
```
app/                 Expo Router screens (dev/ = M0 measurement screens)
src/features/        session (clock, away rule), town (iso math, Skia), perf, settings
src/lib/             i18n, storage (MMKV), analytics, monitoring, supabase
src/theme/           design tokens (+ WCAG contrast tests)
modules/steep-focus/ local Expo module (Kotlin): monotonic clock, boot id, screen/app signals
supabase/            migrations + pgTAP tests
assets/manifest.json drawable asset registry for illustrators
docs/                device test procedures and results
```
