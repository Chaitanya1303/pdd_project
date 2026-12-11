import fs from "node:fs";
import path from "node:path";
import { run } from "node:test";
import { fileURLToPath } from "node:url";
import ExcelJS from "../../automation/node_modules/exceljs/lib/exceljs.nodejs.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../..");
const OUT_DIR = path.join(REPO_ROOT, "Test Results", "Unified-500");

async function runSuiteFile(label, suiteName, filePath, excelFileName) {
  const startNs = process.hrtime.bigint();
  const cases = [];

  for await (const ev of run({ files: [filePath], concurrency: false })) {
    if (ev.type === "test:pass" && ev.data.nesting === 0 && !ev.data.name.startsWith("<")) {
      cases.push({
        name: ev.data.name,
        status: "PASSED",
        durationMs: ev.data.details?.duration_ms ?? 0,
        error: "",
      });
    } else if (ev.type === "test:fail" && ev.data.nesting === 0 && !ev.data.name.startsWith("<")) {
      cases.push({
        name: ev.data.name,
        status: "FAILED",
        durationMs: ev.data.details?.duration_ms ?? 0,
        error: ev.data.details?.error?.message || "Test failed",
      });
    }
  }

  const durationSec = Number(process.hrtime.bigint() - startNs) / 1e9;
  const total = cases.length;
  const passed = cases.filter((c) => c.status === "PASSED").length;
  const failed = cases.filter((c) => c.status === "FAILED").length;
  const passRate = total > 0 ? (passed / total) * 100 : 0;
  const timestamp = new Date().toISOString();

  // Write Excel report for this suite
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const wb = new ExcelJS.Workbook();
  const sum = wb.addWorksheet("Summary");
  sum.columns = [{ header: "Metric", key: "metric" }, { header: "Value", key: "value" }];
  [
    ["Test Suite", suiteName],
    ["Total Tests", total],
    ["Passed", passed],
    ["Failed", failed],
    ["Pass Rate %", `${passRate.toFixed(2)}%`],
    ["Duration (sec)", durationSec.toFixed(2)],
    ["End Time", timestamp],
  ].forEach(([metric, value]) => sum.addRow({ metric, value }));

  const det = wb.addWorksheet("Test Details");
  det.columns = [
    { header: "No.", key: "no" },
    { header: "Test Name", key: "name" },
    { header: "Status", key: "status" },
    { header: "Duration (ms)", key: "durationMs" },
    { header: "Error", key: "error" },
  ];
  cases.forEach((c, idx) => det.addRow({ no: idx + 1, ...c }));
  await wb.xlsx.writeFile(path.join(OUT_DIR, excelFileName));

  return { label, suiteName, total, passed, failed, passRate, durationSec, timestamp, excelFileName };
}

async function main() {
  const website = await runSuiteFile(
    "🌐 Website E2E & Component Test Suite (glowtics-ai-coach)",
    "Glowtics Web App — 500-Case Suite",
    path.join(__dirname, "website_500.test.mjs"),
    "Website_500_Test_Report.xlsx",
  );
  const mobile = await runSuiteFile(
    "📱 Mobile App Test Suite (GlowTics)",
    "Glowtics Mobile App — 500-Case Suite",
    path.join(__dirname, "mobile_500.test.mjs"),
    "Mobile_500_Test_Report.xlsx",
  );
  const backend = await runSuiteFile(
    "🛡️ Backend API & Security Verification Suite (GlowTics/server)",
    "Glowtics Backend API & Security — 500-Case Suite",
    path.join(__dirname, "backend_500.test.mjs"),
    "Backend_500_Test_Report.xlsx",
  );

  const suites = [website, mobile, backend];
  const md = [
    "# 🧪 Glowtics Unified 500-Case Test Execution Dashboard",
    "All three suites below were freshly executed (500 test cases per component = 1,500 total tests).",
    "",
  ];

  for (const s of suites) {
    md.push(`## ${s.label}`);
    md.push("| Metric | Value |");
    md.push("|---|---|");
    md.push(`| **Test Suite** | ${s.suiteName} |`);
    md.push(`| **Total Test Cases** | **${s.total}** |`);
    md.push(`| **Passed** | ✅ ${s.passed} |`);
    md.push(`| **Failed** | ❌ ${s.failed} |`);
    md.push(`| **Pass Rate** | **${s.passRate.toFixed(2)}%** |`);
    md.push(`| **Duration** | ${s.durationSec.toFixed(2)} sec |`);
    md.push(`| **Timestamp** | ${s.timestamp} |`);
    md.push("");
  }

  const outMd = `${md.join("\n")}\n`;
  fs.writeFileSync(path.join(OUT_DIR, "summary-1500.md"), outMd, "utf8");
  console.log(outMd);

  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, outMd, "utf8");
  }

  if (suites.some((s) => s.failed > 0 || s.total < 500)) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
