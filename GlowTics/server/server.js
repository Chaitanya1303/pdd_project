const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS || 1));

if (!GEMINI_API_KEY) {
  console.error("FATAL ERROR: GEMINI_API_KEY is not defined in the environment.");
  process.exit(1);
}

// ─── SECURITY MIDDLEWARE ─────────────────────────────────────────────────────

// 1. Security headers (OWASP best practices)
app.use(helmet());

// 2. Allow all origins for CORS to support local/mobile app testing
app.use(cors());

// 3. Default body limit — small for all non-media routes
app.use(bodyParser.json({ limit: "2mb" }));
app.use(bodyParser.urlencoded({ limit: "2mb", extended: true }));

// 4. Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "AI request limit reached. Please slow down." },
});

// 5. Large body parser scoped only for authenticated AI image upload route
const largeBodyParser = bodyParser.json({ limit: "15mb" });

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent";

const mongoose = require("mongoose");
mongoose.set("sanitizeFilter", true);
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/glowtics";
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error("FATAL ERROR: JWT_SECRET is not defined in the environment.");
  process.exit(1);
}

// Simple in-memory token blacklist for logout/revocation.
// In production, this should reside in Redis or a DB with TTL.
const tokenBlacklist = new Set();


mongoose.connect(MONGODB_URI)
  .then(() => console.log("[MongoDB] Connected successfully"))
  .catch((err) => console.error("[MongoDB] Connection failed:", err));

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  appData: { type: Object, default: {} }
});

const User = mongoose.model("User", UserSchema);

// Auth Middleware
function verifyToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  if (!authHeader) return res.status(401).json({ error: "Access Denied. No token provided." });

  const token = authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Access Denied. Malformed token." });

  if (tokenBlacklist.has(token)) {
    return res.status(401).json({ error: "Access Denied. Token has been revoked/logged out." });
  }

  try {
    const verified = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
    req.user = verified;
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid or expired token." });
  }
}

// ─── AUTHENTICATION API ENDPOINTS ───────────────────────────────────────────

app.post("/api/auth/register", authLimiter, async (req, res) => {
  const { name, email, password } = req.body;
  if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string" || !name || !email || !password) {
    return res.status(400).json({ error: "Name, email, and password are required." });
  }

  // Input Validation
  const trimmedName = name.trim();
  const trimmedEmail = email.toLowerCase().trim();
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail)) {
    return res.status(400).json({ error: "Invalid email format." });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters long." });
  }

  if (trimmedName.length < 2 || trimmedName.length > 50) {
    return res.status(400).json({ error: "Name must be between 2 and 50 characters." });
  }

  try {
    const existingUser = await User.findOne({ email: trimmedEmail });
    if (existingUser) {
      return res.status(400).json({ error: "A user with this email already exists." });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name: trimmedName,
      email: trimmedEmail,
      password: hashedPassword,
      appData: {
        user: {
          name: trimmedName,
          memberSince: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
          streak: 0
        },
        analysisResults: { skinAnalysis: null, hairAnalysis: null, lastAnalyzedAt: null, skinAnswers: [], hairAnswers: [] },
        nutritionLog: { breakfast: [], lunch: [], dinner: [], snacks: [] },
        nutritionInsights: null,
        reports: { glowScoreHistory: [], triggerHistory: [], productLog: [], savedReports: [] },
        products: [],
        dailyLog: { sleep: 7, stress: 2, water: 4, food: [], productsUsed: [] },
        activity: [],
        achievements: [],
        logDays: []
      }
    });

    await newUser.save();

    const token = jwt.sign({ id: newUser._id, email: newUser.email }, JWT_SECRET, { algorithm: "HS256", expiresIn: "24h" });

    res.status(201).json({
      token,
      userProfile: { id: newUser._id, name: newUser.name, email: newUser.email },
      appData: newUser.appData
    });
  } catch (err) {
    // Log sanitized error without user inputs
    console.error("Registration Error occurred during user creation.");
    res.status(500).json({ error: "Registration failed due to a server error." });
  }
});

app.post("/api/auth/login", authLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    const emailLower = email.toLowerCase().trim();
    const user = await User.findOne({ email: emailLower });
    if (!user) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    const validPass = await bcrypt.compare(password, user.password);
    if (!validPass) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { algorithm: "HS256", expiresIn: "24h" });

    res.json({
      token,
      userProfile: { id: user._id, name: user.name, email: user.email },
      appData: user.appData
    });
  } catch (err) {
    console.error("Login Error occurred during authentication check.");
    res.status(500).json({ error: "Login failed due to a server error." });
  }
});

