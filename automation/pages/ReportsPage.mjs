import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage.mjs";

export class ReportsPage extends BasePage {
  locators = {
    heading: By.xpath("//h1[contains(., 'Reports')]"),
    startAnalysisBtn: By.xpath("//button[contains(., 'Start Analysis')]"),
    reportCards: By.css(".gw-card-hover"),
  };
}
