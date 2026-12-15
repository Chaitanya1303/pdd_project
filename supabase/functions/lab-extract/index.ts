import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { callGemini } from "../_shared/gemini.ts";

const LAB_EXTRACT_SYSTEM =
  'You are an OCR draft extraction helper for lab documents. Extract ONLY the printed values, units, report date, and laboratory printed reference ranges visible in the document. DO NOT diagnose, interpret abnormalities, infer deficiencies, name causes, or suggest any supplements or doses. Respond ONLY with valid JSON: { "isValidDocument": boolean, "error": string | null, "reportDate": string | null (YYYY-MM-DD if visible), "entries": [ { "analyte": string, "value": string, "unit": string, "printedRange": string, "ocrUncertain": boolean } ] }. Set ocrUncertain to true if any digit, decimal point, or unit is blurry or ambiguous.';

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return jsonResponse({ error: "Access Denied. No token provided." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData?.user) {
    return jsonResponse({ error: "Invalid or expired session token." }, 401);
  }

  try {
    const body = await req.json();
    const { image, prototypeEnabled } = body;

    if (!prototypeEnabled) {
      return jsonResponse(
        { error: "Lab organizer prototype is disabled. Enable it in Settings/Analyze first." },
        403
      );
    }

    if (!image || typeof image !== "string") {
      return jsonResponse({ error: "A lab document image or PDF is required." }, 400);
    }

    const result = await callGemini(
      LAB_EXTRACT_SYSTEM,
      "Extract draft analyte rows verbatim without interpretation.",
      [image]
    );

    if (result.isValidDocument === false) {
      return jsonResponse(
        {
          error:
            (result.error as string) ||
            "Could not detect printed lab results in this file. Verify the file and try again.",
        },
        400
      );
    }

    return jsonResponse(result, 200);
  } catch (err) {
    console.error("Lab Extract Edge Function Error:", err);
    return jsonResponse(
      { error: "Draft extraction failed. You can enter or edit your lab values manually." },
      500
    );
  }
});
