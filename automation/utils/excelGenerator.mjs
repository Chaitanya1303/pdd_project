import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { MODULE_ORDER } from "./testCatalog.mjs";

function styleHeaderRow(row, fillHex = "0F172A") {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillHex } };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FF334155" } },
      bottom: { style: "thin", color: { argb: "FF334155" } },
      left: { style: "thin", color: { argb: "FF334155" } },
      right: { style: "thin", color: { argb: "FF334155" } },
    };
  });
  row.height = 24;
}

function styleStatusCell(cell, status) {
  const s = String(status).toUpperCase();
  if (s === "PASSED") {
    cell.font = { bold: true, color: { argb: "FF166534" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDCFCE7" } };
  } else if (s === "FAILED") {
    cell.font = { bold: true, color: { argb: "FF991B1B" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEE2E2" } };
  } else {
    cell.font = { bold: true, color: { argb: "FF92400E" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
  }
}

function autoSizeSheet(sheet) {
  sheet.columns.forEach((col) => {
    let max = 14;
    col.eachCell({ includeEmpty: true }, (cell) => {
      const len = String(cell.value ?? "").split("\n")[0].length;
      if (len + 4 > max) max = Math.min(len + 4, 58);
    });
    col.width = max;
  });
}

function addDetailSheet(wb, title, rows) {
  const ws = wb.addWorksheet(title);
  ws.columns = [
    { header: "Test ID", key: "testId" },
    { header: "Module", key: "module" },
    { header: "Test Name", key: "name" },
    { header: "Priority", key: "priority" },
    { header: "Preconditions", key: "preconditions" },
    { header: "Test Steps", key: "steps" },
    { header: "Expected Result", key: "expectedResult" },
    { header: "Actual Result", key: "actualResult" },
    { header: "Status", key: "status" },
    { header: "Execution Time (ms)", key: "durationMs" },
    { header: "Failure Reason", key: "failureReason" },
    { header: "Screenshot", key: "screenshot" },
  ];
  styleHeaderRow(ws.getRow(1));
  for (const r of rows) {
    const row = ws.addRow({
      ...r,
      durationMs: Number(r.durationMs.toFixed(1)),
    });
    styleStatusCell(row.getCell("status"), r.status);
  }
  ws.autoFilter = "A1:L1";
  ws.views = [{ state: "frozen", ySplit: 1 }];
  autoSizeSheet(ws);
  return ws;
}

/**
 * Write all 4 required Excel workbooks to output directories.
 * @param {object} reportData
 * @param {string[]} outDirs
 */
export async function generateExcelReports(reportData, outDirs) {
  for (const dir of outDirs) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const { results, summary } = reportData;
  const passedRows = results.filter((r) => r.status === "PASSED");
  const failedRows = results.filter((r) => r.status === "FAILED");
  const skippedRows = results.filter((r) => r.status === "SKIPPED" || r.status === "BLOCKED");

  // 1. Automation_Test_Report.xlsx (6 required sheets)
  const mainWb = new ExcelJS.Workbook();
  mainWb.creator = "Glowtics QA Automation";
  mainWb.created = new Date();

  // Sheet 1: Executed Test Cases (Exact columns: Test ID, Module, Test Name, Status, Execution Time, Priority)
  const s1 = mainWb.addWorksheet("Executed Test Cases");
  s1.columns = [
    { header: "Test ID", key: "testId" },
    { header: "Module", key: "module" },
    { header: "Test Name", key: "name" },
    { header: "Status", key: "status" },
    { header: "Execution Time", key: "executionTime" },
    { header: "Priority", key: "priority" },
  ];
  styleHeaderRow(s1.getRow(1));
  for (const r of results) {
    const row = s1.addRow({
      testId: r.testId,
      module: r.module,
      name: r.name,
      status: r.status,
      executionTime: `${r.durationMs.toFixed(1)} ms`,
      priority: r.priority,
    });
    styleStatusCell(row.getCell("status"), r.status);
  }
  s1.autoFilter = "A1:F1";
  s1.views = [{ state: "frozen", ySplit: 1 }];
  autoSizeSheet(s1);

  // Sheet 2: Passed Tests
  addDetailSheet(mainWb, "Passed Tests", passedRows);
  // Sheet 3: Failed Tests
  addDetailSheet(mainWb, "Failed Tests", failedRows);
  // Sheet 4: Skipped Tests
  addDetailSheet(mainWb, "Skipped Tests", skippedRows);

  // Sheet 5: Execution Metrics
  const s5 = mainWb.addWorksheet("Execution Metrics");
  s5.columns = [
    { header: "Metric", key: "metric" },
    { header: "Value", key: "value" },
  ];
  styleHeaderRow(s5.getRow(1), "0D7A6F");
  const metricRows = [
    ["Deployment URL (BASE_URL)", summary.baseUrl],
    ["Execution Timestamp", summary.timestamp],
    ["Build Status", summary.buildStatus],
    ["Deployment Status", summary.deploymentStatus],
    ["Total Test Cases", summary.total],
    ["Executed", summary.executed],
    ["Passed", summary.passed],
    ["Failed", summary.failed],
    ["Skipped", summary.skipped],
    ["Blocked", summary.blocked],
    ["Pass Percentage", `${summary.passPercentage.toFixed(2)}%`],
    ["Critical Failures", `${summary.criticalFailed} / ${summary.criticalTotal} (${summary.criticalFailPct.toFixed(2)}%)`],
    ["Total Execution Duration", `${summary.durationSec.toFixed(2)} s`],
    ["Parallel Workers", summary.workers],
    ["Overall Pipeline Gate", summary.overallStatus],
  ];
  for (const [metric, value] of metricRows) {
    s5.addRow({ metric, value });
  }
  s5.addRow({});
  const modHeader = s5.addRow({ metric: "Module Breakdown", value: "Passed / Total (Pass Rate)" });
  styleHeaderRow(modHeader, "1E293B");
  for (const mod of MODULE_ORDER) {
    const m = summary.moduleStats[mod] || { total: 0, passed: 0, passRate: 0 };
    s5.addRow({ metric: mod, value: `${m.passed} / ${m.total} (${m.passRate.toFixed(2)}%)` });
  }
  autoSizeSheet(s5);

  // Sheet 6: Defect Summary
  const s6 = mainWb.addWorksheet("Defect Summary");
  s6.columns = [
    { header: "Defect Group", key: "group" },
    { header: "Module", key: "module" },
    { header: "Occurrences", key: "count" },
    { header: "Sample Test IDs", key: "testIds" },
    { header: "Failure Reason", key: "reason" },
    { header: "Severity", key: "severity" },
  ];
  styleHeaderRow(s6.getRow(1), "991B1B");
  const defectGroups = new Map();
  for (const f of failedRows) {
    const key = `${f.module}::${f.failureReason || "Assertion failure"}`;
    if (!defectGroups.has(key)) {
      defectGroups.set(key, {
        module: f.module,
        reason: f.failureReason || "Assertion failure",
        severity: f.priority,
        testIds: [],
      });
    }
    defectGroups.get(key).testIds.push(f.testId);
  }
  if (defectGroups.size === 0) {
    s6.addRow({
      group: "DEF-NONE",
      module: "All Modules",
      count: 0,
      testIds: "-",
      reason: "Zero defects detected in this execution.",
      severity: "None",
    });
  } else {
    let idx = 1;
    for (const grp of defectGroups.values()) {
      s6.addRow({
        group: `DEF-${String(idx).padStart(3, "0")}`,
        module: grp.module,
        count: grp.testIds.length,
        testIds: grp.testIds.slice(0, 10).join(", "),
        reason: grp.reason,
        severity: grp.severity,
      });
      idx += 1;
    }
  }
  autoSizeSheet(s6);

  // 2. Failed_Test_Cases.xlsx
  const failedWb = new ExcelJS.Workbook();
  addDetailSheet(failedWb, "Failed Test Cases", failedRows);

  // 3. Passed_Test_Cases.xlsx
  const passedWb = new ExcelJS.Workbook();
  addDetailSheet(passedWb, "Passed Test Cases", passedRows);

  // 4. Summary_Report.xlsx
  const summaryWb = new ExcelJS.Workbook();
  const sumSheet = summaryWb.addWorksheet("Summary");
  sumSheet.columns = [
    { header: "Module", key: "module" },
    { header: "Total", key: "total" },
    { header: "Passed", key: "passed" },
    { header: "Failed", key: "failed" },
    { header: "Skipped", key: "skipped" },
    { header: "Pass Rate %", key: "passRate" },
  ];
  styleHeaderRow(sumSheet.getRow(1), "0F172A");
  for (const mod of MODULE_ORDER) {
    const m = summary.moduleStats[mod] || { total: 0, passed: 0, failed: 0, skipped: 0, passRate: 0 };
    sumSheet.addRow({
      module: mod,
      total: m.total,
      passed: m.passed,
      failed: m.failed,
      skipped: m.skipped,
      passRate: `${m.passRate.toFixed(2)}%`,
    });
  }
  sumSheet.addRow({
    module: "TOTAL",
    total: summary.total,
    passed: summary.passed,
    failed: summary.failed,
    skipped: summary.skipped + summary.blocked,
    passRate: `${summary.passPercentage.toFixed(2)}%`,
  });
  autoSizeSheet(summaryWb.getWorksheet("Summary"));

  const files = [
    ["Automation_Test_Report.xlsx", mainWb],
    ["Failed_Test_Cases.xlsx", failedWb],
    ["Passed_Test_Cases.xlsx", passedWb],
    ["Summary_Report.xlsx", summaryWb],
  ];

  for (const dir of outDirs) {
    for (const [name, wb] of files) {
      await wb.xlsx.writeFile(path.join(dir, name));
    }
  }

  return files.map(([name]) => name);
}
