import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage.mjs";

export class LandingPage extends BasePage {
  locators = {
    navSignInBtn: By.xpath("//nav//button[normalize-space()='Sign In']"),
    navGetStartedBtn: By.xpath("//nav//button[normalize-space()='Get Started']"),
    goToDashboardBtn: By.xpath("//button[contains(., 'Go to Dashboard')]"),
    howItWorksSection: By.id("how-it-works"),
    heroHeading: By.css("h1"),
    marqueeTrack: By.css(".gw-marquee-track"),
    ctaButtons: By.css("button.gw-btn-teal-dark"),
  };

  async openSignInModal() {
    await this.click(this.locators.navSignInBtn);
  }

  async openGetStartedModal() {
    await this.click(this.locators.navGetStartedBtn);
  }

  async goToDashboard() {
    await this.click(this.locators.goToDashboardBtn);
  }
}
