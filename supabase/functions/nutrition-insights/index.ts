import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { callGemini, sanitizeForPrompt } from "../_shared/gemini.ts";

const NUTRITION_SYSTEM =
  "You are Glowtics nutrition AI. Analyze the user's meal log and respond ONLY with valid JSON. Keys: macroBreakdown (object: protein number 0-100, carbs number 0-100, fats number 0-100), nutritionFeedback (string, one sentence), suggestions (array of 3 strings).";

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
    const { nutritionLog } = body;

    if (!nutritionLog || typeof nutritionLog !== "object" || Array.isArray(nutritionLog)) {
      return jsonResponse({ error: "Valid nutritionLog object is required." }, 400);
    }

    const sanitizedLog = Object.fromEntries(
      ["breakfast", "lunch", "dinner", "snacks"].map((k) => [
        k,
        Array.isArray(nutritionLog[k])
          ? nutritionLog[k].slice(0, 30).map(sanitizeForPrompt)
          : [],
      ])
    );

    const userText = `Meal log: ${JSON.stringify(sanitizedLog)}`;
    const jsonResult = await callGemini(NUTRITION_SYSTEM, userText);

    return jsonResponse(jsonResult, 200);
  } catch (err) {
    console.error("Nutrition Insights Edge Function Error:", err);
    return jsonResponse(
      { error: "An internal error occurred during nutrition analysis. Please try again." },
      500
    );
  }
});
