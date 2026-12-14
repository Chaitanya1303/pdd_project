import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";

/**
 * Parse CLI arguments for load test configuration.
 * @param {string[]} argv
 */
function parseArgs(argv) {
  const config = {
    url: "http://127.0.0.1:3000/health",
    vus: 700,
    durationSec: 60,
    timeoutMs: 10000,
    jsonOut: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === "--url" && next) {
      config.url = next;
      i += 1;
    } else if (arg === "--vus" && next) {
      config.vus = Number.parseInt(next, 10);
      i += 1;
    } else if (arg === "--duration" && next) {
      config.durationSec = Number.parseInt(next, 10);
      i += 1;
    } else if (arg === "--timeout" && next) {
      config.timeoutMs = Number.parseInt(next, 10);
      i += 1;
    } else if (arg === "--json-out" && next) {
      config.jsonOut = next;
      i += 1;
    }
  }

  if (!Number.isFinite(config.vus) || config.vus <= 0) {
    throw new Error(`Invalid --vus value: ${config.vus}`);
  }
  if (!Number.isFinite(config.durationSec) || config.durationSec <= 0) {
    throw new Error(`Invalid --duration value: ${config.durationSec}`);
  }

  return config;
}

/**
 * Send a single HTTP/HTTPS GET request and return status + duration in ms.
 * @param {URL} targetUrl
 * @param {http.Agent | https.Agent} agent
 * @param {number} timeoutMs
 */
function sendRequest(targetUrl, agent, timeoutMs) {
  const transport = targetUrl.protocol === "https:" ? https : http;
  const startedAt = process.hrtime.bigint();

  return new Promise((resolve) => {
    const req = transport.request(
      targetUrl,
      { method: "GET", agent, timeout: timeoutMs },
      (res) => {
        res.resume();
        res.on("end", () => {
          const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
          resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, durationMs });
        });
      },
    );

    req.on("timeout", () => {
      req.destroy(new Error("Request timeout"));
    });

    req.on("error", (err) => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
      resolve({ ok: false, status: 0, error: err.code || err.message, durationMs });
    });

    req.end();
  });
}

/**
 * Compute percentile from a sorted numeric array.
 * @param {number[]} sortedValues
 * @param {number} percentile
 */
function getPercentile(sortedValues, percentile) {
  if (sortedValues.length === 0) return 0;
  const index = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.ceil((percentile / 100) * sortedValues.length) - 1),
  );
  return sortedValues[index];
}

async function runLoadTest() {
  const config = parseArgs(process.argv.slice(2));
  const targetUrl = new URL(config.url);
  const AgentClass = targetUrl.protocol === "https:" ? https.Agent : http.Agent;
  const agent = new AgentClass({ keepAlive: true, maxSockets: config.vus });

  const latenciesMs = [];
  const statusCounts = new Map();
  const errorCounts = new Map();
  let okCount = 0;
  let failCount = 0;

  const endTimeMs = Date.now() + config.durationSec * 1000;
  const testStartNs = process.hrtime.bigint();

  console.log(`Starting baseline load test:`);
  console.log(`  Target:        ${targetUrl.toString()}`);
  console.log(`  Virtual Users: ${config.vus}`);
  console.log(`  Duration:      ${config.durationSec}s`);

  async function virtualUser() {
    while (Date.now() < endTimeMs) {
      const result = await sendRequest(targetUrl, agent, config.timeoutMs);
      latenciesMs.push(result.durationMs);

      if (result.status > 0) {
        statusCounts.set(result.status, (statusCounts.get(result.status) || 0) + 1);
      }
      if (result.ok) {
        okCount += 1;
      } else {
        failCount += 1;
        const reason = result.error || `HTTP ${result.status}`;
        errorCounts.set(reason, (errorCounts.get(reason) || 0) + 1);
      }
    }
  }

  await Promise.all(Array.from({ length: config.vus }, () => virtualUser()));

  const elapsedSec = Number(process.hrtime.bigint() - testStartNs) / 1e9;
  agent.destroy();

  latenciesMs.sort((a, b) => a - b);
  const totalRequests = latenciesMs.length;
  const rps = elapsedSec > 0 ? totalRequests / elapsedSec : 0;
  const sumMs = latenciesMs.reduce((acc, val) => acc + val, 0);
  const avgMs = totalRequests > 0 ? sumMs / totalRequests : 0;
  const minMs = totalRequests > 0 ? latenciesMs[0] : 0;
  const maxMs = totalRequests > 0 ? latenciesMs[totalRequests - 1] : 0;
  const p50Ms = getPercentile(latenciesMs, 50);
  const p95Ms = getPercentile(latenciesMs, 95);
  const p99Ms = getPercentile(latenciesMs, 99);

  console.log("\n=== Baseline Load Test Results ===");
  console.log(`Elapsed Time:        ${elapsedSec.toFixed(2)}s`);
  console.log(`Total Requests:      ${totalRequests}`);
  console.log(`Successful (2xx):    ${okCount}`);
  console.log(`Failed / Non-2xx:    ${failCount}`);
  console.log(`Requests/sec (RPS):  ${rps.toFixed(2)} req/sec`);
  console.log("Response Time:");
  console.log(`  Min:               ${minMs.toFixed(2)}ms`);
  console.log(`  Average:           ${avgMs.toFixed(2)}ms`);
  console.log(`  Median (p50):      ${p50Ms.toFixed(2)}ms`);
  console.log(`  p95:               ${p95Ms.toFixed(2)}ms`);
  console.log(`  p99:               ${p99Ms.toFixed(2)}ms`);
  console.log(`  Max:               ${maxMs.toFixed(2)}ms`);

  console.log("Status Codes:");
  for (const [status, count] of [...statusCounts.entries()].sort((a, b) => a[0] - b[0])) {
    console.log(`  HTTP ${status}:          ${count}`);
  }

  if (config.jsonOut) {
    const outPath = path.resolve(config.jsonOut);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(
      outPath,
      JSON.stringify(
        {
          targetUrl: targetUrl.toString(),
          virtualUsers: config.vus,
          durationSec: config.durationSec,
          elapsedSec: Number(elapsedSec.toFixed(2)),
          totalRequests,
          okCount,
          failCount,
          errorRatePct: totalRequests > 0 ? Number(((failCount / totalRequests) * 100).toFixed(2)) : 0,
          rps: Number(rps.toFixed(2)),
          latencyMs: {
            min: Number(minMs.toFixed(2)),
            avg: Number(avgMs.toFixed(2)),
            p50: Number(p50Ms.toFixed(2)),
            p95: Number(p95Ms.toFixed(2)),
            p99: Number(p99Ms.toFixed(2)),
            max: Number(maxMs.toFixed(2)),
          },
        },
        null,
        2,
      ),
      "utf8",
    );
  }

  if (errorCounts.size > 0) {
    console.log("Errors:");
    for (const [err, count] of errorCounts.entries()) {
      console.log(`  ${err}: ${count}`);
    }
    process.exitCode = 1;
  }
}

runLoadTest().catch((err) => {
  console.error("Load test failed:", err);
  process.exit(1);
});
