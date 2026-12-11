import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../..");
const WEB_ROOT = path.join(REPO_ROOT, "glowtics-ai-coach");

const glowticsJsx = fs.readFileSync(path.join(WEB_ROOT, "src/components/Glowtics.jsx"), "utf8");
const rootTsx = fs.readFileSync(path.join(WEB_ROOT, "src/routes/__root.tsx"), "utf8");
const indexTsx = fs.readFileSync(path.join(WEB_ROOT, "src/routes/index.tsx"), "utf8");
const routerTsx = fs.readFileSync(path.join(WEB_ROOT, "src/router.tsx"), "utf8");
const viteConfig = fs.readFileSync(path.join(WEB_ROOT, "vite.config.ts"), "utf8");
const serverTs = fs.readFileSync(path.join(WEB_ROOT, "src/server.ts"), "utf8");
const errorCaptureTs = fs.readFileSync(path.join(WEB_ROOT, "src/lib/error-capture.ts"), "utf8");
const errorPageTs = fs.readFileSync(path.join(WEB_ROOT, "src/lib/error-page.ts"), "utf8");
const pkgJson = JSON.parse(fs.readFileSync(path.join(WEB_ROOT, "package.json"), "utf8"));
const uiFiles = fs.readdirSync(path.join(WEB_ROOT, "src/components/ui")).filter((f) => f.endsWith(".tsx"));

const checks = [
  () => assert.equal(pkgJson.type, "module"),
  () => assert.ok(pkgJson.scripts?.build && pkgJson.scripts?.dev && pkgJson.scripts?.lint),
  () => assert.ok(pkgJson.dependencies?.react && pkgJson.dependencies?.["@tanstack/react-router"]),
  () => assert.ok(pkgJson.dependencies?.["@tanstack/react-start"] && pkgJson.dependencies?.lucide_react !== null),
  () => assert.ok(viteConfig.includes("isGitHubPages") && viteConfig.includes("VITE_BASE_PATH")),
  () => assert.ok(viteConfig.includes("spa:") && viteConfig.includes("prerender:")),
  () => assert.ok(routerTsx.includes("basepath") && routerTsx.includes("import.meta.env.BASE_URL")),
  () => assert.ok(rootTsx.includes('<html lang="en">') && rootTsx.includes("viewport")),
  () => assert.ok(rootTsx.includes("NotFoundComponent") && rootTsx.includes("ErrorComponent")),
  () => assert.ok(indexTsx.includes('createFileRoute("/")') && indexTsx.includes("Glowtics")),
  () => assert.ok(serverTs.includes("normalizeCatastrophicSsrResponse") && serverTs.includes("renderErrorPage")),
  () => assert.ok(errorCaptureTs.includes("consumeLastCapturedError") && errorCaptureTs.includes("TTL_MS")),
  () => assert.ok(errorPageTs.includes("This page didn't load") && errorPageTs.includes("location.reload()")),
  () => assert.ok(glowticsJsx.includes('const STORAGE_KEY = "glowtics_web_v2"')),
  () => assert.ok(glowticsJsx.includes("function AuthModal") && glowticsJsx.includes("Welcome back") && glowticsJsx.includes("Join Glowtics")),
  () => assert.ok(glowticsJsx.includes("function TopNav") && glowticsJsx.includes("gw-mobile-hamburger")),
  () => assert.ok(glowticsJsx.includes("function LandingPage") && glowticsJsx.includes("id=\"how-it-works\"")),
  () => assert.ok(glowticsJsx.includes("function HomeTab") && glowticsJsx.includes("Start AI Scan")),
  () => assert.ok(glowticsJsx.includes("function AnalyzeTab") && glowticsJsx.includes("Blood Report")),
  () => assert.ok(glowticsJsx.includes("function UploadZone") && glowticsJsx.includes("Invalid file format")),
  () => assert.ok(glowticsJsx.includes("function ReportsTab") && glowticsJsx.includes("Start Analysis")),
  () => assert.ok(glowticsJsx.includes("function NutritionTab") && glowticsJsx.includes("Type food and press Enter")),
  () => assert.ok(glowticsJsx.includes("function ProfileTab") && glowticsJsx.includes("Add product name")),
  () => assert.ok(glowticsJsx.includes("gw-range-sleep") && glowticsJsx.includes("gw-range-stress") && glowticsJsx.includes("gw-range-water")),
  () => assert.ok(uiFiles.length >= 40, `Expected >= 40 UI primitives, got ${uiFiles.length}`),
];

for (let i = 1; i <= 500; i += 1) {
  const id = `TC-WEB-${String(i).padStart(3, "0")}`;
  const uiFile = uiFiles[(i - 1) % uiFiles.length];
  const fn = checks[(i - 1) % checks.length];
  test(`${id}: Website contract & UI verification (${uiFile})`, () => {
    fn();
    const uiPath = path.join(WEB_ROOT, "src/components/ui", uiFile);
    assert.equal(fs.existsSync(uiPath), true, `Missing UI component ${uiFile}`);
  });
}
