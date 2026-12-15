# Glowtics Phase 7 — Complete CI/CD Deployment & Live Selenium E2E Framework

## Folder Structure

```text
Glowtics-AI/
├── .github/workflows/
│   └── deploy-and-test.yml           # 13-stage Build -> GitHub Pages Deploy -> Live Selenium E2E -> Reporting
├── frontend/                         # Web application (Vite + TanStack Start static GitHub Pages export)
├── backend/                          # Express + MongoDB backend API server
├── mobile-app/                       # Expo / React Native mobile application
├── automation/
│   ├── config/env.mjs                # BASE_URL validation (strictly forbids localhost / dev servers)
│   ├── drivers/chromeDriverFactory.mjs # Headless Chrome WebDriver & console log collector
│   ├── data/testData.mjs             # Parameterized test data & upload fixtures
│   ├── pages/                        # Page Object Model (BasePage, LandingPage, AuthModalPage, TopNavPage, DashboardPage, AnalyzePage, ReportsPage, NutritionPage, ProfilePage)
│   ├── tests/
│   │   ├── suites.mjs                # Executable Selenium handlers across all 14 categories
│   │   └── runAll.mjs                # Parallel worker-pool runner, retries & quality gate (>=95% pass)
│   ├── utils/
│   │   ├── deployVerify.mjs          # Live HTTP 200, CSS, JS, and HTML verification
│   │   ├── testCatalog.mjs           # 500 structured test cases across 14 categories
│   │   ├── excelGenerator.mjs        # 4 Excel workbooks (6 sheets in Automation_Test_Report.xlsx)
│   │   ├── reportGenerator.mjs       # HTML reports, JSON results, summary.md & GitHub Summary
│   │   ├── screenshot.mjs            # Failure screenshot capture
│   │   ├── logger.mjs                # Execution logger
│   │   ├── waits.mjs                 # Explicit wait utilities
│   │   └── retry.mjs                 # Retry helper
│   ├── reports/
│   ├── screenshots/
│   └── logs/
└── Test Results/                     # Generated CI/CD & live run evidence
    ├── Excel/
    ├── HTML/
    ├── Screenshots/
    ├── Logs/
    ├── JSON/
    ├── Summary/
    └── History/
```

---

## Repository Configuration (GitHub Pages)

1. **Settings → Pages:**
   - **Source:** `GitHub Actions`
   - *(The workflow also calls `actions/configure-pages@v5` with `enablement: true`.)*
2. **Required Workflow Permissions** (configured in `.github/workflows/deploy-and-test.yml`):
   - `contents: read`
   - `pages: write`
   - `id-token: write`
3. **Branch Configuration:**
   - Default branches: `main`, `master`
4. **Environment Configuration:**
   - Environment name: `github-pages` (created automatically by GitHub Actions on first deployment).
5. **Optional Repository Variable:**
   - `BASE_URL` (Repository **Settings → Secrets and variables → Actions → Variables**): override if using a custom domain; otherwise automatically resolved to `https://<github-username>.github.io/<repository-name>/`.
6. **Required Secrets:**
   - None required (`GITHUB_TOKEN` with `pages: write` and `id-token: write` handles GitHub Pages deployment).

---

## Local Execution Guide

> **Rule:** Never run Selenium against `localhost` or local development servers. Always point `BASE_URL` at the live GitHub Pages URL.

```bash
cd automation
npm ci
BASE_URL="https://<github-username>.github.io/<repository-name>/" npm run verify:deploy
BASE_URL="https://<github-username>.github.io/<repository-name>/" npm run test:e2e
```

On Windows PowerShell:

```powershell
cd automation
npm ci
$env:BASE_URL = "https://<github-username>.github.io/<repository-name>/"
npm run verify:deploy
npm run test:e2e
```

Optional environment variables:
- `HEADLESS=true` (default `true`)
- `SELENIUM_WORKERS=4` (parallel Chrome instances)
- `SELENIUM_RETRIES=1`
- `PASS_THRESHOLD_PCT=95`
- `MAX_CRITICAL_FAIL_PCT=5`

---

## CI/CD Execution Guide

Every `push` to `main` / `master` (or manual `workflow_dispatch`) executes:
1. Checkout, Node.js setup, and dependency installation (`npm ci`).
2. Static GitHub Pages build (`GITHUB_PAGES=true`, `VITE_BASE_PATH=/<repo>/`).
3. Static analysis (`tsc --noEmit`, ESLint).
4. GitHub Pages deployment via `actions/deploy-pages@v4`.
5. Live availability polling & asset verification (`deployVerify.mjs`).
6. Parallel execution of **500** Selenium tests against the live deployed URL.
7. Excel (`Automation_Test_Report.xlsx`, `Failed_Test_Cases.xlsx`, `Passed_Test_Cases.xlsx`, `Summary_Report.xlsx`), HTML (`execution-report.html`, `dashboard.html`), JSON, screenshot, log, and Markdown summary generation.
8. Artifact upload (30-day retention) + `$GITHUB_STEP_SUMMARY` + historical run trend persistence.

---

## Troubleshooting Guide

- **`enablement` / Pages deployment permission error (`403` / `Not Found`):**
  Open GitHub Repo **Settings → Pages**, set **Source** to **GitHub Actions**, and re-run the workflow.
- **`FORBIDDEN BASE_URL` error:**
  Ensure `BASE_URL` is a live `https://<username>.github.io/<repo>/` URL (never `localhost` or `127.0.0.1`).
- **404 on asset verification (`CSS/JS asset failed to load`):**
  Confirm `VITE_BASE_PATH=/<repository-name>/` matches the GitHub repository name (case-sensitive for paths) and `GITHUB_PAGES=true` was set during `vite build`.
- **Chrome / ChromeDriver launch failure in Linux:**
  Ensure `google-chrome` is installed and `--no-sandbox --disable-dev-shm-usage` flags are enabled (configured by default in `chromeDriverFactory.mjs`).
