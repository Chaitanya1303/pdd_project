# GlowTics Mobile App — Appium End-to-End Test Suite (Node.js)

Standalone Node.js + WebdriverIO + Appium E2E test framework and Excel analysis reporter for `mobile-app/GlowTics` (`com.akashkrish10.glowtics`).

## Folder Structure
- `config/capabilities.mjs` — Android (`UiAutomator2`) & iOS (`XCUITest`) Appium capabilities
- `pages/` — Cross-platform Appium Page Objects (`OnboardingPage`, `AuthPage`, `WorkspacePages`)
- `tests/testCatalog.mjs` — 12 end-to-end mobile scenarios (Onboarding, Auth validation, Sign Up, Bottom Tabs, Analyze, Nutrition, Profile Edit Name, Logout)
- `tests/runAppiumE2E.mjs` — Standalone Node.js Appium runner that writes Excel reports
- `tests/glowticsMobile.e2e.mjs` & `wdio.conf.js` — WebdriverIO Mocha runner config
- `tests/verifyMobileSuite.mjs` — Verifies capabilities, page contracts, and Excel generation without a live emulator
- `utils/excelReportGenerator.mjs` — Generates 4-sheet Excel analysis workbooks (`Executive Summary`, `Module Analysis`, `Detailed Test Cases`, `Failed Cases Analysis`) in `reports/`

## Setup & Execution
```bash
cd mobile-appium-e2e
npm install
```

### 1. Verify Suite & Excel Report Generation (no device required)
```bash
npm run test:verify
```

### 2. Run Live Android E2E Tests
1. Start an Android Emulator or connect a USB Android device (`adb devices`), and install/build the APK (`ANDROID_APK_PATH=/path/to/app-debug.apk` optional if already installed).
2. Install the Appium UiAutomator2 driver and start Appium:
   ```bash
   npx appium driver install uiautomator2
   npm run appium:start
   ```
3. Run the E2E suite & generate Excel analysis:
   ```bash
   npm run test:android
   ```

### 3. Run Live iOS E2E Tests (macOS + Xcode Simulator/Device)
```bash
npx appium driver install xcuitest
npm run appium:start
# In another terminal:
npm run test:ios
```
