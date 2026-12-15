# GlowTics (React Native for Mobile & Web)

Unified bare React Native application (without Expo) running on **Android**, **iOS**, and **Web** (`react-native-web` + Vite) from a single shared codebase.

## Prerequisites

- Node.js `>= 20`
- Backend server running from `../backend` (`npm start`)
- For Android/iOS native builds: Android Studio / Xcode configured for React Native CLI

## Install Dependencies

```bash
npm install
```

## Run

- **Web (Dev):** `npm run web`
- **Web (Production Build):** `npm run build:web`
- **Metro Bundler (Mobile):** `npm start`
- **Android:** `npm run android`
- **iOS:** `npm run ios`
- **TypeScript Check:** `npm run typecheck`
