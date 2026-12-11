import fs from "node:fs";
import path from "node:path";
import { getConfig } from "../config/env.mjs";
import { createChromeDriver, readBrowserConsoleLogs } from "../drivers/chromeDriverFactory.mjs";
import { ExecutionLogger } from "../utils/logger.mjs";
import { withRetry } from "../utils/retry.mjs";
import { captureScreenshot } from "../utils/screenshot.mjs";
import { verifyDeployment } from "../utils/deployVerify.mjs";
import { generateTestCatalog, MODULE_ORDER } from "../utils/testCatalog.mjs";
import { TEST_HANDLERS } from "./suites.mjs";
import { generateExcelReports } from "../utils/excelGenerator.mjs";
import { generateAllTextAndHtmlReports } from "../utils/reportGenerator.mjs";

async function executeWorker(workerId, queue, config, logger, capturedModules) {
  const driver = await createChromeDriver({
    headless: config.headless,
    pageLoadTimeoutMs: config.pageLoadTimeoutMs,
  });
  const ctx = {
    workerId,
    driver,
    baseUrl: config.baseUrl,
    waitMs: config.explicitWaitMs,
    sessionState: null,
  };
  const results = [];

  try {
    while (queue.length > 0) {
      const tc = queue.shift();
      if (!tc) break;

      const handler = TEST_HANDLERS[tc.handler];
      if (!handler) {
        results.push({
          ...tc,
          status: "SKIPPED",
          actualResult: `Handler '${tc.handler}' not registered`,
          durationMs: 0,
          failureReason: "Missing handler",
          screenshot: null,
          consoleLogs: [],
          stackTrace: "",
        });
        continue;
      }

      const startNs = process.hrtime.bigint();
      try {
        await withRetry(
          async () => {
            await handler(ctx, tc);
          },
          {
            retries: config.retries,
            delayMs: 200,
            onRetry: async (attempt, err) => {
              logger.warn(`[W${workerId}] Retrying ${tc.testId} (attempt ${attempt}): ${err.message}`);
              ctx.sessionState = null;
            },
          },
        );
        const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
        let verificationScreenshot = null;
        if (!capturedModules.has(tc.module)) {
          capturedModules.add(tc.module);
          verificationScreenshot = await captureScreenshot(
            driver,
            `verify_${tc.module}_${tc.testId}`,
            [config.paths.screenshotsDir, config.paths.automationScreenshots],
          );
        }
        logger.pass(`[W${workerId}] ${tc.testId} (${tc.module}) - ${durationMs.toFixed(1)}ms`);
        results.push({
          ...tc,
          status: "PASSED",
          actualResult: tc.expectedResult,
          durationMs,
          failureReason: "",
          screenshot: verificationScreenshot,
          consoleLogs: [],
          stackTrace: "",
        });
      } catch (err) {
        const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
        const screenshot = await captureScreenshot(
          driver,
          `${tc.testId}_${Date.now()}`,
          [config.paths.screenshotsDir, config.paths.automationScreenshots],
        );
        const consoleLogs = await readBrowserConsoleLogs(driver);
        ctx.sessionState = null;
        logger.fail(`[W${workerId}] ${tc.testId} (${tc.module}): ${err.message}`);
        results.push({
          ...tc,
          status: "FAILED",
          actualResult: `Failed: ${err.message}`,
          durationMs,
          failureReason: err.message,
          screenshot,
          consoleLogs,
          stackTrace: err.stack || "",
        });
      }
    }
  } finally {
    await driver.quit().catch(() => {});
  }

  return results;
}