app.post("/api/auth/logout", verifyToken, (req, res) => {
  const authHeader = req.headers["authorization"];
  if (authHeader) {
    const token = authHeader.split(" ")[1];
    if (token) {
      tokenBlacklist.add(token);
    }
  }
  res.json({ success: true, message: "Logged out successfully." });
});

app.put("/api/auth/sync", verifyToken, async (req, res) => {
  const { appData } = req.body;
  if (!appData) {
    return res.status(400).json({ error: "appData payload is required." });
  }

  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    // Mass Assignment & Input Whitelisting Protection:
    // Only accept expected structured subkeys of appData to prevent NoSQL manipulation or DB bloating
    const safeData = {};
    const allowedKeys = [
      "user", "analysisResults", "nutritionLog", "nutritionInsights", 
      "reports", "products", "dailyLog", "activity", "achievements", "logDays"
    ];

    for (const key of allowedKeys) {
      if (appData[key] !== undefined) {
        // Simple type checks for properties
        if (key === "user" && typeof appData[key] === "object") safeData.user = appData.user;
        else if (key === "analysisResults" && typeof appData[key] === "object") safeData.analysisResults = appData.analysisResults;
        else if (key === "nutritionLog" && typeof appData[key] === "object") safeData.nutritionLog = appData.nutritionLog;
        else if (key === "nutritionInsights") safeData.nutritionInsights = appData.nutritionInsights;
        else if (key === "reports" && typeof appData[key] === "object") safeData.reports = appData.reports;
        else if (key === "products" && Array.isArray(appData[key])) safeData.products = appData.products;
        else if (key === "dailyLog" && typeof appData[key] === "object") safeData.dailyLog = appData.dailyLog;
        else if (key === "activity" && Array.isArray(appData[key])) safeData.activity = appData.activity;
        else if (key === "achievements" && Array.isArray(appData[key])) safeData.achievements = appData.achievements;
        else if (key === "logDays" && Array.isArray(appData[key])) safeData.logDays = appData.logDays;
      }
    }

    user.appData = safeData;
    user.markModified("appData");
    await user.save();

    res.json({ success: true, message: "Application state synced successfully." });
  } catch (err) {
    console.error("Sync Error occurred during DB save.");
    res.status(500).json({ error: "Failed to sync application state." });
  }
});

app.get("/api/auth/profile", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    res.json({
      userProfile: { id: user._id, name: user.name, email: user.email },
      appData: user.appData
    });
  } catch (err) {
    console.error("Profile Fetch Error occurred.");
    res.status(500).json({ error: "Failed to retrieve user profile." });
  }
});


