import fs from "node:fs";
import path from "node:path";
import { MODULE_ORDER } from "./testCatalog.mjs";

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildTrendSvg(history) {
  const recent = history.slice(-12);
  if (recent.length === 0) return "<p>No historical runs recorded yet.</p>";
  const w = 680;
  const h = 180;
  const pad = 28;
  const stepX = recent.length > 1 ? (w - pad * 2) / (recent.length - 1) : 0;
  const points = recent.map((entry, idx) => {
    const x = pad + idx * stepX;
    const pct = Math.max(0, Math.min(100, entry.passPercentage ?? 0));
    const y = h - pad - ((pct / 100) * (h - pad * 2));
    return { x, y, pct, label: entry.timestamp.slice(5, 16).replace("T", " ") };
  });
  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const dots = points
    .map(
      (p) =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#1A9E8F"><title>${escapeHtml(p.label)}: ${p.pct.toFixed(2)}%</title></circle>`,
    )
    .join("");

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;max-width:720px;background:#0f172a;border-radius:12px;border:1px solid #1e293b">
      <line x1="${pad}" y1="${pad}" x2="${w - pad}" y2="${pad}" stroke="#1e293b" stroke-dasharray="4"/>
      <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#334155"/>
      <polyline fill="none" stroke="#1A9E8F" stroke-width="3" points="${polyline}"/>
      ${dots}
      <text x="${pad}" y="18" fill="#94a3b8" font-size="11">Pass Rate Trend (%) — Last ${recent.length} Run(s)</text>
    </svg>
  `;
}

function buildExecutionReportHtml(reportData, history) {
  const { summary, results } = reportData;
  const failed = results.filter((r) => r.status === "FAILED");

  const failureBlocks = failed.length === 0
    ? "<p style='color:#4ade80;font-weight:600;'>No failed tests detected.</p>"
    : failed
        .map(
          (f) => `
      <div style="background:#1e293b;border-left:4px solid #ef4444;padding:14px;border-radius:8px;margin-bottom:12px;">
        <div><strong>${escapeHtml(f.testId)}</strong> [${escapeHtml(f.module)}] — ${escapeHtml(f.name)}</div>
        <div style="color:#fca5a5;margin-top:6px;"><strong>Reason:</strong> ${escapeHtml(f.failureReason)}</div>
        ${f.screenshot ? `<div style="margin-top:8px;"><a style="color:#38bdf8" href="../Screenshots/${escapeHtml(f.screenshot)}">Screenshot: ${escapeHtml(f.screenshot)}</a></div>` : ""}
        ${f.stackTrace ? `<pre style="background:#020617;padding:10px;border-radius:6px;overflow:auto;font-size:11px;margin-top:8px;">${escapeHtml(f.stackTrace)}</pre>` : ""}
      </div>`,
        )
        .join("");

  const rowsHtml = results
    .map((r) => {
      const badgeColor =
        r.status === "PASSED" ? "#166534;background:#dcfce7" : r.status === "FAILED" ? "#991b1b;background:#fee2e2" : "#92400e;background:#fef3c7";
      return `<tr>
        <td>${escapeHtml(r.testId)}</td>
        <td>${escapeHtml(r.module)}</td>
        <td>${escapeHtml(r.name)}</td>
        <td>${escapeHtml(r.priority)}</td>
        <td><span style="padding:3px 8px;border-radius:999px;font-weight:700;font-size:11px;color:${badgeColor}">${escapeHtml(r.status)}</span></td>
        <td>${r.durationMs.toFixed(1)} ms</td>
        <td>${escapeHtml(r.actualResult)}</td>
      </tr>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Glowtics Live E2E Execution Report</title>
  <style>
    body { font-family: Inter, system-ui, sans-serif; background:#0a0d14; color:#e2e8f0; margin:0; padding:28px; }
    .container { max-width: 1320px; margin:0 auto; }
    .cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:14px; margin:20px 0; }
    .card { background:#10141f; border:1px solid #1e293b; border-radius:12px; padding:16px; }
    .card .val { font-size:26px; font-weight:800; margin-top:6px; }
    table { width:100%; border-collapse:collapse; background:#10141f; border-radius:12px; overflow:hidden; font-size:13px; }
    th, td { padding:10px 12px; border-bottom:1px solid #1e293b; text-align:left; }
    th { background:#0f172a; color:#94a3b8; text-transform:uppercase; font-size:11px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Glowtics Live GitHub Pages E2E Execution Report</h1>
    <p style="color:#94a3b8">Target URL: <code>${escapeHtml(summary.baseUrl)}</code> | Executed: ${escapeHtml(summary.timestamp)}</p>
    <div class="cards">
      <div class="card"><div>Total Tests</div><div class="val">${summary.total}</div></div>
      <div class="card"><div>Passed</div><div class="val" style="color:#4ade80">${summary.passed}</div></div>
      <div class="card"><div>Failed</div><div class="val" style="color:#f87171">${summary.failed}</div></div>
      <div class="card"><div>Skipped</div><div class="val" style="color:#fbbf24">${summary.skipped + summary.blocked}</div></div>
      <div class="card"><div>Success Rate</div><div class="val" style="color:#2dd4bf">${summary.passPercentage.toFixed(2)}%</div></div>
      <div class="card"><div>Duration</div><div class="val">${summary.durationSec.toFixed(2)}s</div></div>
    </div>

    <h2>Trend Chart</h2>
    ${buildTrendSvg(history)}

    <h2 style="margin-top:28px;">Failure Details & Screenshots</h2>
    ${failureBlocks}

    <h2 style="margin-top:28px;">All Executed Test Cases (${results.length})</h2>
    <table>
      <thead>
        <tr><th>Test ID</th><th>Module</th><th>Test Name</th><th>Priority</th><th>Status</th><th>Duration</th><th>Actual Result</th></tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </div>
</body>
</html>`;
}

function buildDashboardHtml(reportData, history) {
  const { summary } = reportData;
  const moduleBars = MODULE_ORDER.map((mod) => {
    const m = summary.moduleStats[mod] || { total: 0, passed: 0, failed: 0, passRate: 0 };
    return `
      <div style="margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
          <span>${escapeHtml(mod)}</span>
          <span>${m.passed}/${m.total} (${m.passRate.toFixed(1)}%)</span>
        </div>
        <div style="height:10px;background:#1e293b;border-radius:999px;overflow:hidden;">
          <div style="height:100%;width:${m.passRate.toFixed(1)}%;background:${m.passRate >= 95 ? "#1A9E8F" : "#f59e0b"};"></div>
        </div>
      </div>`;
  }).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Glowtics QA Automation Dashboard</title>
  <style>
    body { font-family: Inter, system-ui, sans-serif; background:#0a0d14; color:#e2e8f0; margin:0; padding:28px; }
    .grid { display:grid; grid-template-columns:1fr 1fr; gap:20px; max-width:1280px; margin:20px auto; }
    .panel { background:#10141f; border:1px solid #1e293b; border-radius:14px; padding:20px; }
    @media (max-width: 900px) { .grid { grid-template-columns:1fr; } }
  </style>
</head>
<body>
  <div style="max-width:1280px;margin:0 auto;">
    <h1>Glowtics CI/CD Live E2E Dashboard</h1>
    <p style="color:#94a3b8">Deployment: <code>${escapeHtml(summary.baseUrl)}</code> | Gate: <strong>${escapeHtml(summary.overallStatus)}</strong></p>
  </div>
  <div class="grid">
    <div class="panel">
      <h2>Module Pass Rates</h2>
      ${moduleBars}
    </div>
    <div class="panel">
      <h2>Historical Execution Trend</h2>
      ${buildTrendSvg(history)}
      <p style="color:#94a3b8;font-size:13px;margin-top:12px;">Historical runs stored: ${history.length}</p>
      <p style="margin-top:10px;"><a style="color:#2dd4bf" href="./execution-report.html">View Detailed Execution Report →</a></p>
    </div>
  </div>
</body>
</html>`;
}

export function buildMarkdownSummary(reportData) {
  const { summary, results } = reportData;
  const failed = results.filter((r) => r.status === "FAILED");
  const utcStamp = summary.timestamp.replace("T", " ").replace(/\.\d+Z$/, " UTC");

  const moduleEntries = MODULE_ORDER.map((mod) => ({
    module: mod,
    ...(summary.moduleStats[mod] || { total: 0, passed: 0, failed: 0, passRate: 0 }),
  }));

  const topFailedModules = [...moduleEntries]
    .filter((m) => m.failed > 0)
    .sort((a, b) => b.failed - a.failed)
    .slice(0, 5);

  const topPassingModules = [...moduleEntries]
    .sort((a, b) => b.passRate - a.passRate || b.total - a.total)
    .slice(0, 5);

  const lines = [
    "# Live GitHub Pages E2E Execution Summary",
    "",
    `Deployment URL: [${summary.baseUrl}](${summary.baseUrl})`,
    `Execution Date: ${utcStamp}`,
    `Build Status: **${summary.buildStatus}**`,
    `Deployment Status: **${summary.deploymentStatus}**`,
    `Total Test Cases: **${summary.total}**`,
    `Executed: **${summary.executed}** | Passed: **${summary.passed}** | Failed: **${summary.failed}** | Skipped: **${summary.skipped + summary.blocked}**`,
    `Pass Percentage: **${summary.passPercentage.toFixed(2)}%**`,
    `Execution Duration: **${summary.durationSec.toFixed(2)} seconds**`,
    "",
    "### Top Failed Modules",
    ...(topFailedModules.length === 0
      ? ["None (0 module failures)"]
      : topFailedModules.map((m) => `- **${m.module}:** ${m.failed} failed (${m.passRate.toFixed(1)}% Pass)`)),
    "",
    "### Failed Tests",
    ...(failed.length === 0
      ? ["No failed tests detected."]
      : failed.slice(0, 25).map((f) => `- **${f.testId}** — ${f.name}: ${f.failureReason}`)),
    "",
    "### Top Passing Modules",
    ...topPassingModules.map((m) => `- **${m.module}:** ${m.passRate.toFixed(1)}% Pass (${m.passed}/${m.total})`),
    "",
    "### Artifacts Generated",
    "- ✓ Excel Reports (`Automation_Test_Report.xlsx`, `Failed_Test_Cases.xlsx`, `Passed_Test_Cases.xlsx`, `Summary_Report.xlsx`)",
    "- ✓ HTML Reports (`execution-report.html`, `dashboard.html`)",
    "- ✓ Screenshots (Captured upon verification and assertion points)",
    "- ✓ Logs (Rotating execution logs in `automation.log`)",
    "- ✓ JSON Results (`execution-results.json`)",
  ];

  return `${lines.join("\n")}\n`;
}

/**
 * Generate HTML, JSON, Markdown Summary, and Historical trend files.
 */
export function generateAllTextAndHtmlReports(reportData, paths) {
  for (const dir of [
    paths.htmlDir,
    paths.jsonDir,
    paths.summaryDir,
    paths.historyDir,
    paths.automationReports,
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const historyFile = path.join(paths.historyDir, "execution-history.json");
  let history = [];
  if (fs.existsSync(historyFile)) {
    try {
      history = JSON.parse(fs.readFileSync(historyFile, "utf8"));
      if (!Array.isArray(history)) history = [];
    } catch {
      history = [];
    }
  }

  history.push({
    runId: process.env.GITHUB_RUN_ID || `local-${Date.now()}`,
    runNumber: process.env.GITHUB_RUN_NUMBER || "1",
    sha: process.env.GITHUB_SHA || "working-tree",
    timestamp: reportData.summary.timestamp,
    baseUrl: reportData.summary.baseUrl,
    total: reportData.summary.total,
    passed: reportData.summary.passed,
    failed: reportData.summary.failed,
    passPercentage: reportData.summary.passPercentage,
    durationSec: reportData.summary.durationSec,
    overallStatus: reportData.summary.overallStatus,
  });
  history = history.slice(-100);

  fs.writeFileSync(historyFile, JSON.stringify(history, null, 2), "utf8");
  fs.writeFileSync(
    path.join(paths.historyDir, `run-${reportData.summary.timestamp.replace(/[:.]/g, "-")}.json`),
    JSON.stringify(reportData, null, 2),
    "utf8",
  );

  const execHtml = buildExecutionReportHtml(reportData, history);
  const dashHtml = buildDashboardHtml(reportData, history);
  const jsonStr = JSON.stringify(reportData, null, 2);
  const mdSummary = buildMarkdownSummary(reportData);

  fs.writeFileSync(path.join(paths.htmlDir, "execution-report.html"), execHtml, "utf8");
  fs.writeFileSync(path.join(paths.htmlDir, "dashboard.html"), dashHtml, "utf8");
  fs.writeFileSync(path.join(paths.jsonDir, "execution-results.json"), jsonStr, "utf8");
  fs.writeFileSync(path.join(paths.summaryDir, "summary.md"), mdSummary, "utf8");

  // Mirror reports into automation/reports/
  fs.writeFileSync(path.join(paths.automationReports, "execution-report.html"), execHtml, "utf8");
  fs.writeFileSync(path.join(paths.automationReports, "dashboard.html"), dashHtml, "utf8");
  fs.writeFileSync(path.join(paths.automationReports, "execution-results.json"), jsonStr, "utf8");
  fs.writeFileSync(path.join(paths.automationReports, "summary.md"), mdSummary, "utf8");

  const stepSummaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (stepSummaryPath) {
    fs.writeFileSync(stepSummaryPath, mdSummary, "utf8");
  }

  return { mdSummary, historyCount: history.length };
}
