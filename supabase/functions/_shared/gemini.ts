import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

export function sanitizeForPrompt(value: unknown): string {
  if (typeof value !== "string") return String(value ?? "");
  return value.replace(/[`\\"'<>{}]/g, "").slice(0, 500).trim();
}

export async function callGemini(
  systemPrompt: string,
  userText: string,
  images: string[] = []
): Promise<Record<string, unknown>> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY secret is not configured in Supabase Edge Function secrets.");
  }

  const parts: Array<Record<string, unknown>> = [{ text: userText }];

  for (const img of images) {
    if (typeof img === "string" && img.startsWith("data:")) {
      const match = img.match(/^data:([^;]+);base64,(.+)$/);
      if (match && ALLOWED_MIME_TYPES.has(match[1].toLowerCase())) {
        parts.push({
          inlineData: {
            mimeType: match[1].toLowerCase(),
            data: match[2],
          },
        });
      }
    }
  }

  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      contents: [{ parts }],
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.4,
      },
    }),
  });

  if (!res.ok) {
    let errMsg = `Status ${res.status}`;
    try {
      const errJson = await res.json();
      errMsg = errJson?.error?.message || JSON.stringify(errJson);
    } catch {
      // ignore parse failure
    }
    throw new Error(`Gemini API Error: ${errMsg}`);
  }

  const data = await res.json();
  const txt: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

  let cleanTxt = txt.trim();
  const firstBrace = cleanTxt.indexOf("{");
  const lastBrace = cleanTxt.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanTxt = cleanTxt.substring(firstBrace, lastBrace + 1);
  }

  if (!cleanTxt) {
    throw new Error("Gemini returned an empty response.");
  }

  try {
    return JSON.parse(cleanTxt);
  } catch (err) {
    throw new Error(
      `Failed to parse AI JSON response: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}
