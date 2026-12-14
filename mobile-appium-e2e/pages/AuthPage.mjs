import { BaseMobilePage } from "./BaseMobilePage.mjs";

/**
 * Page object for AuthScreen.tsx (Welcome back / Create account / validation / Sign In / Sign Up).
 */
export class AuthPage extends BaseMobilePage {
  async expectLoginScreen() {
    return this.waitForText("Welcome back", 15000);
  }

  async expectSignUpScreen() {
    return this.waitForText("Create account", 15000);
  }

  async switchToSignUp() {
    return this.tapTextContains("Sign up");
  }

  async switchToSignIn() {
    return this.tapTextContains("Sign in");
  }

  async enterName(name) {
    return this.typeByPlaceholder("Full Name", name);
  }

  async enterEmail(email) {
    return this.typeByPlaceholder("Email Address", email);
  }

  async enterPassword(password) {
    return this.typeByPlaceholder("Password", password);
  }

  async submitLogin() {
    return this.tapText("Sign In");
  }

  async submitSignUp() {
    return this.tapText("Sign Up");
  }

  async login(email, password) {
    await this.expectLoginScreen();
    await this.enterEmail(email);
    await this.enterPassword(password);
    await this.submitLogin();
  }

  async register(name, email, password) {
    await this.switchToSignUp();
    await this.expectSignUpScreen();
    await this.enterName(name);
    await this.enterEmail(email);
    await this.enterPassword(password);
    await this.submitSignUp();
  }
}