const ANALYSIS_SYSTEM = "You are Glowtics, an expert AI skin, hair and nutrition health coach. First, validate if the uploaded photo is indeed a valid close-up or clear shot of a human face, skin area, scalp, or hair. If the photo is invalid (e.g. an animal, landscape, random object, extremely blurry, or not human skin/hair), respond ONLY with a JSON object where \"isValidImage\" is false, and \"invalidImageError\" is a helpful string explaining what is wrong (e.g. \"The uploaded photo does not appear to be a human face or scalp. Please upload or capture a clear, close-up photo.\"), and all other keys can be null or empty. If the photo is valid, analyze the photo along with the diagnostic answers and lifestyle data. Respond ONLY with a valid JSON object, no markdown, no preamble, no explanation. JSON keys required: isValidImage (boolean, set to true), invalidImageError (string, set to null), glowScore (number 0-100), skinScore (number 0-100), hairScore (number 0-100), nutritionScore (number 0-100), dailySummary (string, one sentence), rootCause (string, detailed explanation of the primary cause of the user's skin/hair condition), routineReminder (string, a specific actionable morning/night routine step), insights (array of 3 objects each with: icon (one of: droplets, zap, moon, wind, thermometer), title (string), value (string), colorDot (one of: teal, amber, coral, green)), skinAdvice (object: headline string, explanation string — detailed 2-3 sentence actionable advice), nutritionAdvice (object: headline string, explanation string — detailed 2-3 sentence actionable nutrition advice), lifestyleAdvice (object: headline string, explanation string — detailed 2-3 sentence actionable lifestyle advice), topIngredients (array of 4-5 strings), avoidIngredients (array of 3-4 strings), dailyTip (string, a specific tip for today), triggers (array of 3-5 objects each with: label string, percentage number 0-100), nutrientDeficiencies (object with keys: vitaminC, zinc, omega3, iron, biotin — each a number 0-100 representing current level vs ideal, where 100 = optimal and 0 = severely deficient), nutritionPlan (object: vitaminC object with current number and target number, same for vitaminD, biotin, zinc, omega3), recommendedFoods (array of 6 objects each with: name string, benefit string — short 4-6 word benefit), suggestedProducts (array of exactly 3 objects each representing a real, highly popular, widely available skin/hair care product on Flipkart or Amazon that directly targets their skin/hair concerns. Each product object must have the exact keys: name (exact real-world product name), brand (brand name), category (one of EXACTLY: 'facewash', 'serum', 'moisturizer', 'sunscreen', 'toner', 'shampoo', 'conditioner', 'hair_oil', 'supplement' — choose the most appropriate), store (must be either 'Amazon' or 'Flipkart'), url (a valid search URL on Amazon.in or Flipkart.com for that exact product), price (approximate price in INR, e.g. '₹450'), whyItHelps (one short, specific sentence explaining why this product benefits their condition))). CRITICAL FOR SUPPLEMENTS: If any suggested product is a supplement (category is 'supplement'), do NOT include any specific brand names in either the 'name' or 'brand' fields (e.g. use generic names like 'Biotin Supplements 10000mcg', 'Vitamin C and Zinc Tablets' for the name, and use an empty string or 'Generic' for the brand). Other categories like facewash, moisturizer, etc. must use real brands. CRITICAL: The scores (glowScore, skinScore, hairScore, nutritionScore) MUST be calculated dynamically and MUST NOT be hardcoded or static (such as 62). Do NOT restrict the scores to the 50-68 range! If the user does not choose serious problems in their diagnostic answers, uses good/appropriate products, and maintains a nice lifestyle (e.g., sleep >= 7 hours, low stress, and water >= 6 glasses), you MUST give them much higher, excellent scores (e.g., in the range of 78 to 95+). A clean lifestyle, healthy habits, and minimal issues deserve excellent scores. If there is no previousScores context (first scan), establish a baseline score based on their actual answers and lifestyle (high scores for healthy lifestyles, lower scores for poor lifestyles), but NEVER hardcode or always return 62.";



const BLOOD_REPORT_SYSTEM = "You are Glowtics, an expert AI skin, hair and nutrition health coach. First, validate if the uploaded document or photo is indeed a valid medical blood report or lab test result. If the document is invalid (e.g. not a blood report, random document, landscape, animal, receipt, or unrelated image), respond ONLY with a JSON object where \"isValidReport\" is false, and \"invalidReportError\" is a helpful string explaining what is wrong (e.g. \"The uploaded file does not appear to be a valid medical blood report. Please upload a clear document or image containing blood test results.\"), and all other keys can be null or empty. If the report is valid, analyze the blood biomarkers (e.g. iron, ferritin, vitamins, thyroid, lipids, etc.) in the context of skin, hair, and overall health. Respond ONLY with a valid JSON object, no markdown, no preamble, no explanation. JSON keys required: isValidReport (boolean, set to true), invalidReportError (string, set to null), glowScore (number 0-100), skinScore (number 0-100), hairScore (number 0-100), nutritionScore (number 0-100), dailySummary (string, one sentence summarizing the blood report findings), rootCause (string identifying key biomarker deficiencies or insights), routineReminder (string), insights (array of 3 objects each with: icon (one of: droplets, zap, moon, wind, thermometer), title (string), value (string), colorDot (one of: teal, amber, coral, green)), skinAdvice (object: headline string, explanation string), nutritionAdvice (object: headline string, explanation string), lifestyleAdvice (object: headline string, explanation string), topIngredients (array of 3 strings), avoidIngredients (array of 3 strings), dailyTip (string), triggers (array of objects each with: label string, percentage number), nutrientDeficiencies (object with keys: vitaminC, zinc, omega3, iron, biotin — each a number 0-100 representing current level vs ideal), nutritionPlan (object: vitaminC object with current number and target number, same for vitaminD, biotin, zinc, omega3), recommendedFoods (array of 7 objects each with: name string, benefit string), suggestedProducts (array of exactly 3 objects each representing a real, highly popular, widely available skin/hair care product on Flipkart or Amazon that directly targets their skin/hair concerns. Each product object must have the exact keys: name (exact real-world product name), brand (brand name), category (one of: 'facewash', 'serum', 'moisturizer', 'sunscreen', 'toner', 'shampoo', 'conditioner', 'hair_oil', 'supplement'), store (must be either 'Amazon' or 'Flipkart'), url (a valid search URL on Amazon.in or Flipkart.com for that exact product, e.g. 'https://www.amazon.in/s?k=CeraVe+Hydrating+Facial+Cleanser' or 'https://www.flipkart.com/search?q=Minimalist+Niacinamide+Serum'), imageUrl (string, MUST be chosen strictly from this list of exact, valid Unsplash image URLs: 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400&auto=format&fit=crop&q=80' (if facewash/cleanser), 'https://images.unsplash.com/photo-1620916566398-39f1143ae7be?w=400&auto=format&fit=crop&q=80' (if serum/dropper), 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=400&auto=format&fit=crop&q=80' (if moisturizer/cream), 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=400&auto=format&fit=crop&q=80' (if sunscreen), 'https://images.unsplash.com/photo-1616750819511-37d402127263?w=400&auto=format&fit=crop&q=80' (if toner/liquid), 'https://images.unsplash.com/photo-1701992678972-d5a053ad0fb0?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8c2hhbXBvb3xlbnwwfHwwfHx8MA%3D%3D' (if shampoo), 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=400&auto=format&fit=crop&q=80' (if conditioner), 'https://images.unsplash.com/photo-1582598398842-0b6b963fe9cf?w=400&auto=format&fit=crop&q=80' (if hair_oil/hair_serum), 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&auto=format&fit=crop&q=80' (if supplement), or 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400&auto=format&fit=crop&q=80' (as fallback for general default)), price (approximate price in INR, e.g. '₹450'), whyItHelps (one short, specific sentence explaining why this product benefits their condition))). CRITICAL FOR SUPPLEMENTS: If any suggested product is a supplement (category is 'supplement'), do NOT include any specific brand names in either the 'name' or 'brand' fields (e.g. use generic names like 'Biotin Supplements 10000mcg', 'Vitamin C and Zinc Tablets' for the name, and use an empty string or 'Generic' for the brand). Other categories like facewash, moisturizer, etc. must use real brands. CRITICAL: The scores (glowScore, skinScore, hairScore, nutritionScore) MUST be calculated dynamically and MUST NOT be hardcoded or static (such as 62). They must reflect the specific lab results, daily log parameters (like sleep, stress, water), active products used, and must change compared to previousScores. Do NOT restrict the scores to the 50-68 range! If the user's lab test values do not show serious deficiencies/problems, they use good/appropriate products, and maintain nice lifestyle parameters (water >= 6 glasses, low stress, sleep >= 7 hours), you MUST give them much higher, excellent scores (e.g., in the range of 78 to 95+). A healthy/clean lifestyle and normal blood biomarkers deserve high scores. If there is no previousScores context (first scan), establish a baseline score based on their actual lab values and lifestyle, but NEVER hardcode or always return 62.";


