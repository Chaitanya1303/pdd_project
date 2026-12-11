import { Builder, logging } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";

/**
 * Create a configured Headless Chrome WebDriver instance with browser console logging enabled.
 * @param {{ headless?: boolean, pageLoadTimeoutMs?: number, width?: number, height?: number }} opts
 */
export async function createChromeDriver(opts = {}) {
  const {
    headless = true,
    pageLoadTimeoutMs = 30000,
    width = 1440,
    height = 900,
  } = opts;

  const options = new chrome.Options();
  if (headless) {
    options.addArguments("--headless=new");
  }
  options.addArguments(
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
    "--disable-extensions",
    `--window-size=${width},${height}`,
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  );

  if (process.env.CHROME_BIN) {
    options.setChromeBinaryPath(process.env.CHROME_BIN);
  }

  const prefs = new logging.Preferences();
  prefs.setLevel(logging.Type.BROWSER, logging.Level.ALL);
  options.setLoggingPrefs(prefs);

  const driver = await new Builder()
    .forBrowser("chrome")
    .setChromeOptions(options)
    .build();

  await driver.manage().setTimeouts({
    pageLoad: pageLoadTimeoutMs,
    script: 15000,
    implicit: 0,
  });

  return driver;
}

/**
 * Drain browser console logs for diagnostics and failure reporting.
 * @param {import('selenium-webdriver').WebDriver} driver
 */
export async function readBrowserConsoleLogs(driver) {
  try {
    const entries = await driver.manage().logs().get(logging.Type.BROWSER);
    return entries.map((e) => ({
      level: e.level?.name || "INFO",
      message: e.message,
      timestamp: e.timestamp,
    }));
  } catch {
    return [];
  }
}
