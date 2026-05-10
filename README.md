# MoneyPilot AI

Mobile-first personal finance assistant for Egyptian users, built with React, Vite, Tailwind, Zustand, Dexie, and Capacitor.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Android APK preparation

1. Install Android Studio and an Android SDK.
2. Install JDK 17 or JDK 21 and make sure `JAVA_HOME` points to it. Java 26 is not supported by the current Android Gradle toolchain.
3. Install dependencies with `npm install`.
4. If the `android/` folder does not exist yet, run `npm run build` then `npm run cap:add:android`.
5. Build and sync the Android project with `npm run cap:sync`.
6. Build a debug APK with `npm run android:debug`.
7. Find the debug APK at `android/app/build/outputs/apk/debug/app-debug.apk`.

For a signed release build, run `npm run android:release`, then sign the release APK from Android Studio or configure Gradle signing with your keystore.

Currency rates use the free Frankfurter API. Gold uses the free Gold API endpoint and is converted to EGP locally using USD/EGP. Forecasting and AI insights run locally without paid APIs.

## Free architecture

- Market data is cached in IndexedDB. The app shows `Live`, `Cached`, or `Offline`.
- Currency rates come from Frankfurter with no API key.
- Gold comes from Gold API with no API key, then 21K EGP/gram is calculated locally.
- Expense forecasting runs fully on-device by default, so it works on Android without a backend.
- `backend/` is optional and free for desktop training/testing only. It is not required by the APK.

## Mobile Backend Strategy

The Android APK must not depend on `localhost` because phone `localhost` points to the phone itself, not your PC. MoneyPilot therefore runs forecasts inside the app by default.

Use the optional backend only during desktop development or local model experiments. To make the app call it, create `.env.local`:

```env
VITE_MONEYPILOT_BACKEND_URL=http://127.0.0.1:8787
```

Do not set `VITE_MONEYPILOT_BACKEND_URL` for APK builds unless you have a real reachable server URL.

## Run Optional Backend

```bash
npm run backend:dev
```

Default backend port is `8787`.
