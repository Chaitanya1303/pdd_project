import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";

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

/**
 * Generate a multi-sheet Excel analysis report for Appium Mobile E2E tests.
 */
export async function generateAppiumExcelReport(reportData, reportsDir) {
  fs.mkdirSync(reportsDir, { recursive: true });
  const { meta, results } = reportData;

  const total = results.length;
  const passed = results.filter((r) => r.status === "PASSED").length;
  const failed = results.filter((r) => r.status === "FAILED").length;
  const skipped = results.filter((r) => r.status === "SKIPPED").length;
  const passRate = total > 0 ? (passed / total) * 100 : 0;
  const totalDurationMs = results.reduce((acc, r) => acc + (Number(r.durationMs) || 0), 0);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Glowtics Appium Mobile QA";
  wb.created = new Date();

  // Sheet 1: Executive Summary
  const sum = wb.addWorksheet("Executive Summary");
  sum.columns = [
    { header: "Metric", key: "metric" },
    { header: "Value", key: "value" },
  ];
  styleHeaderRow(sum.getRow(1), "0D7A6F");
  [
    ["Application", "GlowTics Mobile (Expo / React Native)"],
    ["Platform", meta.platform],
    ["App Identifier", meta.appId],
    ["Appium Server", meta.appiumUrl],
    ["Execution Mode", meta.mode],
    ["Timestamp", meta.timestamp],
    ["Total Test Cases", total],
    ["Passed", passed],
    ["Failed", failed],
    ["Skipped", skipped],
    ["Pass Rate (%)", `${passRate.toFixed(2)}%`],
    ["Total Duration (sec)", (totalDurationMs / 1000).toFixed(2)],
  ].forEach(([metric, value]) => sum.addRow({ metric, value }));
  sum.views = [{ state: "frozen", ySplit: 1 }];
  autoSizeSheet(sum);

  // Sheet 2: Module Analysis
  const modSheet = wb.addWorksheet("Module Analysis");
  modSheet.columns = [
    { header: "Module", key: "module" },
    { header: "Total", key: "total" },
    { header: "Passed", key: "passed" },
    { header: "Failed", key: "failed" },
    { header: "Skipped", key: "skipped" },
    { header: "Pass Rate (%)", key: "passRate" },
    { header: "Avg Duration (ms)", key: "avgDurationMs" },
  ];
  styleHeaderRow(modSheet.getRow(1), "1E293B");

  const modules = [...new Set(results.map((r) => r.module))];
  for (const mod of modules) {
    const items = results.filter((r) => r.module === mod);
    const modPass = items.filter((r) => r.status === "PASSED").length;
    const modFail = items.filter((r) => r.status === "FAILED").length;
    const modSkip = items.filter((r) => r.status === "SKIPPED").length;
    const avgMs = items.reduce((a, r) => a + (Number(r.durationMs) || 0), 0) / Math.max(1, items.length);
    modSheet.addRow({
      module: mod,
      total: items.length,
      passed: modPass,
      failed: modFail,
      skipped: modSkip,
      passRate: `${((modPass / Math.max(1, items.length)) * 100).toFixed(1)}%`,
      avgDurationMs: Number(avgMs.toFixed(1)),
    });
  }
  modSheet.views = [{ state: "frozen", ySplit: 1 }];
  autoSizeSheet(modSheet);

  // Sheet 3: Detailed Test Cases
  const det = wb.addWorksheet("Detailed Test Cases");
  det.columns = [
    { header: "Test ID", key: "testId" },
    { header: "Module", key: "module" },
    { header: "Test Name", key: "name" },
    { header: "Priority", key: "priority" },
    { header: "Platform", key: "platform" },
    { header: "Steps", key: "steps" },
    { header: "Expected Result", key: "expectedResult" },
    { header: "Actual Result", key: "actualResult" },
    { header: "Status", key: "status" },
    { header: "Duration (ms)", key: "durationMs" },
    { header: "Failure Reason", key: "failureReason" },
    { header: "Screenshot", key: "screenshot" },
  ];
  styleHeaderRow(det.getRow(1), "0F172A");
  for (const r of results) {
    const row = det.addRow({
      ...r,
      platform: meta.platform,
      durationMs: Number((Number(r.durationMs) || 0).toFixed(1)),
    });
    styleStatusCell(row.getCell("status"), r.status);
  }
  det.autoFilter = "A1:L1";
  det.views = [{ state: "frozen", ySplit: 1 }];
  autoSizeSheet(det);

  // Sheet 4: Failed Cases Analysis
  const failSheet = wb.addWorksheet("Failed Cases Analysis");
  failSheet.columns = det.columns;
  styleHeaderRow(failSheet.getRow(1), "7F1D1D");
  for (const r of results.filter((item) => item.status === "FAILED")) {
    const row = failSheet.addRow({
      ...r,
      platform: meta.platform,
      durationMs: Number((Number(r.durationMs) || 0).toFixed(1)),
    });
    styleStatusCell(row.getCell("status"), r.status);
  }
  failSheet.views = [{ state: "frozen", ySplit: 1 }];
  autoSizeSheet(failSheet);

  const safeStamp = meta.timestamp.replace(/[:.]/g, "-");
  const timestampedPath = path.join(reportsDir, `Glowtics_Appium_E2E_Report_${safeStamp}.xlsx`);
  const latestPath = path.join(reportsDir, "Latest_Appium_E2E_Report.xlsx");

  await wb.xlsx.writeFile(timestampedPath);
  await wb.xlsx.writeFile(latestPath);

  return { timestampedPath, latestPath, summary: { total, passed, failed, skipped, passRate } };
}
