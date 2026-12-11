import fs from "node:fs";
import path from "node:path";

/**
 * Save screenshot PNG into all configured screenshot directories.
 * @param {import('selenium-webdriver').WebDriver} driver
 * @param {string} name
 * @param {string[]} dirs
 * @returns {Promise<string | null>} Relative filename if captured
 */
export async function captureScreenshot(driver, name, dirs) {
  try {
    const safeName = `${name.replace(/[^a-zA-Z0-9_-]/g, "_")}.png`;
    const base64 = await driver.takeScreenshot();
    const buf = Buffer.from(base64, "base64");
    for (const dir of dirs) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, safeName), buf);
    }
    return safeName;
  } catch {
    return null;
  }
}
