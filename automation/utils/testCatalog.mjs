import { TEST_DATA } from "../data/testData.mjs";

/**
 * Build deterministic parameterized test cases for a module up to the requested count.
 */
function buildCategoryCases(prefix, moduleName, count, templates) {
  const cases = [];
  for (let i = 0; i < count; i += 1) {
    const tpl = templates[i % templates.length];
    const variantIdx = Math.floor(i / templates.length);
    const num = String(i + 1).padStart(3, "0");
    cases.push({
      testId: `${prefix}-${num}`,
      module: moduleName,
      name: variantIdx === 0 ? tpl.name : `${tpl.name} [Variant ${variantIdx + 1}]`,
      priority: tpl.priority,
      preconditions: tpl.preconditions,
      steps: tpl.steps,
      expectedResult: tpl.expectedResult,
      handler: tpl.handler,
      params: { ...(tpl.params || {}), variantIdx, seq: i + 1 },
    });
  }
  return cases;
}

export function generateTestCatalog() {
  const catalog = [];

  // 1. Authentication (45)
  catalog.push(...buildCategoryCases("TC-AUTH", "Authentication", 45, [
    {
      name: "Verify Sign In button opens Auth modal from Landing Nav",
      priority: "Critical",
      preconditions: "User is unauthenticated on live landing page",
      steps: "1. Open BASE_URL\n2. Click Sign In in TopNav\n3. Verify modal heading 'Welcome back'",
      expectedResult: "AuthModal renders with Sign In mode active",
      handler: "auth_open_signin_modal",
    },
    {
      name: "Verify Get Started opens Auth modal when unauthenticated",
      priority: "Critical",
      preconditions: "User is unauthenticated on live landing page",
      steps: "1. Open BASE_URL\n2. Click Get Started button\n3. Verify AuthModal appears",
      expectedResult: "AuthModal opens prompting login or sign up",
      handler: "auth_open_get_started_modal",
    },
    {
      name: "Verify switching from Sign In to Sign Up reveals Full name field",
      priority: "Critical",
      preconditions: "AuthModal is open in Sign In mode",
      steps: "1. Open AuthModal\n2. Click Sign Up pill\n3. Check Full name field visibility and heading 'Join Glowtics'",
      expectedResult: "Full name input and Create Account button become visible",
      handler: "auth_switch_signup_mode",
    },
    {
      name: "Verify switching back from Sign Up to Sign In hides Full name field",
      priority: "High",
      preconditions: "AuthModal is open in Sign Up mode",
      steps: "1. Switch to Sign Up\n2. Switch back to Sign In\n3. Verify Full name input is removed",
      expectedResult: "Modal returns to Welcome back with email and password only",
      handler: "auth_switch_back_signin",
    },
    {
      name: "Verify password visibility toggle switches input type between password and text",
      priority: "High",
      preconditions: "AuthModal is open",
      steps: "1. Enter sample password\n2. Click eye toggle button\n3. Verify input type becomes text, then password again",
      expectedResult: "Password field toggles masking correctly",
      handler: "auth_toggle_password_visibility",
    },
    {
      name: "Verify Auth modal closes when close button is clicked",
      priority: "High",
      preconditions: "AuthModal is open",
      steps: "1. Open AuthModal\n2. Click close (X) button\n3. Verify modal overlay disappears",
      expectedResult: "AuthModal closes cleanly",
      handler: "auth_close_modal",
    },
    {
      name: "Verify authenticated session unlocks Dashboard and Sign Out button",
      priority: "Critical",
      preconditions: "Valid session credentials stored in browser storage",
      steps: "1. Establish authenticated session\n2. Navigate to Dashboard\n3. Verify Sign Out button is visible",
      expectedResult: "Authenticated UI state is active",
      handler: "auth_authenticated_unlocks_dashboard",
    },
    {
      name: "Verify Sign Out clears auth session and returns user to Landing view",
      priority: "Critical",
      preconditions: "User is authenticated on Dashboard",
      steps: "1. Accept confirm dialog on Sign Out\n2. Verify Sign In button reappears in TopNav",
      expectedResult: "User is signed out and session tokens are cleared",
      handler: "auth_sign_out_clears_session",
    },
  ]));

  // 2. Authorization (45)
  catalog.push(...buildCategoryCases("TC-AUTHZ", "Authorization", 45, [
    {
      name: "Verify unauthenticated user cannot see protected navigation tabs",
      priority: "Critical",
      preconditions: "Browser localStorage is empty",
      steps: "1. Open BASE_URL without session\n2. Inspect TopNav desktop tabs",
      expectedResult: "Dashboard, Analyze, Reports, Nutrition, Profile links are hidden",
      handler: "authz_unauth_hides_protected_tabs",
    },
    {
      name: "Verify authenticated user has access to all 5 protected workspace tabs",
      priority: "Critical",
      preconditions: "Authenticated user session is active",
      steps: "1. Open authenticated session\n2. Verify Dashboard, Analyze, Reports, Nutrition, Profile buttons exist",
      expectedResult: "All 5 protected navigation tabs are accessible",
      handler: "authz_auth_shows_all_tabs",
    },
    {
      name: "Verify removing auth token revokes protected workspace on reload",
      priority: "Critical",
      preconditions: "User is authenticated",
      steps: "1. Remove glowtics_web_v2_token and onboarded flags\n2. Reload page\n3. Verify landing/unauth view",
      expectedResult: "Protected tabs are no longer accessible",
      handler: "authz_revoked_token_blocks_dashboard",
    },
    {
      name: "Verify authenticated landing CTA routes to Dashboard instead of AuthModal",
      priority: "High",
      preconditions: "Authenticated user on Landing view",
      steps: "1. Click Glowtics logo to return to landing\n2. Click Go to Dashboard\n3. Verify Dashboard renders",
      expectedResult: "User enters Dashboard without re-authenticating",
      handler: "authz_authenticated_cta_routes_dashboard",
    },
  ]));

  // 3. Navigation (40)
  catalog.push(...buildCategoryCases("TC-NAV", "Navigation", 40, [
    {
      name: "Verify TopNav switches to Analyze tab",
      priority: "High",
      preconditions: "Authenticated user in workspace",
      steps: "1. Click Analyze tab\n2. Verify AI Analysis heading renders",
      expectedResult: "Analyze view is displayed",
      handler: "nav_switch_tab",
      params: { tab: "Analyze", expectedHeading: "AI Analysis" },
    },
    {
      name: "Verify TopNav switches to Reports tab",
      priority: "High",
      preconditions: "Authenticated user in workspace",
      steps: "1. Click Reports tab\n2. Verify Reports view renders",
      expectedResult: "Reports view is displayed",
      handler: "nav_switch_tab",
      params: { tab: "Reports", expectedHeading: "Reports" },
    },
    {
      name: "Verify TopNav switches to Nutrition tab",
      priority: "High",
      preconditions: "Authenticated user in workspace",
      steps: "1. Click Nutrition tab\n2. Verify Nutrition view renders",
      expectedResult: "Nutrition view is displayed",
      handler: "nav_switch_tab",
      params: { tab: "Nutrition", expectedHeading: "Nutrition" },
    },
    {
      name: "Verify TopNav switches to Profile tab",
      priority: "High",
      preconditions: "Authenticated user in workspace",
      steps: "1. Click Profile tab\n2. Verify Profile heading renders",
      expectedResult: "Profile view is displayed",
      handler: "nav_switch_tab",
      params: { tab: "Profile", expectedHeading: "Profile" },
    },
    {
      name: "Verify TopNav returns to Dashboard tab",
      priority: "High",
      preconditions: "Authenticated user on Profile tab",
      steps: "1. Click Profile then Dashboard\n2. Verify Dashboard renders",
      expectedResult: "Dashboard view is displayed",
      handler: "nav_switch_tab",
      params: { tab: "Dashboard", expectedHeading: "Glow" },
    },
    {
      name: "Verify clicking Glowtics brand logo navigates back to Landing page",
      priority: "Medium",
      preconditions: "Authenticated user on Dashboard",
      steps: "1. Click Glowtics logo in TopNav\n2. Verify Go to Dashboard CTA appears on Landing",
      expectedResult: "Landing page renders cleanly",
      handler: "nav_logo_returns_landing",
    },
  ]));

  // 4. UI Validation (50)
  catalog.push(...buildCategoryCases("TC-UI", "UI Validation", 50, [
    {
      name: "Verify Landing Hero heading and primary styling render cleanly",
      priority: "High",
      preconditions: "User opens BASE_URL",
      steps: "1. Locate h1 heading\n2. Verify non-empty text and visibility",
      expectedResult: "Hero heading is visible with computed font styling",
      handler: "ui_landing_hero_visible",
    },
    {
      name: "Verify How It Works section exists on Landing page",
      priority: "Medium",
      preconditions: "User opens BASE_URL",
      steps: "1. Locate #how-it-works section\n2. Verify section is displayed",
      expectedResult: "How It Works section renders on landing page",
      handler: "ui_how_it_works_visible",
    },
    {
      name: "Verify Testimonials marquee track renders social proof cards",
      priority: "Medium",
      preconditions: "User opens BASE_URL",
      steps: "1. Locate .gw-marquee-track\n2. Verify testimonial text content exists",
      expectedResult: "Testimonials marquee renders non-empty user stories",
      handler: "ui_testimonials_marquee_visible",
    },
    {
      name: "Verify Dashboard GlowRing SVG renders score visualization",
      priority: "High",
      preconditions: "Authenticated user with seeded score data",
      steps: "1. Open Dashboard\n2. Verify SVG circles render with numeric Glow Score",
      expectedResult: "GlowRing SVG displays seeded Glow Score",
      handler: "ui_dashboard_glowring_visible",
    },
    {
      name: "Verify Analyze tab renders all 3 mode pills (Skin Care, Hair Care, Blood Report)",
      priority: "High",
      preconditions: "Authenticated user on Analyze tab",
      steps: "1. Open Analyze tab\n2. Verify Skin Care, Hair Care, Blood Report buttons are visible",
      expectedResult: "All three analysis mode selectors are displayed",
      handler: "ui_analyze_mode_pills_visible",
    },
  ]));

  // 5. Forms (50)
  catalog.push(...buildCategoryCases("TC-FORM", "Forms", 50, [
    {
      name: "Verify Analyze Sleep slider updates displayed sleep hours value",
      priority: "High",
      preconditions: "Authenticated user on Analyze tab",
      steps: "1. Open Analyze tab\n2. Set Sleep range input value\n3. Verify updated value reflects in DOM",
      expectedResult: "Sleep slider reflects new value",
      handler: "form_analyze_slider_update",
      params: { slider: "sleep", value: 9 },
    },
    {
      name: "Verify Analyze Stress slider updates stress level value",
      priority: "High",
      preconditions: "Authenticated user on Analyze tab",
      steps: "1. Open Analyze tab\n2. Set Stress range input value\n3. Verify updated value reflects in DOM",
      expectedResult: "Stress slider reflects new value",
      handler: "form_analyze_slider_update",
      params: { slider: "stress", value: 4 },
    },
    {
      name: "Verify Analyze Water slider updates hydration glasses value",
      priority: "High",
      preconditions: "Authenticated user on Analyze tab",
      steps: "1. Open Analyze tab\n2. Set Water range input value\n3. Verify updated value reflects in DOM",
      expectedResult: "Water slider reflects new value",
      handler: "form_analyze_slider_update",
      params: { slider: "water", value: 8 },
    },
    {
      name: "Verify Skincare product Yes toggle reveals brand input field",
      priority: "Medium",
      preconditions: "Authenticated user on Analyze tab (Skin Care)",
      steps: "1. Click Yes for Face Wash\n2. Type brand name\n3. Verify brand input holds entered value",
      expectedResult: "Brand input appears and accepts text",
      handler: "form_analyze_product_toggle",
    },
    {
      name: "Verify Blood Report focus pills toggle between Skin Care Focus and Hair Care Focus",
      priority: "Medium",
      preconditions: "Authenticated user on Analyze tab",
      steps: "1. Select Blood Report pill\n2. Click Hair Care Focus pill\n3. Verify active class shifts",
      expectedResult: "Active pill class updates to Hair Care Focus",
      handler: "form_blood_focus_toggle",
    },
  ]));

  // 6. CRUD Operations (50)
  catalog.push(...buildCategoryCases("TC-CRUD", "CRUD Operations", 50, [
    {
      name: "Verify Profile Edit Name updates and saves user display name",
      priority: "Critical",
      preconditions: "Authenticated user on Profile tab",
      steps: "1. Click Edit Name\n2. Enter updated name\n3. Click Save\n4. Verify updated name displays",
      expectedResult: "User name updates in Profile and localStorage",
      handler: "crud_profile_edit_name",
    },
    {
      name: "Verify Profile Current Products Create and Read",
      priority: "Critical",
      preconditions: "Authenticated user on Profile tab",
      steps: "1. Enter product name\n2. Click Add\n3. Verify product appears in list",
      expectedResult: "New product item is created and rendered",
      handler: "crud_profile_add_product",
    },
    {
      name: "Verify Profile Current Products Delete removes item",
      priority: "High",
      preconditions: "Product exists in Profile Current Products list",
      steps: "1. Add temporary product\n2. Click remove (X) button\n3. Verify product is removed",
      expectedResult: "Deleted product is removed from DOM and state",
      handler: "crud_profile_delete_product",
    },
    {
      name: "Verify Nutrition meal item Create via Enter key",
      priority: "Critical",
      preconditions: "Authenticated user on Nutrition tab",
      steps: "1. Click add button on meal section\n2. Type food item and press Enter\n3. Verify food chip renders",
      expectedResult: "Food item is added to meal log",
      handler: "crud_nutrition_add_food",
    },
    {
      name: "Verify Nutrition meal item Delete removes food tag",
      priority: "High",
      preconditions: "Food item exists in Nutrition log",
      steps: "1. Add temporary food item\n2. Click delete (X) button on chip\n3. Verify chip is removed",
      expectedResult: "Food item is deleted from meal log",
      handler: "crud_nutrition_delete_food",
    },
  ]));

  // 7. Input Validation (45)
  catalog.push(...buildCategoryCases("TC-VAL", "Input Validation", 45, [
    {
      name: "Verify Auth Sign In email field enforces HTML5 email format validation",
      priority: "Critical",
      preconditions: "AuthModal open in Sign In mode",
      steps: "1. Enter malformed email\n2. Check input.checkValidity()\n3. Verify invalid state",
      expectedResult: "Browser rejects malformed email format",
      handler: "val_auth_invalid_email",
    },
    {
      name: "Verify Auth Sign In empty required fields fail HTML5 form validation",
      priority: "Critical",
      preconditions: "AuthModal open in Sign In mode",
      steps: "1. Leave email/password empty\n2. Check form.checkValidity()\n3. Verify false",
      expectedResult: "Required fields prevent empty submission",
      handler: "val_auth_required_fields",
    },
    {
      name: "Verify Profile Add Product ignores whitespace-only input",
      priority: "High",
      preconditions: "Authenticated user on Profile tab",
      steps: "1. Enter spaces only in Add product name\n2. Click Add\n3. Verify item count unchanged",
      expectedResult: "Whitespace-only product is not added",
      handler: "val_profile_whitespace_product",
    },
    {
      name: "Verify Analyze sliders enforce configured min and max bounds",
      priority: "Medium",
      preconditions: "Authenticated user on Analyze tab",
      steps: "1. Inspect min/max attributes on Sleep, Stress, Water sliders",
      expectedResult: "Sliders enforce Sleep 4-12, Stress 1-5, Water 0-12",
      handler: "val_analyze_slider_bounds",
    },
  ]));

  // 8. Error Handling (20)
  catalog.push(...buildCategoryCases("TC-ERR", "Error Handling", 20, [
    {
      name: "Verify Auth login displays inline error banner when backend request fails",
      priority: "High",
      preconditions: "AuthModal open with unreachable/erroring backend",
      steps: "1. Submit Sign In form\n2. Wait for error banner or graceful handling\n3. Verify page does not crash",
      expectedResult: "Error message is shown gracefully inside AuthModal",
      handler: "err_auth_failed_login_banner",
    },
    {
      name: "Verify invalid subpath renders 404 or fallback without blank white screen",
      priority: "High",
      preconditions: "Live app deployed on GitHub Pages",
      steps: "1. Navigate to invalid subpath\n2. Verify non-empty rendered body",
      expectedResult: "App handles unknown routes gracefully",
      handler: "err_unknown_route_graceful",
    },
    {
      name: "Verify Analyze CTA remains disabled when required inputs are incomplete",
      priority: "High",
      preconditions: "Authenticated user on Analyze tab with no image",
      steps: "1. Inspect Analyze with AI button disabled attribute\n2. Verify helper prompt visible",
      expectedResult: "Button is disabled until required photo/answers are provided",
      handler: "err_analyze_cta_disabled_incomplete",
    },
    {
      name: "Verify live application loads without uncaught SEVERE browser console errors",
      priority: "Critical",
      preconditions: "Open BASE_URL cleanly",
      steps: "1. Load BASE_URL\n2. Inspect browser console SEVERE logs",
      expectedResult: "Zero uncaught JS runtime errors on initial render",
      handler: "err_no_severe_console_errors",
    },
  ]));

  // 9. Session Management (20)
  catalog.push(...buildCategoryCases("TC-SESS", "Session Management", 20, [
    {
      name: "Verify session data persists across browser page refresh",
      priority: "Critical",
      preconditions: "Authenticated user updates Profile product",
      steps: "1. Add product in Profile\n2. Reload page\n3. Open Profile and verify product persisted",
      expectedResult: "localStorage persists user state across reload",
      handler: "sess_persists_across_reload",
    },
    {
      name: "Verify Sign Out removes all 4 Glowtics localStorage keys",
      priority: "Critical",
      preconditions: "Authenticated user session",
      steps: "1. Click Sign Out and confirm\n2. Inspect localStorage keys",
      expectedResult: "glowtics_web_v2 keys are removed",
      handler: "sess_signout_clears_storage",
    },
    {
      name: "Verify corrupted localStorage payload recovers without crashing app",
      priority: "High",
      preconditions: "Corrupted JSON written to glowtics_web_v2",
      steps: "1. Write invalid JSON to localStorage\n2. Reload BASE_URL\n3. Verify app mounts cleanly",
      expectedResult: "App catches parse error and renders LandingPage",
      handler: "sess_corrupt_storage_recovery",
    },
    {
      name: "Verify token and profile localStorage keys match expected schema",
      priority: "Medium",
      preconditions: "Authenticated session seeded",
      steps: "1. Inspect stored JSON in localStorage\n2. Verify user and reports keys exist",
      expectedResult: "Session storage schema is valid",
      handler: "sess_storage_schema_valid",
    },
  ]));

  // 10. File Upload (20)
  catalog.push(...buildCategoryCases("TC-FILE", "File Upload", 20, [
    {
      name: "Verify Skin Photo UploadZone accepts valid PNG image and opens diagnostic modal",
      priority: "Critical",
      preconditions: "Authenticated user on Analyze -> Skin Care",
      steps: "1. Upload skin-sample.png via input[type=file]\n2. Verify Diagnostic Questions modal opens",
      expectedResult: "Image is accepted and diagnostic modal renders",
      handler: "file_upload_skin_png",
    },
    {
      name: "Verify Hair Photo UploadZone accepts valid PNG image and shows Diagnostic Progress",
      priority: "High",
      preconditions: "Authenticated user on Analyze -> Hair Care",
      steps: "1. Switch to Hair Care\n2. Upload hair-sample.png\n3. Verify photo upload success state",
      expectedResult: "Hair photo upload succeeds",
      handler: "file_upload_hair_png",
    },
    {
      name: "Verify Blood Report UploadZone accepts valid PDF document",
      priority: "Critical",
      preconditions: "Authenticated user on Analyze -> Blood Report",
      steps: "1. Switch to Blood Report\n2. Upload blood-report.pdf\n3. Verify 'PDF Report Uploaded' indicator",
      expectedResult: "PDF report is uploaded and Analyze button enables",
      handler: "file_upload_blood_pdf",
    },
    {
      name: "Verify UploadZone rejects invalid .txt file format with error message",
      priority: "High",
      preconditions: "Authenticated user on Analyze -> Skin Care",
      steps: "1. Upload invalid-file.txt\n2. Verify 'Invalid file format' error appears",
      expectedResult: "Non-image file is rejected with clear validation message",
      handler: "file_upload_invalid_txt_rejected",
    },
  ]));

  // 11. Accessibility (25)
  catalog.push(...buildCategoryCases("TC-A11Y", "Accessibility", 25, [
    {
      name: "Verify document root has lang='en' attribute and non-empty title",
      priority: "High",
      preconditions: "User opens BASE_URL",
      steps: "1. Check document.documentElement.lang\n2. Check document.title",
      expectedResult: "lang='en' and descriptive title are present",
      handler: "a11y_lang_and_title",
    },
    {
      name: "Verify viewport meta tag is configured for responsive scaling",
      priority: "High",
      preconditions: "User opens BASE_URL",
      steps: "1. Query meta[name='viewport']\n2. Check content includes width=device-width",
      expectedResult: "Viewport meta tag supports mobile scaling",
      handler: "a11y_viewport_meta",
    },
    {
      name: "Verify interactive buttons expose accessible text or aria content",
      priority: "Medium",
      preconditions: "Landing page loaded",
      steps: "1. Inspect visible buttons in nav\n2. Verify accessible names exist",
      expectedResult: "Navigation buttons have readable text labels",
      handler: "a11y_nav_buttons_labeled",
    },
    {
      name: "Verify inputs declare semantic type and placeholder attributes",
      priority: "Medium",
      preconditions: "AuthModal open",
      steps: "1. Inspect email and password inputs\n2. Verify type and placeholder attributes",
      expectedResult: "Form inputs include proper type and placeholder hints",
      handler: "a11y_auth_input_attributes",
    },
  ]));

  // 12. Responsive Design (20)
  catalog.push(...buildCategoryCases("TC-RESP", "Responsive Design", 20, [
    {
      name: "Verify Mobile S (375x812) shows hamburger menu and avoids horizontal overflow",
      priority: "High",
      preconditions: "Browser resized to 375x812",
      steps: "1. Resize window to 375x812\n2. Verify .gw-mobile-hamburger is visible\n3. Check scrollWidth <= innerWidth",
      expectedResult: "Mobile navigation activates with zero horizontal overflow",
      handler: "resp_viewport_check",
      params: { width: 375, height: 812, expectMobile: true },
    },
    {
      name: "Verify Tablet (768x1024) adapts layout cleanly without overflow",
      priority: "High",
      preconditions: "Browser resized to 768x1024",
      steps: "1. Resize window to 768x1024\n2. Verify hamburger visibility and no overflow",
      expectedResult: "Tablet layout renders without horizontal scroll",
      handler: "resp_viewport_check",
      params: { width: 768, height: 1024, expectMobile: true },
    },
    {
      name: "Verify Desktop (1280x800) shows desktop controls and hides hamburger",
      priority: "High",
      preconditions: "Browser resized to 1280x800",
      steps: "1. Resize window to 1280x800\n2. Verify hamburger is hidden\n3. Check scrollWidth <= innerWidth",
      expectedResult: "Desktop layout renders full nav without overflow",
      handler: "resp_viewport_check",
      params: { width: 1280, height: 800, expectMobile: false },
    },
    {
      name: "Verify Mobile hamburger menu expands and collapses navigation drawer",
      priority: "Medium",
      preconditions: "Browser at 375x812",
      steps: "1. Resize to 375x812\n2. Click hamburger icon\n3. Verify Get Started Free button appears",
      expectedResult: "Mobile menu drawer opens cleanly",
      handler: "resp_mobile_drawer_toggle",
    },
  ]));

  // 13. Performance Smoke Tests (20)
  catalog.push(...buildCategoryCases("TC-PERF", "Performance Smoke Tests", 20, [
    {
      name: "Verify initial page load completes within 8000ms SLA",
      priority: "Critical",
      preconditions: "Cold or live page navigation",
      steps: "1. Navigate to BASE_URL\n2. Read performance.timing / navigation entries\n3. Assert load duration < 8000ms",
      expectedResult: "Live GitHub Pages load finishes within 8s SLA",
      handler: "perf_page_load_budget",
      params: { maxMs: 8000 },
    },
    {
      name: "Verify DOMContentLoaded fires within 5000ms SLA",
      priority: "High",
      preconditions: "Live page loaded",
      steps: "1. Read domContentLoadedEventEnd - fetchStart\n2. Assert < 5000ms",
      expectedResult: "DOM ready latency stays under 5s",
      handler: "perf_dom_ready_budget",
      params: { maxMs: 5000 },
    },
    {
      name: "Verify tab switching in workspace completes under 1000ms",
      priority: "Medium",
      preconditions: "Authenticated workspace open",
      steps: "1. Measure time to switch Analyze -> Reports -> Profile\n2. Assert < 1000ms",
      expectedResult: "Client-side tab transitions are instantaneous",
      handler: "perf_tab_switch_latency",
    },
    {
      name: "Verify bundled CSS and JS resources return zero failed network entries",
      priority: "High",
      preconditions: "Page loaded",
      steps: "1. Inspect performance.getEntriesByType('resource')\n2. Verify app JS/CSS assets loaded",
      expectedResult: "Bundled static assets load cleanly",
      handler: "perf_resources_loaded",
    },
  ]));

  // 14. Regression (50)
  catalog.push(...buildCategoryCases("TC-REG", "Regression", 50, [
    {
      name: "E2E Regression: Landing -> Auth Modal -> Authenticated Dashboard -> Sign Out",
      priority: "Critical",
      preconditions: "Clean browser session",
      steps: "1. Open Landing\n2. Open/close AuthModal\n3. Establish session & view Dashboard\n4. Sign Out cleanly",
      expectedResult: "Full auth lifecycle executes end-to-end",
      handler: "reg_auth_lifecycle",
    },
    {
      name: "E2E Regression: Full 5-tab Workspace Tour (Dashboard, Analyze, Reports, Nutrition, Profile)",
      priority: "Critical",
      preconditions: "Authenticated session active",
      steps: "1. Visit all 5 tabs sequentially\n2. Verify each view heading and content",
      expectedResult: "All primary user tabs render cleanly without errors",
      handler: "reg_full_tab_tour",
    },
    {
      name: "E2E Regression: Profile Product CRUD + Reload Persistence",
      priority: "High",
      preconditions: "Authenticated session active",
      steps: "1. Open Profile\n2. Add product\n3. Reload page\n4. Verify persisted, then delete",
      expectedResult: "Product CRUD persists across reloads",
      handler: "reg_profile_crud_persist",
    },
    {
      name: "E2E Regression: Analyze Blood Report PDF Upload + Lifestyle Sliders",
      priority: "High",
      preconditions: "Authenticated session active",
      steps: "1. Open Analyze -> Blood Report\n2. Adjust Sleep/Water\n3. Upload blood-report.pdf\n4. Verify Analyze CTA enabled",
      expectedResult: "Blood report upload and lifestyle controls integrate smoothly",
      handler: "reg_blood_upload_and_sliders",
    },
    {
      name: "E2E Regression: Nutrition Meal Log Add & Remove + Reload Persistence",
      priority: "High",
      preconditions: "Authenticated session active",
      steps: "1. Open Nutrition\n2. Add food item\n3. Reload & verify\n4. Remove food item",
      expectedResult: "Nutrition CRUD persists and cleans up properly",
      handler: "reg_nutrition_crud_persist",
    },
  ]));

  return catalog;
}

export const MODULE_ORDER = [
  "Authentication",
  "Authorization",
  "Navigation",
  "UI Validation",
  "Forms",
  "CRUD Operations",
  "Input Validation",
  "Error Handling",
  "Session Management",
  "File Upload",
  "Accessibility",
  "Responsive Design",
  "Performance Smoke Tests",
  "Regression",
];
