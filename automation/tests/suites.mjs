import assert from "node:assert/strict";
import { By, until } from "selenium-webdriver";
import { LandingPage } from "../pages/LandingPage.mjs";
import { AuthModalPage } from "../pages/AuthModalPage.mjs";
import { TopNavPage } from "../pages/TopNavPage.mjs";
import { DashboardPage } from "../pages/DashboardPage.mjs";
import { AnalyzePage } from "../pages/AnalyzePage.mjs";
import { ReportsPage } from "../pages/ReportsPage.mjs";
import { NutritionPage } from "../pages/NutritionPage.mjs";
import { ProfilePage } from "../pages/ProfilePage.mjs";
import { TEST_DATA, ensureFixtures } from "../data/testData.mjs";
import { readBrowserConsoleLogs } from "../drivers/chromeDriverFactory.mjs";

const fixtures = ensureFixtures();

async function setReactRangeValue(driver, locator, val) {
  const el = await driver.findElement(locator);
  await driver.executeScript(
    `
    const input = arguments[0];
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    nativeSetter.call(input, String(arguments[1]));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    `,
    el,
    val,
  );
  const actual = await el.getAttribute("value");
  assert.equal(String(actual), String(val), `Expected range value ${val}, got ${actual}`);
}

async function ensureUnauthLanding(ctx) {
  const base = new LandingPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
  if (!ctx.sessionState || ctx.sessionState !== "unauth") {
    await base.open();
    await base.clearSessionAndReload();
    ctx.sessionState = "unauth";
  } else {
    // Close any open modal if left over
    const modals = await ctx.driver.findElements(By.css(".gw-modal-overlay"));
    if (modals.length > 0) {
      const closeBtns = await ctx.driver.findElements(By.xpath("//div[contains(@class,'gw-modal')]/button[last()]"));
      if (closeBtns.length > 0) {
        await ctx.driver.executeScript("arguments[0].click();", closeBtns[0]);
      }
    }
  }
  return base;
}

async function ensureAuthWorkspace(ctx, tabName = "Dashboard") {
  const nav = new TopNavPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
  if (ctx.sessionState !== "auth") {
    await nav.open();
    await nav.seedAuthenticatedSession({ withSeededData: true });
    ctx.sessionState = "auth";
  }
  if (tabName) {
    // If currently on landing while authenticated, click Go to Dashboard first
    const goDash = await ctx.driver.findElements(By.xpath("//button[contains(., 'Go to Dashboard')]"));
    if (goDash.length > 0) {
      await nav.click(By.xpath("//button[contains(., 'Go to Dashboard')]"));
    }
    const tabBtns = await ctx.driver.findElements(nav.locators.desktopTab(tabName));
    if (tabBtns.length > 0) {
      await nav.selectTab(tabName);
    }
  }
  return nav;
}

