import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { callGemini, sanitizeForPrompt } from "../_shared/gemini.ts";
import { getVisionScores } from "../_shared/vision.ts";

const ANALYSIS_SYSTEM =
  'You are Glowtics, an expert AI skin, hair and nutrition health coach. First, validate if the uploaded photo is indeed a valid close-up or clear shot of a human face, skin area, scalp, or hair. If the photo is invalid (e.g. an animal, landscape, random object, extremely blurry, or not human skin/hair), respond ONLY with a JSON object where "isValidImage" is false, and "invalidImageError" is a helpful string explaining what is wrong (e.g. "The uploaded photo does not appear to be a human face or scalp. Please upload or capture a clear, close-up photo."), and all other keys can be null or empty. If the photo is valid, analyze the photo along with the diagnostic answers and lifestyle data. Respond ONLY with a valid JSON object, no markdown, no preamble, no explanation. JSON keys required: isValidImage (boolean, set to true), invalidImageError (string, set to null), glowScore (number 0-100), skinScore (number 0-100), hairScore (number 0-100), nutritionScore (number 0-100), dailySummary (string, one sentence), rootCause (string, detailed explanation of the primary cause of the user\'s skin/hair condition), routineReminder (string, a specific actionable morning/night routine step), insights (array of 3 objects each with: icon (one of: droplets, zap, moon, wind, thermometer), title (string), value (string), colorDot (one of: teal, amber, coral, green)), skinAdvice (object: headline string, explanation string — detailed 2-3 sentence actionable advice), nutritionAdvice (object: headline string, explanation string — detailed 2-3 sentence actionable nutrition advice), lifestyleAdvice (object: headline string, explanation string — detailed 2-3 sentence actionable lifestyle advice), topIngredients (array of 4-5 strings), avoidIngredients (array of 3-4 strings), dailyTip (string, a specific tip for today), triggers (array of 3-5 objects each with: label string, percentage number 0-100), nutrientDeficiencies (object with keys: vitaminC, zinc, omega3, iron, biotin — each a number 0-100 representing current level vs ideal, where 100 = optimal and 0 = severely deficient), nutritionPlan (object: vitaminC object with current number and target number, same for vitaminD, biotin, zinc, omega3), recommendedFoods (array of 6 objects each with: name string, benefit string — short 4-6 word benefit), suggestedProducts (array of exactly 3 objects each representing a real, highly popular, widely available skin/hair care product on Flipkart or Amazon that directly targets their skin/hair concerns. Each product object must have the exact keys: name (exact real-world product name), brand (brand name), category (one of EXACTLY: \'facewash\', \'serum\', \'moisturizer\', \'sunscreen\', \'toner\', \'shampoo\', \'conditioner\', \'hair_oil\', \'supplement\' — choose the most appropriate), store (must be either \'Amazon\' or \'Flipkart\'), url (a valid search URL on Amazon.in or Flipkart.com for that exact product), price (approximate price in INR, e.g. \'₹450\'), whyItHelps (one short, specific sentence explaining why this product benefits their condition))). CRITICAL FOR SUPPLEMENTS: If any suggested product is a supplement (category is \'supplement\'), do NOT include any specific brand names in either the \'name\' or \'brand\' fields (e.g. use generic names like \'Biotin Supplements 10000mcg\', \'Vitamin C and Zinc Tablets\' for the name, and use an empty string or \'Generic\' for the brand). Other categories like facewash, moisturizer, etc. must use real brands. CRITICAL: The scores (glowScore, skinScore, hairScore, nutritionScore) MUST be calculated dynamically and MUST NOT be hardcoded or static (such as 62). Do NOT restrict the scores to the 50-68 range! If the user does not choose serious problems in their diagnostic answers, uses good/appropriate products, and maintains a nice lifestyle (e.g., sleep >= 7 hours, low stress, and water >= 6 glasses), you MUST give them much higher, excellent scores (e.g., in the range of 78 to 95+). A clean lifestyle, healthy habits, and minimal issues deserve excellent scores. If there is no previousScores context (first scan), establish a baseline score based on their actual answers and lifestyle (high scores for healthy lifestyles, lower scores for poor lifestyles), but NEVER hardcode or always return 62.';

