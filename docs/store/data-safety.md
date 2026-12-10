# Google Play "Data safety" form (filled draft)

Based on the code in v1.0.0. Re-check if analytics or crash reporting change.

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** (only if the user opts in to diagnostics) |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (HTTPS to Sentry and PostHog) |
| Do you provide a way for users to request that their data is deleted? | **Yes**: Settings > Delete my data (in app, no account) |
| Shared with third parties? | **No** (Sentry and PostHog act as service providers/processors) |
| Data sold? | **No** |

## Data types

| Category / type | Collected | Shared | Optional? | Purpose | Linked to identity? |
|---|---|---|---|---|---|
| App info and performance → Crash logs | Yes | No | Optional (consent) | App functionality: fix crashes | No |
| App info and performance → Diagnostics | Yes | No | Optional (consent) | App functionality | No |
| App activity → App interactions (brew started/result, building built) | Yes | No | Optional (consent) | Analytics | No |
| Device or other IDs (random install ID) | Yes | No | Optional (consent) | Analytics | No |
| Location, personal info, contacts, messages, photos, audio, files, calendar, health, financial, web history | **No** | | | | |

Notes for the form:
- Processed ephemerally? No (stored by the providers for their retention period).
- Brew history, village and stories are stored **only on device** and are not "collected" under Play's definition.
- Permissions in the manifest: `POST_NOTIFICATIONS`, `VIBRATE`, `RECEIVE_BOOT_COMPLETED`/`SCHEDULE_EXACT_ALARM` only if pulled in by expo-notifications (check the merged manifest of the production build); `RECORD_AUDIO` is blocked in app.json.
