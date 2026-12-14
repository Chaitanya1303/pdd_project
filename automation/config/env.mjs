import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const AUTOMATION_ROOT = path.resolve(__dirname, "..");
export const REPO_ROOT = path.resolve(AUTOMATION_ROOT, "..");
export const TEST_RESULTS_ROOT = path.join(REPO_ROOT, "Test Results");

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);

/**
 * Resolve and strictly validate BASE_URL so Selenium never executes against localhost or dev servers.
 * @returns {string}
 */
export function resolveBaseUrl() {
  const raw = process.env.BASE_URL?.trim();
  if (!raw) {
    throw new Error(
      "BASE_URL environment variable is required (e.g. BASE_URL=https://<username>.github.io/<repo>/). Hardcoded URLs are forbidden.",
    );
  }

  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`Invalid BASE_URL "${raw}". Must be a valid absolute HTTP(S) URL.`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Unsupported BASE_URL protocol "${parsed.protocol}". Expected https:`);
  }

  const allowPreview = process.env.ALLOW_PREVIEW_URL === "true";
  if (!allowPreview && (LOCAL_HOSTS.has(parsed.hostname.toLowerCase()) || parsed.hostname.endsWith(".local"))) {
    throw new Error(
      `FORBIDDEN BASE_URL "${raw}": Selenium must never run against localhost or local development servers unless ALLOW_PREVIEW_URL=true.`,
    );
  }

  if (!allowPreview && !parsed.hostname.endsWith(".github.io")) {
    throw new Error(
      `FORBIDDEN BASE_URL "${raw}": Selenium must target the live GitHub Pages URL (*.github.io) unless ALLOW_PREVIEW_URL=true is explicitly configured.`,
    );
  }

  if (!parsed.pathname.endsWith("/")) {
    parsed.pathname += "/";
  }
  return parsed.toString();
}

export function getConfig() {
  return {
    baseUrl: resolveBaseUrl(),
    headless: process.env.HEADLESS !== "false",
    workers: Math.max(1, Number.parseInt(process.env.SELENIUM_WORKERS || "4", 10)),
    retries: Math.max(0, Number.parseInt(process.env.SELENIUM_RETRIES || "1", 10)),
    explicitWaitMs: Math.max(2000, Number.parseInt(process.env.EXPLICIT_WAIT_MS || "12000", 10)),
    pageLoadTimeoutMs: Math.max(10000, Number.parseInt(process.env.PAGE_LOAD_TIMEOUT_MS || "30000", 10)),
    passThresholdPct: Number.parseFloat(process.env.PASS_THRESHOLD_PCT || "95"),
    maxCriticalFailPct: Number.parseFloat(process.env.MAX_CRITICAL_FAIL_PCT || "5"),
    paths: {
      automationRoot: AUTOMATION_ROOT,
      repoRoot: REPO_ROOT,
      testResultsRoot: TEST_RESULTS_ROOT,
      automationReports: path.join(AUTOMATION_ROOT, "reports"),
      automationScreenshots: path.join(AUTOMATION_ROOT, "screenshots"),
      automationLogs: path.join(AUTOMATION_ROOT, "logs"),
      excelDir: path.join(TEST_RESULTS_ROOT, "Excel"),
      htmlDir: path.join(TEST_RESULTS_ROOT, "HTML"),
      screenshotsDir: path.join(TEST_RESULTS_ROOT, "Screenshots"),
      logsDir: path.join(TEST_RESULTS_ROOT, "Logs"),
      jsonDir: path.join(TEST_RESULTS_ROOT, "JSON"),
      summaryDir: path.join(TEST_RESULTS_ROOT, "Summary"),
      historyDir: path.join(TEST_RESULTS_ROOT, "History"),
    },
  };
}
