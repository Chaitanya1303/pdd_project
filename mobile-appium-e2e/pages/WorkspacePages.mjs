import { BaseMobilePage } from "./BaseMobilePage.mjs";

/**
 * Bottom navigation bar & screen tabs in GlowticsMobile.tsx:
 * Home, Analyze, Reports, Nutrition, Profile.
 */
export class TabsPage extends BaseMobilePage {
  async openTab(label) {
    return this.tapText(label);
  }

  async verifyBottomTabsVisible() {
    for (const label of ["Home", "Analyze", "Reports", "Nutrition", "Profile"]) {
      await this.waitForText(label, 10000);
    }
  }
}

export class AnalyzePage extends BaseMobilePage {
  async expectScreen() {
    return this.waitForText("Analyze", 10000);
  }

  async selectMode(label) {
    return this.tapTextContains(label);
  }
}

export class ReportsPage extends BaseMobilePage {
  async expectScreen() {
    return this.waitForText("Reports", 10000);
  }
}

export class NutritionPage extends BaseMobilePage {
  async expectScreen() {
    return this.waitForText("Nutrition", 10000);
  }
}

export class ProfilePage extends BaseMobilePage {
  async expectProfileBanner() {
    return this.waitForText("Skin & Hair Profile", 10000);
  }

  async tapEditName() {
    return this.tapText("Edit Name");
  }

  async updateName(newName) {
    await this.tapEditName();
    await this.typeByPlaceholder("Your name", newName);
    await this.tapText("Save");
  }

  async tapLogout() {
    await this.scrollDown();
    return this.tapText("Logout");
  }
}
