import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage.mjs";

export class ProfilePage extends BasePage {
  locators = {
    heading: By.xpath("//h1[normalize-space()='Profile']"),
    editNameBtn: By.xpath("//button[normalize-space()='Edit Name']"),
    saveNameBtn: By.xpath("//button[normalize-space()='Save']"),
    nameInput: By.css("input.gw-input[style*='text-align: center']"),
    addProductInput: By.css("input[placeholder='Add product name']"),
    addProductBtn: By.xpath("//button[normalize-space()='Add']"),
    reanalyzeBtn: By.xpath("//button[contains(., 'Re-analyze')]"),
    signOutBtn: By.xpath("//div[contains(@class,'gw-tab-content')]//button[contains(., 'Sign Out')]"),
    lifestyleSnapshot: By.xpath("//div[contains(., 'Lifestyle Snapshot')]"),
  };

  async addProduct(productName) {
    await this.type(this.locators.addProductInput, productName);
    await this.click(this.locators.addProductBtn);
  }

  async editUserName(newName) {
    await this.click(this.locators.editNameBtn);
    await this.type(this.locators.nameInput, newName);
    await this.click(this.locators.saveNameBtn);
  }
}
