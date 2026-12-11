import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage.mjs";

export class DashboardPage extends BasePage {
  locators = {
    startAiScanBtn: By.xpath("//button[contains(., 'Start AI Scan')]"),
    analyzeQuickBtn: By.xpath("//button[contains(., 'Analyze')]"),
    glowRingSvg: By.css("svg circle"),
    heading: By.css("h1, h2"),
  };
}