async function main() {
  const config = getConfig();
  const logger = new ExecutionLogger([config.paths.logsDir, config.paths.automationLogs]);

  logger.info(`Live Target BASE_URL: ${config.baseUrl}`);
  logger.info(`Headless=${config.headless}, Workers=${config.workers}, Retries=${config.retries}`);

  // Pre-execution live deployment check
  const deployDiag = await verifyDeployment(config.baseUrl);
  for (const dir of [config.paths.logsDir, config.paths.automationLogs]) {
    fs.writeFileSync(path.join(dir, "deployment-verification.json"), JSON.stringify(deployDiag, null, 2), "utf8");
  }
  if (!deployDiag.passed) {
    logger.error(`Deployment verification failed: ${deployDiag.errors.join("; ")}`);
    process.exit(1);
  }
  logger.info("Live deployment verification PASSED (HTTP 200, CSS & JS assets healthy).");

  const catalog = generateTestCatalog();
  logger.info(`Loaded ${catalog.length} executable Selenium test cases.`);

  const suiteStartNs = process.hrtime.bigint();
  const queue = [...catalog];
  const capturedModules = new Set();
  const workerCount = Math.min(config.workers, queue.length);
  const workerOutputs = await Promise.all(
    Array.from({ length: workerCount }, (_, i) => executeWorker(i + 1, queue, config, logger, capturedModules)),
  );
  const durationSec = Number(process.hrtime.bigint() - suiteStartNs) / 1e9;

  const results = workerOutputs.flat().sort((a, b) => a.testId.localeCompare(b.testId));
  const total = results.length;
  const passed = results.filter((r) => r.status === "PASSED").length;
  const failed = results.filter((r) => r.status === "FAILED").length;
  const skipped = results.filter((r) => r.status === "SKIPPED").length;
  const blocked = results.filter((r) => r.status === "BLOCKED").length;
  const executed = passed + failed;
  const passPercentage = total > 0 ? (passed / total) * 100 : 0;

  const criticalTests = results.filter((r) => r.priority === "Critical");
  const criticalFailed = criticalTests.filter((r) => r.status === "FAILED").length;
  const criticalTotal = criticalTests.length;
  const criticalFailPct = criticalTotal > 0 ? (criticalFailed / criticalTotal) * 100 : 0;

  const moduleStats = {};
  for (const mod of MODULE_ORDER) {
    const modItems = results.filter((r) => r.module === mod);
    const modPassed = modItems.filter((r) => r.status === "PASSED").length;
    const modFailed = modItems.filter((r) => r.status === "FAILED").length;
    const modSkipped = modItems.filter((r) => r.status === "SKIPPED" || r.status === "BLOCKED").length;
    moduleStats[mod] = {
      total: modItems.length,
      passed: modPassed,
      failed: modFailed,
      skipped: modSkipped,
      passRate: modItems.length > 0 ? (modPassed / modItems.length) * 100 : 0,
    };
  }

  const gatePassed =
    deployDiag.passed &&
    passPercentage >= config.passThresholdPct &&
    criticalFailPct <= config.maxCriticalFailPct;

  const summary = {
    baseUrl: config.baseUrl,
    timestamp: new Date().toISOString(),
    buildStatus: process.env.BUILD_STATUS || "PASS",
    deploymentStatus: deployDiag.passed ? "PASS" : "FAIL",
    total,
    executed,
    passed,
    failed,
    skipped,
    blocked,
    passPercentage,
    criticalTotal,
    criticalFailed,
    criticalFailPct,
    durationSec,
    workers: workerCount,
    overallStatus: gatePassed ? "PASS" : "FAIL",
    moduleStats,
  };

  const reportData = { summary, deployment: deployDiag, results };

  await generateExcelReports(reportData, [config.paths.excelDir, config.paths.automationReports]);
  generateAllTextAndHtmlReports(reportData, config.paths);
  logger.info(`Reports generated: Passed=${passed}/${total} (${passPercentage.toFixed(2)}%), CriticalFail=${criticalFailPct.toFixed(2)}%`);
  logger.flush();

  if (!gatePassed) {
    logger.error(
      `Quality gate FAILED: passPercentage=${passPercentage.toFixed(2)}% (min ${config.passThresholdPct}%), criticalFailPct=${criticalFailPct.toFixed(2)}% (max ${config.maxCriticalFailPct}%)`,
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal automation runner error:", err);
  process.exit(1);
});