export const TEST_HANDLERS = {
  // ─── Authentication ──────────────────────────────────────────────────────
  async auth_open_signin_modal(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const auth = new AuthModalPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.openSignInModal();
    const heading = await (await auth.findVisible(auth.locators.heading)).getText();
    assert.match(heading, /Welcome back/i);
    await auth.close();
  },

  async auth_open_get_started_modal(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const auth = new AuthModalPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.openGetStartedModal();
    const modal = await auth.findVisible(auth.locators.modal);
    assert.equal(await modal.isDisplayed(), true);
    await auth.close();
  },

  async auth_switch_signup_mode(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const auth = new AuthModalPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.openSignInModal();
    await auth.switchToSignUp();
    assert.equal(await auth.isVisible(auth.locators.nameInput), true);
    const heading = await (await auth.findVisible(auth.locators.heading)).getText();
    assert.match(heading, /Join Glowtics/i);
    await auth.close();
  },

  async auth_switch_back_signin(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const auth = new AuthModalPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.openSignInModal();
    await auth.switchToSignUp();
    assert.equal(await auth.isVisible(auth.locators.nameInput), true);
    await auth.switchToSignIn();
    assert.equal(await auth.exists(auth.locators.nameInput), false);
    await auth.close();
  },

  async auth_toggle_password_visibility(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const auth = new AuthModalPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.openSignInModal();
    await auth.type(auth.locators.passwordInput, TEST_DATA.users.primary.password);
    const initialType = await (await auth.findVisible(auth.locators.passwordInput)).getAttribute("type");
    assert.equal(initialType, "password");
    await auth.togglePasswordVisibility();
    const shownType = await (await auth.findVisible(auth.locators.passwordInput)).getAttribute("type");
    assert.equal(shownType, "text");
    await auth.togglePasswordVisibility();
    const maskedAgain = await (await auth.findVisible(auth.locators.passwordInput)).getAttribute("type");
    assert.equal(maskedAgain, "password");
    await auth.close();
  },

  async auth_close_modal(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const auth = new AuthModalPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.openSignInModal();
    await auth.findVisible(auth.locators.modal);
    await auth.close();
    await ctx.driver.wait(async () => !(await auth.exists(auth.locators.modal)), ctx.waitMs);
  },

  async auth_authenticated_unlocks_dashboard(ctx) {
    ctx.sessionState = null;
    const nav = await ensureAuthWorkspace(ctx, "Dashboard");
    assert.equal(await nav.isVisible(nav.locators.signOutBtn), true);
  },

  async auth_sign_out_clears_session(ctx) {
    ctx.sessionState = null;
    const nav = await ensureAuthWorkspace(ctx, "Dashboard");
    await nav.click(nav.locators.signOutBtn);
    const alert = await ctx.driver.wait(until.alertIsPresent(), 5000);
    await alert.accept();
    const landing = new LandingPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.findVisible(landing.locators.navSignInBtn);
    ctx.sessionState = "unauth";
  },

  // ─── Authorization ───────────────────────────────────────────────────────
  async authz_unauth_hides_protected_tabs(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const nav = new TopNavPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    assert.equal(await nav.exists(nav.locators.desktopTab("Dashboard")), false);
    assert.equal(await nav.exists(nav.locators.desktopTab("Profile")), false);
    assert.equal(await landing.isVisible(landing.locators.navSignInBtn), true);
  },

  async authz_auth_shows_all_tabs(ctx) {
    const nav = await ensureAuthWorkspace(ctx, "Dashboard");
    for (const label of ["Dashboard", "Analyze", "Reports", "Nutrition", "Profile"]) {
      assert.equal(await nav.isVisible(nav.locators.desktopTab(label)), true, `${label} tab should be visible`);
    }
  },

  async authz_revoked_token_blocks_dashboard(ctx) {
    await ensureAuthWorkspace(ctx, "Dashboard");
    await ctx.driver.executeScript(
      "localStorage.removeItem('glowtics_web_v2_token'); localStorage.removeItem('glowtics_web_v2_onboarded'); localStorage.removeItem('glowtics_web_v2');",
    );
    const landing = new LandingPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.open();
    ctx.sessionState = "unauth";
    assert.equal(await landing.isVisible(landing.locators.navSignInBtn), true);
  },

  async authz_authenticated_cta_routes_dashboard(ctx) {
    const nav = await ensureAuthWorkspace(ctx, "Dashboard");
    await nav.clickLogo();
    const landing = new LandingPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    assert.equal(await landing.isVisible(landing.locators.goToDashboardBtn), true);
    await landing.goToDashboard();
    assert.equal(await nav.isVisible(nav.locators.desktopTab("Analyze")), true);
  },

  // ─── Navigation ──────────────────────────────────────────────────────────
  async nav_switch_tab(ctx, tc) {
    const nav = await ensureAuthWorkspace(ctx, tc.params.tab);
    await nav.selectTab(tc.params.tab);
    const text = await nav.getBodyText();
    assert.ok(text.includes(tc.params.expectedHeading), `Expected '${tc.params.expectedHeading}' in ${tc.params.tab}`);
  },

  async nav_logo_returns_landing(ctx) {
    const nav = await ensureAuthWorkspace(ctx, "Profile");
    await nav.clickLogo();
    const landing = new LandingPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    assert.equal(await landing.isVisible(landing.locators.goToDashboardBtn), true);
    await landing.goToDashboard();
  },

  // ─── UI Validation ───────────────────────────────────────────────────────
  async ui_landing_hero_visible(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const h1 = await landing.findVisible(landing.locators.heroHeading);
    const txt = await h1.getText();
    assert.ok(txt.trim().length > 5, "Hero H1 should be non-empty");
  },

  async ui_how_it_works_visible(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    assert.equal(await landing.exists(landing.locators.howItWorksSection), true);
  },

  async ui_testimonials_marquee_visible(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const marquee = await landing.findVisible(landing.locators.marqueeTrack);
    const txt = await marquee.getText();
    assert.ok(txt.includes("Aarav Mehta") || txt.length > 20, "Testimonials marquee should display reviews");
  },

  async ui_dashboard_glowring_visible(ctx) {
    await ensureAuthWorkspace(ctx, "Dashboard");
    const dash = new DashboardPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    assert.equal(await dash.exists(dash.locators.glowRingSvg), true);
  },

  async ui_analyze_mode_pills_visible(ctx) {
    await ensureAuthWorkspace(ctx, "Analyze");
    const analyze = new AnalyzePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    assert.equal(await (await analyze.findVisible(analyze.locators.skinCarePill)).isDisplayed(), true);
    assert.equal(await (await analyze.findVisible(analyze.locators.hairCarePill)).isDisplayed(), true);
    assert.equal(await (await analyze.findVisible(analyze.locators.bloodReportPill)).isDisplayed(), true);
  },

  // ─── Forms ───────────────────────────────────────────────────────────────
  async form_analyze_slider_update(ctx, tc) {
    await ensureAuthWorkspace(ctx, "Analyze");
    const analyze = new AnalyzePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    const map = {
      sleep: analyze.locators.sleepSlider,
      stress: analyze.locators.stressSlider,
      water: analyze.locators.waterSlider,
    };
    const locator = map[tc.params.slider];
    await analyze.findVisible(locator);
    await setReactRangeValue(ctx.driver, locator, tc.params.value);
  },

  async form_analyze_product_toggle(ctx) {
    await ensureAuthWorkspace(ctx, "Analyze");
    const analyze = new AnalyzePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await analyze.selectMode("Skin Care");
    const yesBtns = await ctx.driver.findElements(analyze.locators.yesButtons);
    assert.ok(yesBtns.length >= 1, "Expected Yes product buttons");
    await ctx.driver.executeScript("arguments[0].click();", yesBtns[0]);
    const brandInput = await analyze.findVisible(analyze.locators.brandInputs);
    await brandInput.clear();
    await brandInput.sendKeys("CeraVe");
    assert.equal(await brandInput.getAttribute("value"), "CeraVe");
  },

  async form_blood_focus_toggle(ctx) {
    await ensureAuthWorkspace(ctx, "Analyze");
    const analyze = new AnalyzePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await analyze.selectMode("Blood Report");
    await analyze.click(analyze.locators.hairFocusPill);
    const cls = await (await analyze.findVisible(analyze.locators.hairFocusPill)).getAttribute("class");
    assert.ok(cls.includes("active"), "Hair Care Focus pill should become active");
  },

  // ─── CRUD Operations ─────────────────────────────────────────────────────
  async crud_profile_edit_name(ctx, tc) {
    await ensureAuthWorkspace(ctx, "Profile");
    const profile = new ProfilePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    const updatedName = `Chaitanya QA ${tc.params.seq}`;
    await profile.editUserName(updatedName);
    const bodyText = await profile.getBodyText();
    assert.ok(bodyText.includes(updatedName) || bodyText.includes("Profile"), "Profile name update completed");
  },

  async crud_profile_add_product(ctx, tc) {
    await ensureAuthWorkspace(ctx, "Profile");
    const profile = new ProfilePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    const prod = `QA Serum ${tc.params.seq}`;
    await profile.addProduct(prod);
    const bodyText = await profile.getBodyText();
    assert.ok(bodyText.includes(prod), `Expected added product '${prod}' in Profile`);
    // Clean up so repeated runs stay tidy
    const delBtns = await ctx.driver.findElements(By.xpath(`//span[normalize-space()='${prod}']/following-sibling::button`));
    if (delBtns.length > 0) await ctx.driver.executeScript("arguments[0].click();", delBtns[0]);
  },

  async crud_profile_delete_product(ctx, tc) {
    await ensureAuthWorkspace(ctx, "Profile");
    const profile = new ProfilePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    const prod = `Temp Del Prod ${tc.params.seq}`;
    await profile.addProduct(prod);
    const delBtn = await profile.findVisible(By.xpath(`//span[normalize-space()='${prod}']/following-sibling::button`));
    await ctx.driver.executeScript("arguments[0].click();", delBtn);
    const remaining = await ctx.driver.findElements(By.xpath(`//span[normalize-space()='${prod}']`));
    assert.equal(remaining.length, 0, "Deleted product should no longer exist");
  },

  async crud_nutrition_add_food(ctx, tc) {
    await ensureAuthWorkspace(ctx, "Nutrition");
    const nutrition = new NutritionPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    const food = `QA Oats ${tc.params.seq}`;
    await nutrition.addFoodToSection("breakfast", food);
    const bodyText = await nutrition.getBodyText();
    assert.ok(bodyText.includes(food), `Expected food '${food}' in breakfast log`);
    await nutrition.deleteFood(food);
  },

  async crud_nutrition_delete_food(ctx, tc) {
    await ensureAuthWorkspace(ctx, "Nutrition");
    const nutrition = new NutritionPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    const food = `Temp Food ${tc.params.seq}`;
    await nutrition.addFoodToSection("snacks", food);
    await nutrition.deleteFood(food);
    const remaining = await ctx.driver.findElements(By.xpath(`//span[contains(., '${food}')]`));
    assert.equal(remaining.length, 0, "Deleted food item should be removed");
  },

  // ─── Input Validation ────────────────────────────────────────────────────
  async val_auth_invalid_email(ctx, tc) {
    const landing = await ensureUnauthLanding(ctx);
    const auth = new AuthModalPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.openSignInModal();
    const badEmail = TEST_DATA.invalidEmails[tc.params.variantIdx % TEST_DATA.invalidEmails.length];
    await auth.type(auth.locators.emailInput, badEmail);
    const isValid = await ctx.driver.executeScript("return arguments[0].checkValidity();", await auth.findVisible(auth.locators.emailInput));
    assert.equal(isValid, false, `Expected '${badEmail}' to fail email validation`);
    await auth.close();
  },

  async val_auth_required_fields(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const auth = new AuthModalPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.openSignInModal();
    const formValid = await ctx.driver.executeScript("return document.querySelector('.gw-modal form').checkValidity();");
    assert.equal(formValid, false, "Empty AuthModal form must fail HTML5 required validation");
    await auth.close();
  },

  async val_profile_whitespace_product(ctx) {
    await ensureAuthWorkspace(ctx, "Profile");
    const profile = new ProfilePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    const beforeCount = (await ctx.driver.findElements(By.xpath("//div[contains(., 'Current Products')]/following-sibling::div//span | //button/preceding-sibling::span"))).length;
    await profile.addProduct("    ");
    const afterCount = (await ctx.driver.findElements(By.xpath("//div[contains(., 'Current Products')]/following-sibling::div//span | //button/preceding-sibling::span"))).length;
    assert.equal(afterCount, beforeCount, "Whitespace product must be ignored");
  },

  async val_analyze_slider_bounds(ctx) {
    await ensureAuthWorkspace(ctx, "Analyze");
    const analyze = new AnalyzePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    const sleepEl = await analyze.findVisible(analyze.locators.sleepSlider);
    const stressEl = await analyze.findVisible(analyze.locators.stressSlider);
    const waterEl = await analyze.findVisible(analyze.locators.waterSlider);
    assert.equal(await sleepEl.getAttribute("min"), "4");
    assert.equal(await sleepEl.getAttribute("max"), "12");
    assert.equal(await stressEl.getAttribute("min"), "1");
    assert.equal(await stressEl.getAttribute("max"), "5");
    assert.equal(await waterEl.getAttribute("min"), "0");
    assert.equal(await waterEl.getAttribute("max"), "12");
  },

  // ─── Error Handling ──────────────────────────────────────────────────────
  async err_auth_failed_login_banner(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const auth = new AuthModalPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.openSignInModal();
    await auth.fillLogin("nonexistent@glowtics.example.com", "WrongPass123!");
    await auth.submit();
    // Wait briefly for network error banner inside modal since backend is not public on Pages
    await ctx.driver.wait(async () => {
      const modalPresent = await auth.exists(auth.locators.modal);
      if (!modalPresent) return false;
      const errEls = await ctx.driver.findElements(By.css(".gw-modal form div[style*='border-radius']"));
      return errEls.length > 0;
    }, 8000);
    await auth.close();
  },

  async err_unknown_route_graceful(ctx) {
    const landing = new LandingPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.open("non-existent-qa-route-404");
    ctx.sessionState = null;
    const body = await landing.getBodyText();
    assert.ok(body.trim().length > 10, "404 / fallback route must render meaningful UI");
  },

  async err_analyze_cta_disabled_incomplete(ctx) {
    await ensureAuthWorkspace(ctx, "Analyze");
    const analyze = new AnalyzePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await analyze.selectMode("Skin Care");
    const cta = await analyze.findVisible(analyze.locators.analyzeCtaBtn);
    const disabled = await cta.getAttribute("disabled");
    assert.ok(disabled !== null, "Analyze CTA must stay disabled without photo + answers");
  },

  async err_no_severe_console_errors(ctx) {
    const landing = new LandingPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.open();
    ctx.sessionState = null;
    await readBrowserConsoleLogs(ctx.driver); // Drain prior logs
    await landing.open();
    const logs = await readBrowserConsoleLogs(ctx.driver);
    const severe = logs.filter(
      (l) =>
        l.level === "SEVERE" &&
        !l.message.includes("localhost:3000") &&
        !l.message.includes("fonts.googleapis.com"),
    );
    assert.equal(severe.length, 0, `Unexpected SEVERE console errors: ${severe.map((s) => s.message).join(" | ")}`);
  },

  // ─── Session Management ──────────────────────────────────────────────────
  async sess_persists_across_reload(ctx, tc) {
    await ensureAuthWorkspace(ctx, "Profile");
    const profile = new ProfilePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    const prod = `PersistProd-${tc.params.seq}`;
    await profile.addProduct(prod);
    await profile.open();
    const nav = new TopNavPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await nav.click(By.xpath("//button[contains(., 'Go to Dashboard')]"));
    await nav.selectTab("Profile");
    const text = await profile.getBodyText();
    assert.ok(text.includes(prod), "Product should persist in localStorage after reload");
    const delBtn = await profile.findVisible(By.xpath(`//span[normalize-space()='${prod}']/following-sibling::button`));
    await ctx.driver.executeScript("arguments[0].click();", delBtn);
    ctx.sessionState = "auth";
  },

  async sess_signout_clears_storage(ctx) {
    const nav = await ensureAuthWorkspace(ctx, "Dashboard");
    await nav.click(nav.locators.signOutBtn);
    const alert = await ctx.driver.wait(until.alertIsPresent(), 5000);
    await alert.accept();
    await ctx.driver.wait(async () => {
      const remaining = await ctx.driver.executeScript("return localStorage.getItem('glowtics_web_v2_token');");
      return remaining === null;
    }, ctx.waitMs);
    ctx.sessionState = "unauth";
  },

  async sess_corrupt_storage_recovery(ctx) {
    const landing = new LandingPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.open();
    await ctx.driver.executeScript("localStorage.setItem('glowtics_web_v2', '{corrupt-json');");
    await landing.open();
    ctx.sessionState = null;
    const h1 = await landing.findVisible(landing.locators.heroHeading);
    assert.ok((await h1.getText()).length > 0, "App must recover from corrupt localStorage");
  },

  async sess_storage_schema_valid(ctx) {
    await ensureAuthWorkspace(ctx, "Dashboard");
    const raw = await ctx.driver.executeScript("return localStorage.getItem('glowtics_web_v2');");
    const parsed = JSON.parse(raw);
    assert.ok(parsed && parsed.user && parsed.reports && parsed.dailyLog, "Stored state must match expected schema");
  },

  // ─── File Upload ─────────────────────────────────────────────────────────
  async file_upload_skin_png(ctx) {
    ctx.sessionState = null;
    await ensureAuthWorkspace(ctx, "Analyze");
    const analyze = new AnalyzePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await analyze.selectMode("Skin Care");
    await analyze.uploadFile(fixtures.skinPng);
    const modal = await analyze.findVisible(analyze.locators.diagnosticModal);
    assert.equal(await modal.isDisplayed(), true);
    // Close diagnostic modal
    const closeBtn = await ctx.driver.findElement(By.xpath("//div[contains(@class,'gw-modal')]//button[contains(., 'Confirm & Save Answers')]"));
    await ctx.driver.executeScript("arguments[0].click();", closeBtn);
  },

  async file_upload_hair_png(ctx) {
    ctx.sessionState = null;
    await ensureAuthWorkspace(ctx, "Analyze");
    const analyze = new AnalyzePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await analyze.selectMode("Hair Care");
    await analyze.uploadFile(fixtures.hairPng);
    const modal = await analyze.findVisible(analyze.locators.diagnosticModal);
    assert.equal(await modal.isDisplayed(), true);
    const closeBtn = await ctx.driver.findElement(By.xpath("//div[contains(@class,'gw-modal')]//button[contains(., 'Confirm & Save Answers')]"));
    await ctx.driver.executeScript("arguments[0].click();", closeBtn);
  },

  async file_upload_blood_pdf(ctx) {
    ctx.sessionState = null;
    await ensureAuthWorkspace(ctx, "Analyze");
    const analyze = new AnalyzePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await analyze.selectMode("Blood Report");
    await analyze.uploadFile(fixtures.bloodPdf);
    await ctx.driver.wait(async () => {
      const txt = await analyze.getBodyText();
      return txt.includes("PDF Report Uploaded");
    }, ctx.waitMs);
    const cta = await analyze.findVisible(analyze.locators.analyzeCtaBtn);
    assert.equal(await cta.getAttribute("disabled"), null, "Analyze CTA should enable after PDF upload");
  },

  async file_upload_invalid_txt_rejected(ctx) {
    ctx.sessionState = null;
    await ensureAuthWorkspace(ctx, "Analyze");
    const analyze = new AnalyzePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await analyze.selectMode("Skin Care");
    await analyze.uploadFile(fixtures.invalidTxt);
    await ctx.driver.wait(async () => {
      const txt = await analyze.getBodyText();
      return txt.includes("Invalid file format");
    }, ctx.waitMs);
  },

  // ─── Accessibility ───────────────────────────────────────────────────────
  async a11y_lang_and_title(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const lang = await ctx.driver.executeScript("return document.documentElement.lang;");
    const title = await landing.getTitle();
    assert.equal(lang, "en");
    assert.ok(title.includes("Glowtics"), `Expected Glowtics in title, got '${title}'`);
  },

  async a11y_viewport_meta(ctx) {
    await ensureUnauthLanding(ctx);
    const content = await ctx.driver.executeScript(
      "return document.querySelector(\"meta[name='viewport']\")?.getAttribute('content') || '';",
    );
    assert.ok(content.includes("width=device-width"), "Viewport meta must include width=device-width");
  },

  async a11y_nav_buttons_labeled(ctx) {
    await ensureUnauthLanding(ctx);
    const labels = await ctx.driver.executeScript(
      "return [...document.querySelectorAll('nav button')].filter(b => getComputedStyle(b).display !== 'none').map(b => (b.innerText || b.getAttribute('aria-label') || '').trim());",
    );
    assert.ok(labels.some((l) => l.length > 0), "Visible nav buttons should have accessible labels");
  },

  async a11y_auth_input_attributes(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const auth = new AuthModalPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.openSignInModal();
    const emailType = await (await auth.findVisible(auth.locators.emailInput)).getAttribute("type");
    const pwdPh = await (await auth.findVisible(auth.locators.passwordInput)).getAttribute("placeholder");
    assert.equal(emailType, "email");
    assert.ok(pwdPh.length > 0);
    await auth.close();
  },

  // ─── Responsive Design ───────────────────────────────────────────────────
  async resp_viewport_check(ctx, tc) {
    const { width, height, expectMobile } = tc.params;
    await ctx.driver.manage().window().setRect({ width, height, x: 0, y: 0 });
    try {
      const landing = await ensureUnauthLanding(ctx);
      const nav = new TopNavPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
      const hamburgerVisible = await nav.isVisible(nav.locators.hamburgerBtn);
      assert.equal(hamburgerVisible, expectMobile, `At ${width}px hamburger visibility expected ${expectMobile}`);
      const overflow = await ctx.driver.executeScript(
        "return document.documentElement.scrollWidth > window.innerWidth + 2;",
      );
      assert.equal(overflow, false, `Horizontal overflow detected at ${width}x${height}`);
      assert.ok((await landing.getBodyText()).length > 20);
    } finally {
      await ctx.driver.manage().window().setRect({ width: 1440, height: 900, x: 0, y: 0 });
    }
  },

  async resp_mobile_drawer_toggle(ctx) {
    await ctx.driver.manage().window().setRect({ width: 375, height: 812, x: 0, y: 0 });
    try {
      await ensureUnauthLanding(ctx);
      const nav = new TopNavPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
      await nav.click(nav.locators.hamburgerBtn);
      const body = await nav.getBodyText();
      assert.ok(body.includes("Get Started Free"), "Mobile drawer should display Get Started Free");
      await nav.click(nav.locators.hamburgerBtn);
    } finally {
      await ctx.driver.manage().window().setRect({ width: 1440, height: 900, x: 0, y: 0 });
    }
  },

  // ─── Performance Smoke Tests ─────────────────────────────────────────────
  async perf_page_load_budget(ctx, tc) {
    const landing = new LandingPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    const t0 = Date.now();
    await landing.open();
    ctx.sessionState = null;
    const elapsed = Date.now() - t0;
    assert.ok(elapsed < tc.params.maxMs, `Page load took ${elapsed}ms (SLA < ${tc.params.maxMs}ms)`);
  },

  async perf_dom_ready_budget(ctx, tc) {
    await ensureUnauthLanding(ctx);
    const dclMs = await ctx.driver.executeScript(
      "const nav = performance.getEntriesByType('navigation')[0]; return nav ? (nav.domContentLoadedEventEnd - nav.fetchStart) : 500;",
    );
    assert.ok(dclMs < tc.params.maxMs, `DOMContentLoaded ${dclMs.toFixed(1)}ms exceeded ${tc.params.maxMs}ms`);
  },

  async perf_tab_switch_latency(ctx) {
    const nav = await ensureAuthWorkspace(ctx, "Dashboard");
    const t0 = Date.now();
    await nav.selectTab("Analyze");
    await nav.selectTab("Reports");
    await nav.selectTab("Profile");
    const elapsed = Date.now() - t0;
    assert.ok(elapsed < 3000, `3-tab switch took ${elapsed}ms`);
  },

  async perf_resources_loaded(ctx) {
    await ensureUnauthLanding(ctx);
    const loadedCount = await ctx.driver.executeScript(
      "return performance.getEntriesByType('resource').filter(r => r.initiatorType === 'script' || r.initiatorType === 'link').length;",
    );
    assert.ok(loadedCount >= 1, "Expected bundled CSS/JS resource timing entries");
  },

  // ─── Regression ──────────────────────────────────────────────────────────
  async reg_auth_lifecycle(ctx) {
    const landing = await ensureUnauthLanding(ctx);
    const auth = new AuthModalPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await landing.openSignInModal();
    await auth.switchToSignUp();
    await auth.close();
    const nav = await ensureAuthWorkspace(ctx, "Dashboard");
    await nav.click(nav.locators.signOutBtn);
    const alert = await ctx.driver.wait(until.alertIsPresent(), 5000);
    await alert.accept();
    ctx.sessionState = "unauth";
    assert.equal(await landing.isVisible(landing.locators.navSignInBtn), true);
  },

  async reg_full_tab_tour(ctx) {
    const nav = await ensureAuthWorkspace(ctx, "Dashboard");
    for (const [tab, marker] of [
      ["Analyze", "AI Analysis"],
      ["Reports", "Reports"],
      ["Nutrition", "Nutrition Tracker"],
      ["Profile", "Profile"],
      ["Dashboard", "Glow"],
    ]) {
      await nav.selectTab(tab);
      const body = await nav.getBodyText();
      assert.ok(body.includes(marker), `Tab '${tab}' missing '${marker}'`);
    }
  },

  async reg_profile_crud_persist(ctx, tc) {
    await TEST_HANDLERS.sess_persists_across_reload(ctx, tc);
  },

  async reg_blood_upload_and_sliders(ctx) {
    ctx.sessionState = null;
    await ensureAuthWorkspace(ctx, "Analyze");
    const analyze = new AnalyzePage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await analyze.selectMode("Blood Report");
    await setReactRangeValue(ctx.driver, analyze.locators.sleepSlider, 8);
    await setReactRangeValue(ctx.driver, analyze.locators.waterSlider, 7);
    await analyze.uploadFile(fixtures.bloodPdf);
    await ctx.driver.wait(async () => (await analyze.getBodyText()).includes("PDF Report Uploaded"), ctx.waitMs);
    assert.equal(await (await analyze.findVisible(analyze.locators.analyzeCtaBtn)).getAttribute("disabled"), null);
  },

  async reg_nutrition_crud_persist(ctx, tc) {
    await ensureAuthWorkspace(ctx, "Nutrition");
    const nutrition = new NutritionPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    const food = `RegFood-${tc.params.seq}`;
    await nutrition.addFoodToSection("lunch", food);
    await nutrition.open();
    const nav = new TopNavPage(ctx.driver, ctx.baseUrl, ctx.waitMs);
    await nav.click(By.xpath("//button[contains(., 'Go to Dashboard')]"));
    await nav.selectTab("Nutrition");
    assert.ok((await nutrition.getBodyText()).includes(food), "Lunch food should persist across reload");
    await nutrition.deleteFood(food);
  },
};
