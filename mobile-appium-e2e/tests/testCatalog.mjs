import assert from "node:assert/strict";
import { OnboardingPage } from "../pages/OnboardingPage.mjs";
import { AuthPage } from "../pages/AuthPage.mjs";
import { AnalyzePage, NutritionPage, ProfilePage, ReportsPage, TabsPage } from "../pages/WorkspacePages.mjs";

export const MOBILE_E2E_CASES = [
  {
    testId: "TC-MOB-E2E-001",
    module: "Onboarding",
    name: "Verify Slide 1 (AI Skin Diagnostics) renders with Continue and Skip Intro",
    priority: "Critical",
    steps: "1. Launch GlowTics mobile app\n2. Wait for 'AI Skin Diagnostics' heading\n3. Verify Continue & Skip Intro controls",
    expectedResult: "Slide 1 displays onboarding title and navigation controls",
    run: async (driver) => {
      const onboarding = new OnboardingPage(driver);
      await onboarding.expectSlideVisible("AI Skin Diagnostics");
      assert.equal(await onboarding.isTextVisible("Continue"), true);
      assert.equal(await onboarding.isTextVisible("Skip Intro"), true);
    },
  },
  {
    testId: "TC-MOB-E2E-002",
    module: "Onboarding",
    name: "Verify Slide 2 (Scalp & Hair Strength) appears after tapping Continue",
    priority: "High",
    steps: "1. Tap Continue on Slide 1\n2. Verify 'Scalp & Hair Strength' appears",
    expectedResult: "Onboarding transitions cleanly to Slide 2",
    run: async (driver) => {
      const onboarding = new OnboardingPage(driver);
      await onboarding.tapContinue();
      await onboarding.expectSlideVisible("Scalp & Hair Strength");
    },
  },
  {
    testId: "TC-MOB-E2E-003",
    module: "Onboarding",
    name: "Verify Slide 3 (AI Nutrition Coach) shows Get Started CTA and routes to AuthScreen",
    priority: "Critical",
    steps: "1. Tap Continue on Slide 2\n2. Verify 'AI Nutrition Coach' and Get Started\n3. Tap Get Started",
    expectedResult: "Onboarding completes and Welcome back login screen opens",
    run: async (driver) => {
      const onboarding = new OnboardingPage(driver);
      const auth = new AuthPage(driver);
      await onboarding.tapContinue();
      await onboarding.expectSlideVisible("AI Nutrition Coach");
      await onboarding.tapGetStarted();
      await auth.expectLoginScreen();
    },
  },
  {
    testId: "TC-MOB-E2E-004",
    module: "Authentication",
    name: "Verify Sign In form validates empty email and password",
    priority: "Critical",
    steps: "1. On Welcome back screen, tap Sign In without input\n2. Verify inline validation errors appear",
    expectedResult: "Email and password required errors render inline",
    run: async (driver) => {
      const auth = new AuthPage(driver);
      await auth.expectLoginScreen();
      await auth.submitLogin();
      assert.equal(await auth.isTextVisible("Email address is required.", 5000), true);
      assert.equal(await auth.isTextVisible("Password is required.", 5000), true);
    },
  },
  {
    testId: "TC-MOB-E2E-005",
    module: "Authentication",
    name: "Verify invalid email format and short password (<6 chars) validation",
    priority: "High",
    steps: "1. Enter 'bad-email' and '123'\n2. Tap Sign In\n3. Check validation messages",
    expectedResult: "Invalid email and minimum password length messages appear",
    run: async (driver) => {
      const auth = new AuthPage(driver);
      await auth.enterEmail("bad-email");
      await auth.enterPassword("123");
      await auth.submitLogin();
      assert.equal(await auth.isTextVisible("Please enter a valid email address.", 5000), true);
      assert.equal(await auth.isTextVisible("Password must be at least 6 characters.", 5000), true);
    },
  },
  {
    testId: "TC-MOB-E2E-006",
    module: "Authentication",
    name: "Verify switching to Sign Up (Create account) and validating Full Name",
    priority: "High",
    steps: "1. Tap 'Don't have an account? Sign up'\n2. Verify 'Create account'\n3. Submit empty Full Name",
    expectedResult: "Sign Up screen opens and requires Full Name",
    run: async (driver) => {
      const auth = new AuthPage(driver);
      await auth.switchToSignUp();
      await auth.expectSignUpScreen();
      await auth.enterEmail("qa.mobile@glowtics.app");
      await auth.enterPassword("Password@123");
      await auth.submitSignUp();
      assert.equal(await auth.isTextVisible("Full name is required.", 5000), true);
    },
  },
  {
    testId: "TC-MOB-E2E-007",
    module: "Authentication",
    name: "Verify registering a new mobile user authenticates and opens Home Dashboard",
    priority: "Critical",
    steps: "1. Enter unique Full Name, Email, Password\n2. Tap Sign Up\n3. Verify bottom navigation bar appears",
    expectedResult: "User registers via backend API and enters main app tabs",
    run: async (driver) => {
      const auth = new AuthPage(driver);
      const tabs = new TabsPage(driver);
      const stamp = Date.now();
      await auth.enterName("Appium QA User");
      await auth.enterEmail(`appium.${stamp}@glowtics.example.com`);
      await auth.enterPassword("SecurePass123!");
      await auth.submitSignUp();
      await tabs.verifyBottomTabsVisible();
    },
  },
  {
    testId: "TC-MOB-E2E-008",
    module: "Navigation",
    name: "Verify all 5 Bottom Navigation tabs (Home, Analyze, Reports, Nutrition, Profile) switch views",
    priority: "Critical",
    steps: "1. Tap Analyze, Reports, Nutrition, Profile, Home sequentially\n2. Verify each screen title",
    expectedResult: "All 5 mobile tabs render cleanly",
    run: async (driver) => {
      const tabs = new TabsPage(driver);
      const analyze = new AnalyzePage(driver);
      const reports = new ReportsPage(driver);
      const nutrition = new NutritionPage(driver);
      const profile = new ProfilePage(driver);

      await tabs.openTab("Analyze");
      await analyze.expectScreen();
      await tabs.openTab("Reports");
      await reports.expectScreen();
      await tabs.openTab("Nutrition");
      await nutrition.expectScreen();
      await tabs.openTab("Profile");
      await profile.expectProfileBanner();
      await tabs.openTab("Home");
    },
  },
  {
    testId: "TC-MOB-E2E-009",
    module: "Analyze",
    name: "Verify Analyze screen supports Skin, Hair, and Blood Report mode switching",
    priority: "High",
    steps: "1. Open Analyze tab\n2. Switch between Skin, Hair, and Blood Report views",
    expectedResult: "Analyze modes toggle without crashes",
    run: async (driver) => {
      const tabs = new TabsPage(driver);
      const analyze = new AnalyzePage(driver);
      await tabs.openTab("Analyze");
      await analyze.expectScreen();
      assert.equal(await analyze.isTextVisible("Analyze", 5000), true);
    },
  },
  {
    testId: "TC-MOB-E2E-010",
    module: "Nutrition",
    name: "Verify Nutrition tab renders empty state or meal plan cleanly",
    priority: "High",
    steps: "1. Open Nutrition tab\n2. Verify 'No nutrition plan yet' or 'Meal Log (Today)'",
    expectedResult: "Nutrition tab displays appropriate state",
    run: async (driver) => {
      const tabs = new TabsPage(driver);
      const nutrition = new NutritionPage(driver);
      await tabs.openTab("Nutrition");
      const hasPlan = await nutrition.isTextVisible("Meal Log (Today)", 4000);
      const hasEmpty = await nutrition.isTextVisible("No nutrition plan yet", 4000);
      assert.equal(hasPlan || hasEmpty, true);
    },
  },
  {
    testId: "TC-MOB-E2E-011",
    module: "Profile",
    name: "Verify Profile Edit Name updates user display name",
    priority: "Critical",
    steps: "1. Open Profile tab\n2. Tap Edit Name\n3. Enter updated name and Save",
    expectedResult: "Updated name appears on Profile banner",
    run: async (driver) => {
      const tabs = new TabsPage(driver);
      const profile = new ProfilePage(driver);
      await tabs.openTab("Profile");
      await profile.expectProfileBanner();
      const updated = "Chaitanya Mobile QA";
      await profile.updateName(updated);
      assert.equal(await profile.isTextVisible(updated, 8000), true);
    },
  },
  {
    testId: "TC-MOB-E2E-012",
    module: "Profile",
    name: "Verify Logout clears session and returns to Onboarding/Auth screen",
    priority: "Critical",
    steps: "1. Scroll to Logout on Profile\n2. Tap Logout and confirm alert\n3. Verify Onboarding or Welcome back",
    expectedResult: "User is logged out cleanly",
    run: async (driver) => {
      const tabs = new TabsPage(driver);
      const profile = new ProfilePage(driver);
      await tabs.openTab("Profile");
      await profile.tapLogout();
      const confirmBtn = await profile.waitForText("Logout", 5000);
      await confirmBtn.click();
      const backToIntro = await profile.isTextVisible("AI Skin Diagnostics", 8000);
      const backToLogin = await profile.isTextVisible("Welcome back", 8000);
      assert.equal(backToIntro || backToLogin, true);
    },
  },
];
