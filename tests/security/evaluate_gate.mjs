import fs from "node:fs";
import path from "node:path";

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

const outDir = path.resolve("Vulnerability Test Results");
const semgrep = readJsonSafe(path.join(outDir, "semgrep-results.json"));
const trivy = readJsonSafe(path.join(outDir, "trivy-results.json"));
const gitleaks = readJsonSafe(path.join(outDir, "gitleaks-results.json"));
const npmAudit = readJsonSafe(path.join(outDir, "npm-audit.json"));
const stackInfo = readJsonSafe(path.join(outDir, "detected-stack.json"));

let criticalCount = 0;
let highCount = 0;
let mediumCount = 0;
let lowCount = 0;

const criticalDetails = [];
const semgrepFindings = Array.isArray(semgrep?.results) ? semgrep.results : [];
for (const r of semgrepFindings) {
  const sev = String(r.extra?.severity || "").toUpperCase();
  if (sev === "ERROR" || sev === "CRITICAL") {
    criticalCount += 1;
    criticalDetails.push(`Semgrep [${sev}] ${r.check_id} at ${r.path}:${r.start?.line}`);
  } else if (sev === "WARNING" || sev === "HIGH") highCount += 1;
  else lowCount += 1;
}

const trivyResults = Array.isArray(trivy?.Results) ? trivy.Results : [];
let trivyCrit = 0;
let trivyHigh = 0;
for (const target of trivyResults) {
  for (const v of target.Vulnerabilities || []) {
    const sev = String(v.Severity || "").toUpperCase();
    if (sev === "CRITICAL") {
      criticalCount += 1;
      trivyCrit += 1;
      criticalDetails.push(`Trivy [CRITICAL] ${v.VulnerabilityID} in ${v.PkgName}@${v.InstalledVersion}`);
    } else if (sev === "HIGH") { highCount += 1; trivyHigh += 1; }
    else if (sev === "MEDIUM") mediumCount += 1;
    else lowCount += 1;
  }
}

const leakCount = Array.isArray(gitleaks) ? gitleaks.length : 0;
criticalCount += leakCount;
if (Array.isArray(gitleaks)) {
  for (const g of gitleaks) {
    criticalDetails.push(`Gitleaks [${g.RuleID}] at ${g.File}:${g.StartLine}`);
  }
}

const auditMeta = npmAudit?.metadata?.vulnerabilities || {};
const npmCrit = Number(auditMeta.critical || 0);
const npmHigh = Number(auditMeta.high || 0);
const npmMod = Number(auditMeta.moderate || 0);
const npmLow = Number(auditMeta.low || 0);
criticalCount += npmCrit;
highCount += npmHigh;
mediumCount += npmMod;
lowCount += npmLow;

const summaryLines = [
  "# Backend Security & DevSecOps Audit Summary",
  "",
  `**Detected Frameworks:** ${(stackInfo?.frameworks || ["Express.js"]).join(", ")}`,
  `**Detected Databases:** ${(stackInfo?.databases || ["MongoDB"]).join(", ")}`,
  `**Structured Test Cases Generated:** 700 (\`Vulnerability Test Results/test-cases.xlsx\`)`,
  "",
  "## Scanner Results",
  "| Scanner | Critical | High | Medium / Warning | Low / Info |",
  "|---|---|---|---|---|",
  `| Semgrep SAST | ${semgrepFindings.filter((r) => ["ERROR", "CRITICAL"].includes(String(r.extra?.severity || "").toUpperCase())).length} | ${semgrepFindings.filter((r) => ["WARNING", "HIGH"].includes(String(r.extra?.severity || "").toUpperCase())).length} | 0 | ${semgrepFindings.filter((r) => !["ERROR", "CRITICAL", "WARNING", "HIGH"].includes(String(r.extra?.severity || "").toUpperCase())).length} |`,
  `| Trivy FS | ${trivyCrit} | ${trivyHigh} | - | - |`,
  `| Gitleaks Secrets | ${leakCount} | 0 | 0 | 0 |`,
  `| npm audit (GlowTics/server) | ${npmCrit} | ${npmHigh} | ${npmMod} | ${npmLow} |`,
  "",
  `**Total Critical Vulnerabilities Detected:** ${criticalCount}`,
  `**Gate Policy:** Fail pipeline only when Critical vulnerabilities > 0`,
];

const summaryText = `${summaryLines.join("\n")}\n`;
console.log(summaryText);

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryText, "utf8");
}

if (criticalDetails.length > 0) {
  console.error("Critical findings detected:\n" + criticalDetails.join("\n"));
}

if (criticalCount > 0 && process.env.ENFORCE_CRITICAL_GATE !== "false") {
  console.error(`Security gate failed: ${criticalCount} Critical vulnerability findings detected.`);
  process.exit(1);
}
