# Swipe Right

Personal iPhone app, run only through Expo Go from the App Store. Not published anywhere.

- Stay on Expo SDK 58 until the App Store version of Expo Go moves on
  (check `https://itunes.apple.com/lookup?id=982107779`), then upgrade to match it.
- Only add libraries that Expo Go includes. No custom native code or development builds.
- Read the docs for this SDK before using an Expo API: `https://docs.expo.dev/versions/v58.0.0/`.
- Keep `slug` in `app.json`: Expo Go files the saved progress under it.
- Before finishing, run `npm test`, `npm run typecheck` and `npx expo-doctor`.
