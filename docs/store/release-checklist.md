# Release checklist (v1.0.0, Android)

1. Fill placeholders in `privacy-policy.md` and `terms.md`; host the privacy policy at a public URL (e.g. GitHub Pages) and paste it into Play Console.
2. Create the app in Play Console with package `app.semaver.focus` (permanent once uploaded).
3. `eas build -p android --profile production` (dev tools are hidden: `EXPO_PUBLIC_SHOW_DEV_TOOLS=false`). Set `EXPO_PUBLIC_SENTRY_DSN` and `EXPO_PUBLIC_POSTHOG_KEY` as EAS secrets if you want diagnostics; without them nothing is sent.
4. Store listing: texts from `listing.md`, icon 512×512 (`assets/icon.png` resized), feature graphic `docs/store/graphics/feature-graphic.png`, phone screenshots `docs/store/graphics/phone-*.png`.
5. Data safety: `data-safety.md`. Content rating questionnaire: see `listing.md`.
6. New personal developer accounts must run a closed test (currently 12 testers for 14 days) before production; plan for it.
7. `eas submit -p android --profile production` uploads to the internal track first.
8. Real-device checks still owed: lock vs. app switch on Samsung/Xiaomi, notification timing with battery saver, town FPS on a mid-range phone, ambient sound volume.
