import { By } from "selenium-webdriver";
import { BasePage } from "./BasePage.mjs";

export class AuthModalPage extends BasePage {
  locators = {
    overlay: By.css(".gw-modal-overlay"),
    modal: By.css(".gw-modal"),
    heading: By.css(".gw-modal h2"),
    signInPill: By.xpath("//div[contains(@class,'gw-modal')]//button[normalize-space()='Sign In']"),
    signUpPill: By.xpath("//div[contains(@class,'gw-modal')]//button[normalize-space()='Sign Up']"),
    nameInput: By.css(".gw-modal input[placeholder='Full name']"),
    emailInput: By.css(".gw-modal input[type='email']"),
    passwordInput: By.css(".gw-modal input[placeholder='Password']"),
    togglePwdBtn: By.css(".gw-modal form button[type='button']"),
    submitBtn: By.css(".gw-modal form button[type='submit']"),
    closeBtn: By.xpath("//div[contains(@class,'gw-modal')]/button[last()]"),
    errorBanner: By.css(".gw-modal form div[style*='border-radius: 8px']"),
  };

  async switchToSignUp() {
    await this.click(this.locators.signUpPill);
  }

  async switchToSignIn() {
    await this.click(this.locators.signInPill);
  }

  async close() {
    await this.click(this.locators.closeBtn);
  }

  async togglePasswordVisibility() {
    await this.click(this.locators.togglePwdBtn);
  }

  async fillLogin(email, password) {
    await this.type(this.locators.emailInput, email);
    await this.type(this.locators.passwordInput, password);
  }

  async fillRegister(name, email, password) {
    await this.type(this.locators.nameInput, name);
    await this.type(this.locators.emailInput, email);
    await this.type(this.locators.passwordInput, password);
  }

  async submit() {
    await this.click(this.locators.submitBtn);
  }
}
