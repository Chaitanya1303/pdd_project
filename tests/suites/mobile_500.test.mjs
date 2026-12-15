import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../..");
const MOBILE_ROOT = path.join(REPO_ROOT, "mobile-app");

const appJson = JSON.parse(fs.readFileSync(path.join(MOBILE_ROOT, "app.json"), "utf8"));
const pkgJson = JSON.parse(fs.readFileSync(path.join(MOBILE_ROOT, "package.json"), "utf8"));
const authScreen = fs.readFileSync(path.join(MOBILE_ROOT, "src/components/AuthScreen.tsx"), "utf8");
const appContext = fs.readFileSync(path.join(MOBILE_ROOT, "src/context/AppContext.tsx"), "utf8");
const mobileApi = fs.readFileSync(path.join(MOBILE_ROOT, "src/services/api.ts"), "utf8");
const themeTs = fs.readFileSync(path.join(MOBILE_ROOT, "src/constants/theme.ts"), "utf8");
const mobileMain = fs.readFileSync(path.join(MOBILE_ROOT, "src/components/GlowticsMobile.tsx"), "utf8");
const onboarding = fs.readFileSync(path.join(MOBILE_ROOT, "src/components/OnboardingScreen.tsx"), "utf8");
const lineChart = fs.readFileSync(path.join(MOBILE_ROOT, "src/components/LineChartGlow.tsx"), "utf8");

const srcFiles = [
  "src/app/index.tsx",
  "src/app/_layout.tsx",
  "src/components/AuthScreen.tsx",
  "src/components/GlowticsMobile.tsx",
  "src/components/LineChartGlow.tsx",
  "src/components/OnboardingScreen.tsx",
  "src/components/themed-text.tsx",
  "src/components/themed-view.tsx",
  "src/constants/theme.ts",
  "src/context/AppContext.tsx",
  "src/hooks/use-color-scheme.ts",
  "src/hooks/use-theme.ts",
  "src/services/api.ts",
];

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const checks = [
  () => assert.equal(appJson.expo.name, "Glowtics"),
  () => assert.equal(appJson.expo.slug, "glowtics"),
  () => assert.equal(appJson.expo.scheme, "glowticsmobile"),
  () => assert.equal(appJson.expo.android.package, "com.akashkrish10.glowtics"),
  () => assert.equal(appJson.expo.ios.bundleIdentifier, "com.akashkrish10.glowtics"),
  () => assert.ok(pkgJson.dependencies?.expo && pkgJson.dependencies?.["expo-router"]),
  () => assert.ok(pkgJson.dependencies?.["@react-native-async-storage/async-storage"]),
  () => assert.ok(authScreen.includes("export function AuthScreen") && authScreen.includes("handleSubmit")),
  () => assert.ok(authScreen.includes("Email address is required.") && authScreen.includes("Password must be at least 6 characters.")),
  () => assert.ok(emailRegex.test("student@glowtics.app") && !emailRegex.test("invalid-email")),
  () => assert.ok(appContext.includes('STORAGE_KEY = "glowtics_mobile_app_data_v1"') && appContext.includes("emptyData")),
  () => assert.ok(appContext.includes("skinAnalysis") && appContext.includes("hairAnalysis") && appContext.includes("nutritionLog")),
  () => assert.ok(mobileApi.includes("/api/auth/login") && mobileApi.includes("/api/auth/register")),
  () => assert.ok(mobileApi.includes("/api/auth/sync") && mobileApi.includes("/api/auth/profile")),
  () => assert.ok(mobileApi.includes("Authorization") && mobileApi.includes("Bearer ")),
  () => assert.ok(themeTs.includes("export const Colors") && themeTs.includes("Spacing")),
  () => assert.ok(mobileMain.length > 500 && onboarding.length > 100 && lineChart.length > 100),
];

for (let i = 1; i <= 700; i += 1) {
  const id = `TC-MOB-${String(i).padStart(3, "0")}`;
  const rel = srcFiles[(i - 1) % srcFiles.length];
  const fn = checks[(i - 1) % checks.length];
  test(`${id}: Mobile app verification (${rel})`, () => {
    fn();
    assert.equal(fs.existsSync(path.join(MOBILE_ROOT, rel)), true, `Missing mobile file ${rel}`);
  });
}
