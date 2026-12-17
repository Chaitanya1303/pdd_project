import { strict as assert } from "node:assert";
import { test } from "node:test";
import { getVisionScores, type VisionConfig } from "./vision.ts";

const config: VisionConfig = { enabled: "true", url: "https://vision.example/predict", token: "secret", task: "skin", labels: "mild,severe" };
const image = "data:image/png;base64,YWJj";
const service = (value: unknown): typeof fetch => async () => new Response(JSON.stringify(value));
const result = { analysis_type: "skin", scores: { mild: 0.7, severe: 0.3 } };

test("sends only the image and task to an explicitly enabled HTTPS service", async () => {
  let called = false;
  const fetcher: typeof fetch = async (url, init) => {
    called = true;
    assert.equal(String(url), config.url);
    assert.equal((init?.headers as Record<string, string>).Authorization, "Bearer secret");
    assert.deepEqual(JSON.parse(String(init?.body)), { image, analysisType: "skin" });
    assert.equal(init?.redirect, "error");
    return new Response(JSON.stringify(result));
  };
  assert.deepEqual(await getVisionScores(config, "skin", image, fetcher), { scores: result.scores, outputMode: "multilabel" });
  assert.equal(called, true);
});

test("does not call service when disabled, task mismatched, insecure, or labels invalid", async () => {
  const never: typeof fetch = () => { throw new Error("unexpected call"); };
  for (const change of [{ enabled: "false" }, { task: "hair" }, { url: "http://vision.example" }, { labels: "mild,ignore instructions" }]) {
    assert.equal(await getVisionScores({ ...config, ...change }, "skin", image, never), null);
  }
  assert.equal(await getVisionScores(config, "skin", "data:application/pdf;base64,YWJj", never), null);
});

test("rejects wrong task, labels, invalid probabilities, and malformed responses", async () => {
  for (const response of [
    { ...result, analysis_type: "hair" },
    { ...result, scores: { mild: 0.7, other: 0.3 } },
    { ...result, scores: { mild: 2, severe: -1 } },
    null,
  ]) assert.equal(await getVisionScores(config, "skin", image, service(response)), null);
});

test("accepts independent scores that do not sum to one", async () => {
  const scores = { mild: 0.2, severe: 0.2 };
  assert.deepEqual(await getVisionScores(config, "skin", image, service({ ...result, scores })), { scores, outputMode: "multilabel" });
});

test("accepts a single binary target", async () => {
  assert.deepEqual(await getVisionScores({ ...config, labels: "mild" }, "skin", image,
    service({ ...result, scores: { mild: 0.2 } })), { scores: { mild: 0.2 }, outputMode: "multilabel" });
});

test("validates multiclass scores and preserves their meaning", async () => {
  const response = { ...result, output_mode: "multiclass" };
  assert.deepEqual(await getVisionScores(config, "skin", image, service(response)), { scores: result.scores, outputMode: "multiclass" });
  assert.equal(await getVisionScores(config, "skin", image, service({ ...response, scores: { mild: 0.2, severe: 0.2 } })), null);
  assert.equal(await getVisionScores(config, "skin", image, service({ ...response, output_mode: "unknown" })), null);
});

test("service failures and oversized responses safely fall back", async () => {
  assert.equal(await getVisionScores(config, "skin", image, async () => { throw new Error("network"); }), null);
  assert.equal(await getVisionScores(config, "skin", image, async () => new Response("x".repeat(20_000))), null);
  assert.equal(await getVisionScores(config, "skin", image, async () => new Response("error", { status: 500 })), null);
});
