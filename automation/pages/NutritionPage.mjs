import { By, Key } from "selenium-webdriver";
import { BasePage } from "./BasePage.mjs";

export class NutritionPage extends BasePage {
  locators = {
    heading: By.xpath("//h1[normalize-space()='Nutrition Tracker']"),
    foodInput: By.css("input[placeholder='Type food and press Enter']"),
    getInsightsBtn: By.xpath("//button[contains(., 'Get AI Nutrition Insights')]"),
    sectionAddBtn: (sec) =>
      By.xpath(`//div[contains(@style,'capitalize') and contains(., '${sec}')]/following-sibling::button`),
    foodChipDeleteBtn: (foodName) =>
      By.xpath(`//span[contains(., '${foodName}')]//button`),
  };

  async addFoodToSection(sectionName, foodName) {
    await this.click(this.locators.sectionAddBtn(sectionName));
    const input = await this.findVisible(this.locators.foodInput);
    await input.clear();
    await input.sendKeys(foodName, Key.ENTER);
  }

  async deleteFood(foodName) {
    await this.click(this.locators.foodChipDeleteBtn(foodName));
  }
}
