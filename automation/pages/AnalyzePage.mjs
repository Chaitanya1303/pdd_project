import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage.mjs";

export class AnalyzePage extends BasePage {
  locators = {
    heading: By.xpath("//h1[normalize-space()='AI Analysis']"),
    skinCarePill: By.xpath("//button[contains(., 'Skin Care') and contains(@class,'gw-pill')]"),
    hairCarePill: By.xpath("//button[contains(., 'Hair Care') and contains(@class,'gw-pill')]"),
    bloodReportPill: By.xpath("//button[contains(., 'Blood Report') and contains(@class,'gw-pill')]"),
    skinFocusPill: By.xpath("//button[contains(., 'Skin Care Focus')]"),
    hairFocusPill: By.xpath("//button[contains(., 'Hair Care Focus')]"),
    fileInput: By.css("input[type='file']"),
    sleepSlider: By.css("input.gw-range-sleep"),
    stressSlider: By.css("input.gw-range-stress"),
    waterSlider: By.css("input.gw-range-water"),
    yesButtons: By.xpath("//button[normalize-space()='Yes']"),
    noButtons: By.xpath("//button[normalize-space()='No']"),
    brandInputs: By.css("input[placeholder*='brand']"),
    analyzeCtaBtn: By.xpath("//button[contains(., 'Analyze with AI')]"),
    diagnosticModal: By.css(".gw-modal-overlay .gw-modal"),
    answerQuestionsBtn: By.xpath("//button[contains(., 'Diagnostic Answers') or contains(., 'Answer Diagnostic Questions')]"),
    clearUploadBtn: By.xpath("//button[contains(@title,'Remove') or contains(., 'Remove') or .//*[name()='svg']]"),
  };

  async selectMode(modeLabel) {
    if (modeLabel === "Skin Care") await this.click(this.locators.skinCarePill);
    else if (modeLabel === "Hair Care") await this.click(this.locators.hairCarePill);
    else await this.click(this.locators.bloodReportPill);
  }

  async uploadFile(filePath) {
    const input = await this.driver.findElement(this.locators.fileInput);
    await input.sendKeys(filePath);
  }
}
