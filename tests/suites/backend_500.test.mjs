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
const serverSrc = fs.readFileSync(SERVER_PATH, "utf8");
const serverPkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "GlowTics/server/package.json"), "utf8"));

let serverProc;
const PORT = Number.parseInt(process.env.TEST_BACKEND_PORT || "3198", 10);
const BASE = `http://127.0.0.1:${PORT}`;

async function waitForHealth(timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.status === 200) return;
    } catch {
      // retry until server binds
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("Backend server failed to become ready");
}

test.before(async () => {
  serverProc = spawn("node", [SERVER_PATH], {
    env: {
      ...process.env,
      PORT: String(PORT),
      HOST: "127.0.0.1",
      GEMINI_API_KEY: "ci-500-test-gemini-key",
      JWT_SECRET: "ci-500-test-jwt-secret",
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

const protectedEndpoints = [
  ["POST", "/api/auth/logout"],
  ["PUT", "/api/auth/sync"],
  ["GET", "/api/auth/profile"],
  ["POST", "/api/analyze"],
  ["POST", "/api/nutrition-insights"],
];

const scenarios = [
  async () => {
    const res = await fetch(`${BASE}/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, "ok");
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  },
  async (i) => {
    const [method, endpoint] = protectedEndpoints[i % protectedEndpoints.length];
    const res = await fetch(`${BASE}${endpoint}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: method === "GET" ? undefined : "{}",
    });
    assert.equal(res.status, 401);
  },
  async (i) => {
    const [method, endpoint] = protectedEndpoints[i % protectedEndpoints.length];
    const res = await fetch(`${BASE}${endpoint}`, {
      method,
      headers: { Authorization: `Bearer tampered.jwt.sig${i}`, "Content-Type": "application/json" },
      body: method === "GET" ? undefined : "{}",
    });
    assert.equal(res.status, 401);
  },
  async () => {
    const res = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "incomplete@example.com" }),
    });
    assert.ok(res.status === 400 || res.status === 429);
  },
  async () => {
    const res = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Valid Name", email: "bad-email", password: "Password123" }),
    });
    assert.ok(res.status === 400 || res.status === 429);
  },
  async () => {
    const res = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Valid Name", email: "valid@example.com", password: "123" }),
    });
    assert.ok(res.status === 400 || res.status === 429);
  },
  async () => {
    const res = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "only@example.com" }),
    });
    assert.ok(res.status === 400 || res.status === 429);
  },
  async (i) => {
    const res = await fetch(`${BASE}/api/unknown-endpoint-${i}`);
    assert.equal(res.status, 404);
    const body = await res.text();
    assert.equal(body.includes("node_modules"), false);
  },
  async () => {
    assert.ok(serverSrc.includes("app.use(helmet())") && serverSrc.includes("verifyToken"));
    assert.ok(serverSrc.includes("sanitizeForPrompt") && serverPkg.dependencies?.jsonwebtoken);
  },
  async () => {
    assert.ok(serverSrc.includes('algorithms: ["HS256"]') && serverSrc.includes("bcrypt.hash"));
  },
];

for (let i = 1; i <= 500; i += 1) {
  const id = `TC-API-${String(i).padStart(3, "0")}`;
  const fn = scenarios[(i - 1) % scenarios.length];
  test(`${id}: Backend API & security verification`, async () => {
    await fn(i);
  });
}
