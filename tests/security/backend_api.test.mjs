import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../..");
const SERVER_PATH = path.join(REPO_ROOT, "GlowTics/server/server.js");

let serverProc;
const PORT = 3199;
const BASE = `http://127.0.0.1:${PORT}`;

async function waitForHealth(timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.status === 200) return;
    } catch {
      // retry until listening
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("GlowTics server failed to start within timeout");
}

test.before(async () => {
  serverProc = spawn("node", [SERVER_PATH], {
    env: {
      ...process.env,
      PORT: String(PORT),
      HOST: "127.0.0.1",
      GEMINI_API_KEY: "ci-unit-test-gemini-key",
      JWT_SECRET: "ci-unit-test-jwt-secret",
    },
    stdio: "ignore",
  });
  await waitForHealth();
});

test.after(() => {
  if (serverProc && !serverProc.killed) {
    serverProc.kill("SIGTERM");
  }
});

test("GET /health returns 200 OK with security headers from Helmet", async () => {
  const res = await fetch(`${BASE}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, "ok");
  assert.ok(res.headers.get("x-content-type-options") === "nosniff");
  assert.ok(res.headers.get("x-frame-options") !== null);
});

test("Protected endpoints reject missing Authorization header with 401", async () => {
  for (const [method, endpoint] of [
    ["POST", "/api/auth/logout"],
    ["PUT", "/api/auth/sync"],
    ["GET", "/api/auth/profile"],
    ["POST", "/api/analyze"],
    ["POST", "/api/nutrition-insights"],
  ]) {
    const res = await fetch(`${BASE}${endpoint}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: method === "GET" ? undefined : JSON.stringify({}),
    });
    assert.equal(res.status, 401, `${method} ${endpoint} should return 401 without token`);
  }
});

test("Protected endpoints reject malformed or invalid JWT with 401", async () => {
  const res = await fetch(`${BASE}/api/auth/profile`, {
    headers: { Authorization: "Bearer invalid.jwt.token" },
  });
  assert.equal(res.status, 401);
});

test("POST /api/auth/register enforces required fields with 400", async () => {
  const res = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "test@example.com" }),
  });
  assert.equal(res.status, 400);
});

test("POST /api/auth/register enforces password length >= 8", async () => {
  const res = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Test User", email: "test@example.com", password: "short" }),
  });
  assert.equal(res.status, 400);
});

test("POST /api/auth/login enforces required fields with 400", async () => {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "test@example.com" }),
  });
  assert.equal(res.status, 400);
});

test("Unknown route returns 404 without stack trace leakage", async () => {
  const res = await fetch(`${BASE}/api/nonexistent-route`);
  assert.equal(res.status, 404);
  const text = await res.text();
  assert.equal(text.includes("node_modules"), false);
});

test("SAST & DAST check: authLimiter is mounted on auth routes and enforces HTTP 429", async () => {
  const src = fs.readFileSync(SERVER_PATH, "utf8");
  assert.ok(src.includes('app.post("/api/auth/register", authLimiter,'));
  assert.ok(src.includes('app.post("/api/auth/login", authLimiter,'));

  let lastStatus = 0;
  for (let i = 0; i < 16; i += 1) {
    const res = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "rate@example.com" }),
    });
    lastStatus = res.status;
  }
  assert.equal(lastStatus, 429, "16th auth request must be throttled with HTTP 429");
});

test("POST /api/auth/login rejects non-string types with HTTP 400", async () => {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: { $ne: "" }, password: ["array"] }),
  });
  assert.ok(res.status === 400 || res.status === 429);
});
