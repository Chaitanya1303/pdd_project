# GlowTics

Unified bare **React Native** (`0.81.5`, without Expo) application for **Web**, **Android**, and **iOS**, powered by a **Supabase** backend (Auth, Postgres with RLS, and Edge Functions for Gemini AI).

## Project Structure

- `frontend/` — Bare React Native + `react-native-web` + Vite application (single codebase for Web, Android, and iOS)
- `supabase/` — Complete Supabase backend from scratch:
  - `migrations/20261215000001_init_glowtics.sql` — `profiles` and `analysis_reports` tables, auto-profile signup trigger, and Row Level Security policies
  - `functions/analyze/` — Authenticated Edge Function for Skin, Hair, and Blood Report Gemini AI analysis
  - `functions/nutrition-insights/` — Authenticated Edge Function for meal log nutrition AI analysis
  - `config.toml` — Supabase project configuration

## Prerequisites

- **Node.js** `>= 20`
- **Supabase** project (Cloud at [supabase.com](https://supabase.com) or local via Supabase CLI)
- **Gemini API Key** (stored securely as a Supabase Edge Function secret)
- **For Android:** Android Studio (SDK + Emulator or USB device) and JDK 17
- **For iOS (macOS only):** Xcode and CocoaPods

---

## 1. Setup the Supabase Backend (`supabase/`)

### Option A: Supabase Cloud (Recommended)

1. Create a new project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. **Apply Database Schema & RLS:**
   - Open **SQL Editor** in your Supabase Dashboard (or run `supabase db push` with Supabase CLI) and execute:
     `supabase/migrations/20261215000001_init_glowtics.sql`
   - This creates `public.profiles`, `public.analysis_reports`, the `auth.users` signup trigger, and RLS policies.
   - You can view user data anytime in **Table Editor** → `profiles` and `analysis_reports`.
3. **Auth Setting (for instant email/password login):**
   - In **Authentication → Providers → Email**, disable **Confirm email** if you want new accounts to sign in immediately after registration (or leave enabled for email verification).
4. **Deploy Edge Functions & Set Gemini Secret:**
   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase secrets set GEMINI_API_KEY=your_gemini_api_key
   supabase functions deploy analyze
   supabase functions deploy nutrition-insights
   ```

### Option B: Local Supabase CLI

```bash
supabase start
supabase db reset
supabase secrets set GEMINI_API_KEY=your_gemini_api_key --env-file supabase/.env
supabase functions serve
```

---

## 2. Configure Frontend Credentials (`frontend/`)

1. **For Web:** Create `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
2. **For Mobile (Android / iOS):** Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `frontend/src/config/env.ts`.
3. Install dependencies (if not already installed):
   ```bash
   cd frontend
   npm install
   ```

---

## 3. Run the Web Application

Inside `frontend/`:

- **Development server:**
  ```bash
  npm run web
  ```
  Open the local URL printed in the terminal (default: `http://localhost:5173`).

- **Production build & preview:**
  ```bash
  npm run build:web
  npm run preview:web
  ```

---

## 4. Run the Mobile Application (Without Expo)

### Android

1. Start an Android Emulator in Android Studio (or connect a physical Android device with USB Debugging enabled).
2. In **Terminal 1** (inside `frontend/`), start Metro:
   ```bash
   npm start
   ```
3. In **Terminal 2** (inside `frontend/`), build and launch Android:
   ```bash
   npm run android
   ```

### iOS (macOS only)

```bash
cd frontend/ios
pod install
cd ..
npm start
```
In a second terminal inside `frontend/`:
```bash

npm run ios
```

---

## Checks

Inside `frontend/`:
- `npm run typecheck`
- `npm run lint`
