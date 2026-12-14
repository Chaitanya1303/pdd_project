import fs from "node:fs";
import path from "node:path";

/**
 * Shared cross-platform Appium WebdriverIO page helper for Android & iOS.
 */
export class BaseMobilePage {
  /**
   * @param {WebdriverIO.Browser} driver
   */
  constructor(driver) {
    this.driver = driver;
  }

  get isIOS() {
    return String(this.driver.capabilities?.platformName || "").toLowerCase() === "ios";
  }

  byText(text) {
    if (this.isIOS) {
      return `//*[@label="${text}" or @name="${text}" or @value="${text}" or contains(@label, "${text}")]`;
    }
    return `android=new UiSelector().textContains("${text}")`;
  }

  byExactText(text) {
    if (this.isIOS) {
      return `//*[@label="${text}" or @name="${text}" or @value="${text}"]`;
    }
    return `android=new UiSelector().text("${text}")`;
  }

  byPlaceholder(placeholder) {
    if (this.isIOS) {
      return `//XCUIElementTypeTextField[@placeholderValue="${placeholder}" or @value="${placeholder}"] | //XCUIElementTypeSecureTextField[@placeholderValue="${placeholder}" or @value="${placeholder}"]`;
    }
    return `android=new UiSelector().text("${placeholder}")`;
  }

  async waitFor(selector, timeout = 15000) {
    const el = await this.driver.$(selector);
    await el.waitForDisplayed({ timeout });
    return el;
  }

  async waitForText(text, timeout = 15000) {
    return this.waitFor(this.byText(text), timeout);
  }

  async tapText(text, timeout = 15000) {
    const el = await this.waitFor(this.byExactText(text), timeout);
    await el.click();
    return el;
  }

  async tapTextContains(text, timeout = 15000) {
    const el = await this.waitFor(this.byText(text), timeout);
    await el.click();
    return el;
  }

  async typeByPlaceholder(placeholder, value, timeout = 15000) {
    const el = await this.waitFor(this.byPlaceholder(placeholder), timeout);
    await el.click();
    await el.clearValue().catch(() => {});
    await el.setValue(value);
    return el;
  }

  async isTextVisible(text, timeout = 3000) {
    try {
      const el = await this.driver.$(this.byText(text));
      await el.waitForDisplayed({ timeout });
      return true;
    } catch {
      return false;
    }
  }

  async scrollDown() {
    const { width, height } = await this.driver.getWindowRect();
    const x = Math.round(width * 0.5);
    await this.driver.performActions([
      {
        type: "pointer",
        id: "finger1",
        parameters: { pointerType: "touch" },
        actions: [
          { type: "pointerMove", duration: 0, x, y: Math.round(height * 0.78) },
          { type: "pointerDown", button: 0 },
          { type: "pause", duration: 100 },
          { type: "pointerMove", duration: 450, x, y: Math.round(height * 0.25) },
          { type: "pointerUp", button: 0 },
        ],
      },
    ]);
    await this.driver.releaseActions().catch(() => {});
  }

  async saveScreenshot(dir, name) {
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${name.replace(/[^a-zA-Z0-9_-]/g, "_")}.png`);
    await this.driver.saveScreenshot(file).catch(() => {});
    return file;
  }
}
