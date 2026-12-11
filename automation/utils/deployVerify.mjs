import fs from "node:fs";
import path from "node:path";
import { getConfig } from "../config/env.mjs";

/**
 * Fetch a URL with timeout and return status, headers, and body text.
 * @param {string} url
 * @param {number} timeoutMs
 */
async function fetchWithTimeout(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, redirect: "follow" });
    const text = await res.text();
    return { ok: res.ok, status: res.status, contentType: res.headers.get("content-type") || "", text };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Extract same-origin or bundled CSS/JS asset references from HTML.
 * @param {string} html
 * @param {string} baseUrl
 */
function extractAssets(html, baseUrl) {
  const cssAssets = [];
  const jsAssets = [];

  const linkRegex = /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi;
  let m;
  while ((m = linkRegex.exec(html)) !== null) {
    const href = m[1];
    if (!href.startsWith("https://fonts.googleapis.com")) {
      cssAssets.push(new URL(href, baseUrl).toString());
    }
  }

  const scriptRegex = /<script\b[^>]*src=["']([^"']+)["'][^>]*>/gi;
  while ((m = scriptRegex.exec(html)) !== null) {
    jsAssets.push(new URL(m[1], baseUrl).toString());
  }

  return {
    cssAssets: [...new Set(cssAssets)],
    jsAssets: [...new Set(jsAssets)],
  };
}

/**
 * Validate that the live GitHub Pages deployment returns 200, loads CSS/JS assets, and renders main markup.
 * @param {string} baseUrl
 */
export async function verifyDeployment(baseUrl) {
  const diagnostics = {
    baseUrl,
    checkedAt: new Date().toISOString(),
    httpStatus: null,
    cssChecks: [],
    jsChecks: [],
    rootRendered: false,
    errors: [],
  };

  try {
    const rootRes = await fetchWithTimeout(baseUrl);
    diagnostics.httpStatus = rootRes.status;

    if (rootRes.status !== 200) {
      diagnostics.errors.push(`Expected HTTP 200 from ${baseUrl}, got ${rootRes.status}`);
    }

    if (!rootRes.text.includes("Glowtics") && !rootRes.text.includes("<script")) {
      diagnostics.errors.push("Main HTML payload missing expected Glowtics shell / script markers");
    } else {
      diagnostics.rootRendered = true;
    }

    const { cssAssets, jsAssets } = extractAssets(rootRes.text, baseUrl);
    if (cssAssets.length === 0) {
      diagnostics.errors.push("No application CSS stylesheet links found in deployed HTML");
    }
    if (jsAssets.length === 0) {
      diagnostics.errors.push("No application JS bundle scripts found in deployed HTML");
    }

    for (const cssUrl of cssAssets) {
      const res = await fetchWithTimeout(cssUrl);
      const passed = res.status === 200 && res.text.length > 0;
      diagnostics.cssChecks.push({ url: cssUrl, status: res.status, bytes: res.text.length, passed });
      if (!passed) {
        diagnostics.errors.push(`CSS asset failed to load (${res.status}): ${cssUrl}`);
      }
    }

    for (const jsUrl of jsAssets) {
      const res = await fetchWithTimeout(jsUrl);
      const passed = res.status === 200 && res.text.length > 0;
      diagnostics.jsChecks.push({ url: jsUrl, status: res.status, bytes: res.text.length, passed });
      if (!passed) {
        diagnostics.errors.push(`JS asset failed to load (${res.status}): ${jsUrl}`);
      }
    }
  } catch (err) {
    diagnostics.errors.push(`Deployment verification exception: ${err.message}`);
  }

  diagnostics.passed = diagnostics.errors.length === 0;
  return diagnostics;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("deployVerify.mjs")) {
  const config = getConfig();
  const diagnostics = await verifyDeployment(config.baseUrl);
  for (const dir of [config.paths.logsDir, config.paths.automationLogs]) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "deployment-verification.json"),
      JSON.stringify(diagnostics, null, 2),
      "utf8",
    );
  }
  console.log(JSON.stringify(diagnostics, null, 2));
  if (!diagnostics.passed) {
    console.error("Deployment verification FAILED:", diagnostics.errors.join("; "));
    process.exit(1);
  }
}
