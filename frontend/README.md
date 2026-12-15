# GlowTics Frontend (React Native for Web & Mobile)

Unified bare React Native (`0.81.5`, without Expo) application running on **Web** (`react-native-web` + Vite), **Android**, and **iOS** from one shared codebase, connected to **Supabase** (`../supabase`).

## Prerequisites

- Node.js `>= 20`
- Configured Supabase project (see root `../README.md`)
- For Android builds: Android Studio (SDK + Emulator or USB device) and JDK 17
- For iOS builds (macOS only): Xcode and CocoaPods

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure Supabase credentials:
   - **Web:** Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - **Mobile:** Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `src/config/env.ts`.

## Run Web Application

- **Development server:** `npm run web` (default `http://localhost:5173`)
- **Production build:** `npm run build:web`
- **Preview production build:** `npm run preview:web`

## Run Mobile Application

### Android
1. Start Metro in Terminal 1:
   ```bash
   npm start
   ```
2. Build and run on Android in Terminal 2:
   ```bash
   npm run android
   ```

### iOS (macOS only)
```bash
cd ios && pod install && cd ..
npm start
npm run ios
```

## Checks

- **TypeScript check:** `npm run typecheck`
- **Lint:** `npm run lint`
