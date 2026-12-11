import { until } from "selenium-webdriver";

/**
 * Wait until element matching locator exists and is visible.
 * @param {import('selenium-webdriver').WebDriver} driver
 * @param {import('selenium-webdriver').By} locator
 * @param {number} timeoutMs
 */
export async function waitForVisible(driver, locator, timeoutMs = 12000) {
  const el = await driver.wait(until.elementLocated(locator), timeoutMs, `Element not located: ${locator}`);
  await driver.wait(until.elementIsVisible(el), timeoutMs, `Element not visible: ${locator}`);
  return el;
}

/**
 * Wait until element is visible and enabled (clickable).
 * @param {import('selenium-webdriver').WebDriver} driver
 * @param {import('selenium-webdriver').By} locator
 * @param {number} timeoutMs
 */
export async function waitForClickable(driver, locator, timeoutMs = 12000) {
  const el = await waitForVisible(driver, locator, timeoutMs);
  await driver.wait(until.elementIsEnabled(el), timeoutMs, `Element not enabled: ${locator}`);
  return el;
}

/**
 * Wait until document.readyState === "complete" and root content has mounted.
 * @param {import('selenium-webdriver').WebDriver} driver
 * @param {number} timeoutMs
 */
export async function waitForAppReady(driver, timeoutMs = 15000) {
  await driver.wait(async () => {
    return driver.executeScript(
      "return document.readyState === 'complete' && document.body && document.body.innerText.trim().length > 0;",
    );
  }, timeoutMs, "Application failed to render root content");
}
