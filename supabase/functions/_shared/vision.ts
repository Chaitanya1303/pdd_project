// Optional, explicitly configured classifier. Fail closed to the existing Gemini path.
export type VisionConfig = {
  enabled: string | undefined;
  url: string | undefined;
  token: string | undefined;
  task: string | undefined;
  labels: string | undefined;
};

const MAX_IMAGE_CHARS = 7_000_000; // approximately 5 MiB decoded
const MAX_RESPONSE_BYTES = 16_384;
const LABEL = /^[a-z][a-z0-9_-]{0,47}$/;

export async function getVisionScores(
  config: VisionConfig,
  analysisType: "skin" | "hair",
  image: unknown,
  fetcher: typeof fetch = fetch,
): Promise<{ scores: Record<string, number>; outputMode: "multilabel" | "multiclass" } | null> {
  try {
    if (config.enabled !== "true" || config.task !== analysisType || !config.url || !config.token) return null;
    const url = new URL(config.url);
    if (url.protocol !== "https:" || url.username || url.password || url.hash) return null;
    if (typeof image !== "string" || image.length > MAX_IMAGE_CHARS ||
      !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(image)) return null;
    const labels = (config.labels ?? "").split(",").map((label) => label.trim());
    if (labels.length < 1 || labels.length > 20 || labels.some((label) => !LABEL.test(label)) ||
      new Set(labels).size !== labels.length) return null;

    const response = await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.token}` },
      body: JSON.stringify({ image, analysisType }),
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!response.ok || !response.body) return null;
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_RESPONSE_BYTES) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    const result = data as Record<string, unknown>;
    if (result.analysis_type !== analysisType || !result.scores || typeof result.scores !== "object" || Array.isArray(result.scores)) return null;
    const outputMode = result.output_mode ?? "multilabel";
    if (outputMode !== "multilabel" && outputMode !== "multiclass") return null;
    const scores = result.scores as Record<string, unknown>;
    if (Object.keys(scores).length !== labels.length || labels.some((label) =>
      !Object.hasOwn(scores, label) || typeof scores[label] !== "number" ||
      !Number.isFinite(scores[label]) || (scores[label] as number) < 0 || (scores[label] as number) > 1)) return null;
    const values = labels.map((label) => scores[label] as number);
    if (outputMode === "multiclass" && (labels.length < 2 || Math.abs(values.reduce((a, b) => a + b, 0) - 1) > 0.001)) return null;
    return { scores: Object.fromEntries(labels.map((label, i) => [label, values[i]])), outputMode };
  } catch {
    // Do not log user images, provider errors, or credentials.
    return null;
  }
}