const NUTRITION_SYSTEM = "You are Glowtics nutrition AI. Analyze the user's meal log and respond ONLY with valid JSON. Keys: macroBreakdown (object: protein number 0-100, carbs number 0-100, fats number 0-100), nutritionFeedback (string, one sentence), suggestions (array of 3 strings).";

async function callGemini(systemPrompt, userText, images = []) {
  const parts = [{ text: userText }];

  const ALLOWED_MIME_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "application/pdf",
  ]);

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
      "x-goog-api-key": GEMINI_API_KEY,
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
      errMsg = errJson.error?.message || JSON.stringify(errJson);
    } catch { }
    throw new Error(`Gemini API Error: ${errMsg}`);
  }

  const j = await res.json();
  const txt = j.candidates?.[0]?.content?.parts?.[0]?.text || "";
  
  let cleanTxt = txt.trim();
  const firstBrace = cleanTxt.indexOf("{");
  const lastBrace = cleanTxt.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanTxt = cleanTxt.substring(firstBrace, lastBrace + 1);
  }
  
  try {
    return JSON.parse(cleanTxt);
  } catch (parseError) {
    console.error("JSON Parsing Error. Original text was:\n", txt);
    throw new Error(`Failed to parse AI response: ${parseError.message}`);
  }
}

// Helper: Sanitize user-supplied strings before embedding in AI prompts (prompt injection prevention)
function sanitizeForPrompt(value) {
  if (typeof value !== "string") return String(value ?? "");
  // Strip characters commonly used for prompt injection
  return value.replace(/[`\\"'<>{}]/g, "").slice(0, 500).trim();
}

// Apply auth + rate limit + large body parser to the AI analysis route
app.post("/api/analyze", verifyToken, aiLimiter, largeBodyParser, async (req, res) => {
  const { analysisType, diagnosticAnswers, dailyLog, image, bloodTarget, previousScores } = req.body;

  try {
    let jsonResult;
    if (analysisType === "skin" || analysisType === "hair") {
      const systemPrompt = ANALYSIS_SYSTEM;

      // Sanitize all user-controlled fields before embedding in prompt
      const sanitizedAnswers = Array.isArray(diagnosticAnswers)
        ? diagnosticAnswers.map(sanitizeForPrompt)
        : [];
      const sanitizedProducts = Array.isArray(dailyLog?.productsUsed)
        ? dailyLog.productsUsed.map(sanitizeForPrompt).join(", ")
        : "None";

      const userText = `Analysis Target: ${analysisType.toUpperCase()}\nUser diagnostic answers: ${JSON.stringify(sanitizedAnswers)}\nSleep: ${Number(dailyLog?.sleep) || 0}h, Stress: ${Number(dailyLog?.stress) || 0}/5, Water: ${Number(dailyLog?.water) || 0} glasses\nSkincare/Haircare products: ${sanitizedProducts}\n${previousScores ? `Previous Scores Context (Last Scan): Glow Score: ${Number(previousScores.glowScore) || 0}, Skin Score: ${Number(previousScores.skinScore) || 0}, Hair Score: ${Number(previousScores.hairScore) || 0}, Nutrition Score: ${Number(previousScores.nutritionScore) || 0}. Use this context to track progress and adjust the new scores dynamically.` : "This is their first scan. Establish a baseline score."}\nReturn the required JSON only.`;
      const images = [image].filter(Boolean);

      jsonResult = await callGemini(systemPrompt, userText, images);

      if (jsonResult.isValidImage === false) {
        return res.status(400).json({
          error: jsonResult.invalidImageError || "The uploaded image does not appear to be a human face or scalp. Please capture a clear, close-up photo."
        });
      }
    } else if (analysisType === "blood") {
      const systemPrompt = BLOOD_REPORT_SYSTEM;
      const sanitizedTarget = sanitizeForPrompt(bloodTarget || "SKIN");
      const userText = `Analysis Target: BLOOD REPORT ANALYSIS (Focusing on ${sanitizedTarget.toUpperCase()} health and nutrition insights)\nSleep: ${Number(dailyLog?.sleep) || 0}h, Stress: ${Number(dailyLog?.stress) || 0}/5, Water: ${Number(dailyLog?.water) || 0} glasses\n${previousScores ? `Previous Scores Context (Last Scan): Glow Score: ${Number(previousScores.glowScore) || 0}, Skin Score: ${Number(previousScores.skinScore) || 0}, Hair Score: ${Number(previousScores.hairScore) || 0}, Nutrition Score: ${Number(previousScores.nutritionScore) || 0}. Use this context to track progress and adjust the new scores dynamically.` : "This is their first scan. Establish a baseline score."}\nReturn the required JSON only.`;
      const files = [image].filter(Boolean);

      jsonResult = await callGemini(systemPrompt, userText, files);

      if (jsonResult.isValidReport === false) {
        return res.status(400).json({
          error: jsonResult.invalidReportError || "The uploaded file does not appear to be a valid medical blood report. Please upload a clear document or image containing blood test results."
        });
      }
    } else {
      return res.status(400).json({ error: "Invalid analysisType." });
    }

    res.json(jsonResult);
  } catch (error) {
    console.error("Analysis Endpoint Error occurred.");
    res.status(500).json({ error: "An internal error occurred during analysis. Please try again." });
  }
});

app.post("/api/nutrition-insights", verifyToken, aiLimiter, async (req, res) => {
  const { nutritionLog } = req.body;
  if (!nutritionLog || typeof nutritionLog !== "object" || Array.isArray(nutritionLog)) {
    return res.status(400).json({ error: "Valid nutritionLog object is required." });
  }

  try {
    const sanitizedLog = Object.fromEntries(
      ["breakfast", "lunch", "dinner", "snacks"].map((k) => [
        k,
        Array.isArray(nutritionLog[k]) ? nutritionLog[k].slice(0, 30).map(sanitizeForPrompt) : [],
      ]),
    );
    const userText = `Meal log: ${JSON.stringify(sanitizedLog)}`;
    const jsonResult = await callGemini(NUTRITION_SYSTEM, userText);
    res.json(jsonResult);
  } catch (error) {
    console.error("Nutrition Insights Endpoint Error occurred.");
    res.status(500).json({ error: "An internal error occurred during nutrition analysis. Please try again." });
  }
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "Glowtics AI Backend is running." });
});

// Bind to 127.0.0.1 by default (local only). In production, use a reverse proxy.
const HOST = process.env.HOST || "127.0.0.1";
app.listen(PORT, HOST, () => {
  console.log(`[Glowtics Server] Listening on ${HOST}:${PORT}`);
});
