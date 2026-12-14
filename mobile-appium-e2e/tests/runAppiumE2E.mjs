import path from "node:path";
import { fileURLToPath } from "node:url";
import { remote } from "webdriverio";
import { getAppiumServerOptions, getCapabilities } from "../config/capabilities.mjs";
import { MOBILE_E2E_CASES } from "./testCatalog.mjs";
import { generateAppiumExcelReport } from "../utils/excelReportGenerator.mjs";
import { BaseMobilePage } from "../pages/BaseMobilePage.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const REPORTS_DIR = path.join(ROOT_DIR, "reports");
const SCREENSHOTS_DIR = path.join(REPORTS_DIR, "screenshots");

function parsePlatformArg(argv) {
  const idx = argv.indexOf("--platform");
  if (idx !== -1 && argv[idx + 1]) return argv[idx + 1].toLowerCase();
  return (process.env.MOBILE_PLATFORM || "android").toLowerCase();
}

async function main() {
  const platform = parsePlatformArg(process.argv.slice(2));
  const capabilities = getCapabilities(platform);
  const serverOpts = getAppiumServerOptions();
  const appiumUrl = `http://${serverOpts.hostname}:${serverOpts.port}${serverOpts.path}`;
  const appId = capabilities["appium:appPackage"] || capabilities["appium:bundleId"] || "com.akashkrish10.glowtics";

  console.log(`[Appium E2E] Connecting to ${appiumUrl} for platform=${platform}...`);
  const driver = await remote({
    ...serverOpts,
    capabilities,
  });

  const helper = new BaseMobilePage(driver);
  const results = [];

  try {
    for (const tc of MOBILE_E2E_CASES) {
      const startedNs = process.hrtime.bigint();
      try {
        await tc.run(driver);
        const durationMs = Number(process.hrtime.bigint() - startedNs) / 1e6;
        console.log(`[PASS] ${tc.testId} (${tc.module}) - ${durationMs.toFixed(1)}ms`);
        results.push({
          ...tc,
          status: "PASSED",
          actualResult: tc.expectedResult,
          durationMs,
          failureReason: "",
          screenshot: "",
        });
      } catch (err) {
        const durationMs = Number(process.hrtime.bigint() - startedNs) / 1e6;
        const shot = await helper.saveScreenshot(SCREENSHOTS_DIR, `${tc.testId}_${Date.now()}`);
        console.error(`[FAIL] ${tc.testId} (${tc.module}): ${err.message}`);
        results.push({
          ...tc,
          status: "FAILED",
          actualResult: `Failed: ${err.message}`,
          durationMs,
          failureReason: err.message,
          screenshot: shot,
        });
      }
    }
  } finally {
    await driver.deleteSession().catch(() => {});
  }

  const out = await generateAppiumExcelReport(
    {
      meta: {
        platform: platform.toUpperCase(),
        appId,
        appiumUrl,
        mode: "Live Appium WebdriverIO Execution",
        timestamp: new Date().toISOString(),
      },
      results,
    },
    REPORTS_DIR,
  );

  console.log(`[Appium E2E] Excel Report saved: ${out.timestampedPath}`);
  console.log(`[Appium E2E] Summary: ${out.summary.passed}/${out.summary.total} passed (${out.summary.passRate.toFixed(2)}%)`);

  if (out.summary.failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[Appium E2E] Fatal error:", err.message);
  process.exit(1);
});
