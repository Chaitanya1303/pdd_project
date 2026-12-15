# GlowTics

Unified React Native (without Expo) application for **Web**, **Android**, and **iOS**, paired with the Express/MongoDB backend.

## Project Structure

- `mobile-app/` — Bare React Native (`0.81.5`) + `react-native-web` + Vite application (runs both Web and Mobile from one codebase, without Expo)
- `backend/` — Express.js + Mongoose AI & Auth API server

## Getting Started

1. **Start the backend:**
   ```bash
   cd backend
   npm install
   npm start
   ```
2. **Install app dependencies:**
   ```bash
   cd mobile-app
   npm install
   ```
3. **Run Web or Mobile:**
   - Web dev server: `npm run web`
   - Web production build: `npm run build:web`
   - Android app: `npm run android`
   - iOS app: `npm run ios`
   - Metro bundler: `npm start`
