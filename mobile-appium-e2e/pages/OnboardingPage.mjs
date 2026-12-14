import { BaseMobilePage } from "./BaseMobilePage.mjs";

/**
 * Page object for OnboardingScreen.tsx (3 slides + Continue / Get Started / Skip Intro).
 */
export class OnboardingPage extends BaseMobilePage {
  async expectSlideVisible(title) {
    return this.waitForText(title, 15000);
  }

  async tapContinue() {
    return this.tapText("Continue");
  }

  async tapGetStarted() {
    return this.tapText("Get Started");
  }

  async tapSkipIntro() {
    return this.tapText("Skip Intro");
  }

  async completeAllSlides() {
    await this.expectSlideVisible("AI Skin Diagnostics");
    await this.tapContinue();
    await this.expectSlideVisible("Scalp & Hair Strength");
    await this.tapContinue();
    await this.expectSlideVisible("AI Nutrition Coach");
    await this.tapGetStarted();
  }
}
