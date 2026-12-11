import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage.mjs";

export class TopNavPage extends BasePage {
  locators = {
    nav: By.css("nav"),
    logo: By.xpath("//nav//span[contains(., 'Glow')]"),
    desktopTab: (label) => By.xpath(`//nav//div[contains(@class,'gw-desktop-only')]//button[contains(., '${label}')]`),
    signOutBtn: By.xpath("//nav//button[normalize-space()='Sign Out']"),
    hamburgerBtn: By.css("nav button.gw-mobile-hamburger"),
    mobileTab: (label) => By.xpath(`//nav/div[2]//button[contains(., '${label}')]`),
  };

  async selectTab(label) {
    await this.click(this.locators.desktopTab(label));
  }

  async clickLogo() {
    await this.click(this.locators.logo);
  }
}