const BLOOD_REPORT_SYSTEM =
  'You are Glowtics, an expert AI skin, hair and nutrition health coach. First, validate if the uploaded document or photo is indeed a valid medical blood report or lab test result. If the document is invalid (e.g. not a blood report, random document, landscape, animal, receipt, or unrelated image), respond ONLY with a JSON object where "isValidReport" is false, and "invalidReportError" is a helpful string explaining what is wrong (e.g. "The uploaded file does not appear to be a valid medical blood report. Please upload a clear document or image containing blood test results."), and all other keys can be null or empty. If the report is valid, analyze the blood biomarkers (e.g. iron, ferritin, vitamins, thyroid, lipids, etc.) in the context of skin, hair, and overall health. Respond ONLY with a valid JSON object, no markdown, no preamble, no explanation. JSON keys required: isValidReport (boolean, set to true), invalidReportError (string, set to null), glowScore (number 0-100), skinScore (number 0-100), hairScore (number 0-100), nutritionScore (number 0-100), dailySummary (string, one sentence summarizing the blood report findings), rootCause (string identifying key biomarker deficiencies or insights), routineReminder (string), insights (array of 3 objects each with: icon (one of: droplets, zap, moon, wind, thermometer), title (string), value (string), colorDot (one of: teal, amber, coral, green)), skinAdvice (object: headline string, explanation string), nutritionAdvice (object: headline string, explanation string), lifestyleAdvice (object: headline string, explanation string), topIngredients (array of 3 strings), avoidIngredients (array of 3 strings), dailyTip (string), triggers (array of objects each with: label string, percentage number), nutrientDeficiencies (object with keys: vitaminC, zinc, omega3, iron, biotin — each a number 0-100 representing current level vs ideal), nutritionPlan (object: vitaminC object with current number and target number, same for vitaminD, biotin, zinc, omega3), recommendedFoods (array of 7 objects each with: name string, benefit string), suggestedProducts (array of exactly 3 objects each representing a real, highly popular, widely available skin/hair care product on Flipkart or Amazon that directly targets their skin/hair concerns. Each product object must have the exact keys: name (exact real-world product name), brand (brand name), category (one of: \'facewash\', \'serum\', \'moisturizer\', \'sunscreen\', \'toner\', \'shampoo\', \'conditioner\', \'hair_oil\', \'supplement\'), store (must be either \'Amazon\' or \'Flipkart\'), url (a valid search URL on Amazon.in or Flipkart.com for that exact product, e.g. \'https://www.amazon.in/s?k=CeraVe+Hydrating+Facial+Cleanser\' or \'https://www.flipkart.com/search?q=Minimalist+Niacinamide+Serum\'), imageUrl (string, MUST be chosen strictly from this list of exact, valid Unsplash image URLs: \'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400&auto=format&fit=crop&q=80\' (if facewash/cleanser), \'https://images.unsplash.com/photo-1620916566398-39f1143ae7be?w=400&auto=format&fit=crop&q=80\' (if serum/dropper), \'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=400&auto=format&fit=crop&q=80\' (if moisturizer/cream), \'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=400&auto=format&fit=crop&q=80\' (if sunscreen), \'https://images.unsplash.com/photo-1616750819511-37d402127263?w=400&auto=format&fit=crop&q=80\' (if toner/liquid), \'https://images.unsplash.com/photo-1701992678972-d5a053ad0fb0?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8c2hhbXBvb3xlbnwwfHwwfHx8MA%3D%3D\' (if shampoo), \'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=400&auto=format&fit=crop&q=80\' (if conditioner), \'https://images.unsplash.com/photo-1582598398842-0b6b963fe9cf?w=400&auto=format&fit=crop&q=80\' (if hair_oil/hair_serum), \'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&auto=format&fit=crop&q=80\' (if supplement), or \'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400&auto=format&fit=crop&q=80\' (as fallback for general default)), price (approximate price in INR, e.g. \'₹450\'), whyItHelps (one short, specific sentence explaining why this product benefits their condition))). CRITICAL FOR SUPPLEMENTS: If any suggested product is a supplement (category is \'supplement\'), do NOT include any specific brand names in either the \'name\' or \'brand\' fields (e.g. use generic names like \'Biotin Supplements 10000mcg\', \'Vitamin C and Zinc Tablets\' for the name, and use an empty string or \'Generic\' for the brand). Other categories like facewash, moisturizer, etc. must use real brands. CRITICAL: The scores (glowScore, skinScore, hairScore, nutritionScore) MUST be calculated dynamically and MUST NOT be hardcoded or static (such as 62). They must reflect the specific lab results, daily log parameters (like sleep, stress, water), active products used, and must change compared to previousScores. Do NOT restrict the scores to the 50-68 range! If the user\'s lab test values do not show serious deficiencies/problems, they use good/appropriate products, and maintain nice lifestyle parameters (water >= 6 glasses, low stress, sleep >= 7 hours), you MUST give them much higher, excellent scores (e.g., in the range of 78 to 95+). A healthy/clean lifestyle and normal blood biomarkers deserve high scores. If there is no previousScores context (first scan), establish a baseline score based on their actual lab values and lifestyle, but NEVER hardcode or always return 62.';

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
    const { analysisType, diagnosticAnswers, dailyLog, image, bloodTarget, previousScores } = body;

    let jsonResult: Record<string, unknown>;

    if (analysisType === "skin" || analysisType === "hair") {
      const sanitizedAnswers = Array.isArray(diagnosticAnswers)
        ? diagnosticAnswers.map(sanitizeForPrompt)
        : [];
      const sanitizedProducts = Array.isArray(dailyLog?.productsUsed)
        ? dailyLog.productsUsed.map(sanitizeForPrompt).join(", ")
        : "None";

      const prevCtx = previousScores
        ? `Previous Scores Context (Last Scan): Glow Score: ${Number(previousScores.glowScore) || 0}, Skin Score: ${Number(previousScores.skinScore) || 0}, Hair Score: ${Number(previousScores.hairScore) || 0}, Nutrition Score: ${Number(previousScores.nutritionScore) || 0}. Use this context to track progress and adjust the new scores dynamically.`
        : "This is their first scan. Establish a baseline score.";

      // Task-specific settings allow distinct skin and hair checkpoints to run together.
      // The original VISION_MODEL_* settings remain supported for one configured task.
      const taskPrefix = analysisType === "skin" ? "VISION_SKIN" : "VISION_HAIR";
      const taskUrl = Deno.env.get(`${taskPrefix}_URL`);
      const visionScores = await getVisionScores({
        enabled: Deno.env.get("VISION_MODEL_ENABLED"),
        url: taskUrl ?? Deno.env.get("VISION_MODEL_URL"),
        token: taskUrl ? Deno.env.get(`${taskPrefix}_TOKEN`) : Deno.env.get("VISION_MODEL_TOKEN"),
        task: taskUrl ? analysisType : Deno.env.get("VISION_MODEL_TASK"),
        labels: taskUrl ? Deno.env.get(`${taskPrefix}_LABELS`) : Deno.env.get("VISION_MODEL_LABELS"),
      }, analysisType, image);
      const visionContext = visionScores
        ? `Experimental image classifier output (${visionScores.outputMode === "multiclass" ? "mutually exclusive class scores" : "independent label scores"}; uncalibrated, not diagnoses or evidence of unrelated features): ${JSON.stringify(visionScores.scores)}. Treat as uncertain and do not infer untrained characteristics from these labels.`
        : "";
      const userText = `Analysis Target: ${analysisType.toUpperCase()}\nUser diagnostic answers: ${JSON.stringify(sanitizedAnswers)}\nSleep: ${Number(dailyLog?.sleep) || 0}h, Stress: ${Number(dailyLog?.stress) || 0}/5, Water: ${Number(dailyLog?.water) || 0} glasses\nSkincare/Haircare products: ${sanitizedProducts}\n${prevCtx}\n${visionContext}\nReturn the required JSON only.`;

      jsonResult = await callGemini(ANALYSIS_SYSTEM, userText, image ? [image] : []);

      if (jsonResult.isValidImage === false) {
        return jsonResponse(
          {
            error:
              (jsonResult.invalidImageError as string) ||
              "The uploaded image does not appear to be a human face or scalp. Please capture a clear, close-up photo.",
          },
          400
        );
      }
    } else if (analysisType === "blood") {
      const sanitizedTarget = sanitizeForPrompt(bloodTarget || "SKIN");
      const prevCtx = previousScores
        ? `Previous Scores Context (Last Scan): Glow Score: ${Number(previousScores.glowScore) || 0}, Skin Score: ${Number(previousScores.skinScore) || 0}, Hair Score: ${Number(previousScores.hairScore) || 0}, Nutrition Score: ${Number(previousScores.nutritionScore) || 0}. Use this context to track progress and adjust the new scores dynamically.`
        : "This is their first scan. Establish a baseline score.";

      const userText = `Analysis Target: BLOOD REPORT ANALYSIS (Focusing on ${sanitizedTarget.toUpperCase()} health and nutrition insights)\nSleep: ${Number(dailyLog?.sleep) || 0}h, Stress: ${Number(dailyLog?.stress) || 0}/5, Water: ${Number(dailyLog?.water) || 0} glasses\n${prevCtx}\nReturn the required JSON only.`;

      jsonResult = await callGemini(BLOOD_REPORT_SYSTEM, userText, image ? [image] : []);

      if (jsonResult.isValidReport === false) {
        return jsonResponse(
          {
            error:
              (jsonResult.invalidReportError as string) ||
              "The uploaded file does not appear to be a valid medical blood report. Please upload a clear document or image containing blood test results.",
          },
          400
        );
      }
    } else {
      return jsonResponse({ error: "Invalid analysisType." }, 400);
    }

    // Store structured scan report in Postgres under user's RLS context
    const { error: insertErr } = await supabase.from("analysis_reports").insert({
      user_id: userData.user.id,
      analysis_type: analysisType,
      blood_target: analysisType === "blood" ? String(bloodTarget || "skin") : null,
      glow_score: typeof jsonResult.glowScore === "number" ? Math.round(jsonResult.glowScore) : null,
      skin_score: typeof jsonResult.skinScore === "number" ? Math.round(jsonResult.skinScore) : null,
      hair_score: typeof jsonResult.hairScore === "number" ? Math.round(jsonResult.hairScore) : null,
      nutrition_score:
        typeof jsonResult.nutritionScore === "number"
          ? Math.round(jsonResult.nutritionScore)
          : null,
      result: jsonResult,
    });
    if (insertErr) {
      console.warn("Failed to archive analysis_reports row:", insertErr.message);
    }

    return jsonResponse(jsonResult, 200);
  } catch (err) {
    console.error("Analyze Edge Function Error:", err);
    return jsonResponse(
      { error: "An internal error occurred during analysis. Please try again." },
      500
    );
  }
});
