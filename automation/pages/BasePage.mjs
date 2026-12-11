import { By } from "selenium-webdriver";
import { waitForAppReady, waitForClickable, waitForVisible } from "../utils/waits.mjs";
import { TEST_DATA } from "../data/testData.mjs";

export class BasePage {
  /**
   * @param {import('selenium-webdriver').WebDriver} driver
   * @param {string} baseUrl
   * @param {number} explicitWaitMs
   */
  constructor(driver, baseUrl, explicitWaitMs = 12000) {
    this.driver = driver;
    this.baseUrl = baseUrl;
    this.waitMs = explicitWaitMs;
  }

  async open(subPath = "") {
    const target = subPath ? new URL(subPath, this.baseUrl).toString() : this.baseUrl;
    await this.driver.get(target);
    await waitForAppReady(this.driver, this.waitMs);
  }

  async getTitle() {
    return this.driver.getTitle();
  }

  async getCurrentUrl() {
    return this.driver.getCurrentUrl();
  }

  async findVisible(locator) {
    return waitForVisible(this.driver, locator, this.waitMs);
  }

  async click(locator) {
    const el = await waitForClickable(this.driver, locator, this.waitMs);
    await this.driver.executeScript("arguments[0].scrollIntoView({block:'center'});", el);
    try {
      await el.click();
    } catch {
      await this.driver.executeScript("arguments[0].click();", el);
    }
    return el;
  }

  async type(locator, text, clearFirst = true) {
    const el = await this.findVisible(locator);
    if (clearFirst) {
      await el.clear();
    }
    await el.sendKeys(text);
    return el;
  }

  async exists(locator) {
    const list = await this.driver.findElements(locator);
    return list.length > 0;
  }

  async isVisible(locator) {
    const list = await this.driver.findElements(locator);
    if (list.length === 0) return false;
    try {
      return await list[0].isDisplayed();
    } catch {
      return false;
    }
  }

  async getBodyText() {
    return this.driver.executeScript("return document.body ? document.body.innerText : '';");
  }

  async clearSessionAndReload() {
    await this.driver.executeScript("localStorage.clear(); sessionStorage.clear();");
    await this.open();
  }

  /**
   * Seed authenticated session state via localStorage (using live deployed app's STORAGE_KEY).
   * @param {{ name?: string, email?: string, withSeededData?: boolean }} opts
   */
  async seedAuthenticatedSession(opts = {}) {
    const {
      name = TEST_DATA.users.primary.name,
      email = TEST_DATA.users.primary.email,
      withSeededData = true,
    } = opts;

    const appData = withSeededData
      ? JSON.parse(JSON.stringify(TEST_DATA.seededAppData))
      : {
          user: { name, memberSince: "December 2026", streak: 1 },
          analysisResults: { skinAnalysis: null, hairAnalysis: null, lastAnalyzedAt: null, skinAnswers: [], hairAnswers: [] },
          nutritionLog: { breakfast: [], lunch: [], dinner: [], snacks: [] },
          nutritionInsights: null,
          reports: { glowScoreHistory: [], triggerHistory: [], productLog: [], savedReports: [] },
          products: [],
          dailyLog: { sleep: 7, stress: 2, water: 4, food: [], productsUsed: [] },
          activity: [],
          achievements: [],
          logDays: [],
        };
    appData.user.name = name;

    const key = TEST_DATA.storageKey;
    const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InFhLTEiLCJlbWFpbCI6InFhQGV4YW1wbGUuY29tIn0.sig";
    const profile = { id: "qa-1", name, email };

    await this.driver.executeScript(
      `
      localStorage.setItem(arguments[0], JSON.stringify(arguments[1]));
      localStorage.setItem(arguments[0] + "_token", JSON.stringify(arguments[2]));
      localStorage.setItem(arguments[0] + "_profile", JSON.stringify(arguments[3]));
      localStorage.setItem(arguments[0] + "_onboarded", JSON.stringify(true));
      `,
      key,
      appData,
      token,
      profile,
    );
    await this.open();
    await this.click(By.xpath("//button[contains(., 'Go to Dashboard')]"));
    await waitForVisible(this.driver, By.xpath("//button[contains(., 'Dashboard')]"), this.waitMs);
  }
}
