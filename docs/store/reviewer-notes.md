# Notes for the Google Play review team

- **No account or login.** The whole app works offline without sign-in; no test account is needed.
- **Notifications permission** is requested only when the user starts the first brew (to say when the tea is ready, or that it is getting cold if they switch apps) and when they turn on the optional daily reminder. The app works fully if it is denied.
- **How to test the core loop quickly:** choose "Custom", lower the time to 10 minutes, press Brew and lock the screen; after 10 minutes the result card appears. Switching to another app for more than 15 seconds turns the tea bitter (half reward); "A call came in?" undoes it once per day.
- **No user-generated content, chat or social features.** No ads, no purchases in this version.
- **Data deletion:** Settings > Delete my data erases all local data.
- **Diagnostics** (Sentry crash reports, PostHog anonymous usage) are off unless the user opts in on the consent screen.
- The app uses a small native module (`steep-focus`) that listens for SCREEN_OFF / USER_PRESENT broadcasts and reads `SystemClock.elapsedRealtime()` to tell a locked screen from an app switch. It does not read other apps' usage and needs no special permission.
