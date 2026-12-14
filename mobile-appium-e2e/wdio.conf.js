import path from "node:path";
import { fileURLToPath } from "node:url";
import { getAppiumServerOptions, getCapabilities } from "./config/capabilities.mjs";
import { generateAppiumExcelReport } from "./utils/excelReportGenerator.mjs";
import { MOBILE_E2E_CASES } from "./tests/testCatalog.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPORTS_DIR = path.join(__dirname, "reports");
const platform = (process.env.MOBILE_PLATFORM || "android").toLowerCase();
const serverOpts = getAppiumServerOptions();
const cap = getCapabilities(platform);

const collectedResults = [];

export const config = {
  runner: "local",
  hostname: serverOpts.hostname,
  port: serverOpts.port,
  path: serverOpts.path,
  specs: ["./tests/glowticsMobile.e2e.mjs"],
  maxInstances: 1,
  capabilities: [cap],
  logLevel: serverOpts.logLevel,
  framework: "mocha",
  reporters: ["spec"],
  mochaOpts: {
    ui: "bdd",
    timeout: 120000,
  },

  afterTest(test, _context, { error, duration, passed }) {
    const testId = test.title.split(" ")[0] || "TC-MOB";
    const metaCase = MOBILE_E2E_CASES.find((c) => c.testId === testId);
    collectedResults.push({
      testId,
      module: metaCase?.module || "Mobile E2E",
      name: metaCase?.name || test.title,
      priority: metaCase?.priority || "High",
      steps: metaCase?.steps || "",
      expectedResult: metaCase?.expectedResult || "Assertion passes",
      actualResult: passed ? (metaCase?.expectedResult || "Passed") : `Failed: ${error?.message || "Unknown error"}`,
      status: passed ? "PASSED" : "FAILED",
      durationMs: Math.max(1, Number(duration) || 1),
      failureReason: passed ? "" : (error?.message || "Test failed"),
      screenshot: "",
    });
  },

  async onComplete() {
    if (collectedResults.length === 0) return;
    const out = await generateAppiumExcelReport(
      {
        meta: {
          platform: platform.toUpperCase(),
          appId: cap["appium:appPackage"] || cap["appium:bundleId"] || "com.akashkrish10.glowtics",
          appiumUrl: `http://${serverOpts.hostname}:${serverOpts.port}${serverOpts.path}`,
          mode: "WebdriverIO Mocha Runner",
          timestamp: new Date().toISOString(),
        },
        results: collectedResults,
      },
      REPORTS_DIR,
    );
    console.log(`[WDIO] Appium Excel Analysis generated at: ${out.timestampedPath}`);
  },
};
