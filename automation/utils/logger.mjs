import fs from "node:fs";
import path from "node:path";

export class ExecutionLogger {
  /**
   * @param {string[]} logDirs
   */
  constructor(logDirs = []) {
    this.logDirs = logDirs;
    this.lines = [];
    for (const dir of this.logDirs) {
      fs.mkdirSync(dir, { recursive: true });
    }
    this.logFiles = this.logDirs.flatMap((dir) => [
      path.join(dir, "automation.log"),
      path.join(dir, "execution.log"),
    ]);
  }

  /**
   * @param {"INFO"|"WARN"|"ERROR"|"PASS"|"FAIL"} level
   * @param {string} message
   */
  log(level, message) {
    const line = `[${new Date().toISOString()}] [${level}] ${message}`;
    this.lines.push(line);
    if (level === "ERROR" || level === "FAIL") {
      console.error(line);
    } else if (level === "INFO" || level === "WARN") {
      console.log(line);
    }
  }

  info(msg) { this.log("INFO", msg); }
  warn(msg) { this.log("WARN", msg); }
  error(msg) { this.log("ERROR", msg); }
  pass(msg) { this.log("PASS", msg); }
  fail(msg) { this.log("FAIL", msg); }

  flush() {
    const content = `${this.lines.join("\n")}\n`;
    for (const file of this.logFiles) {
      fs.writeFileSync(file, content, "utf8");
    }
    return this.logFiles;
  }
}
