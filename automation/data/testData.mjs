import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const FIXTURES_DIR = path.join(__dirname, "fixtures");

// Minimal valid 1x1 PNG bytes
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

// Minimal valid PDF bytes
const TINY_PDF_TEXT = `%PDF-1.1
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >> endobj
xref
0 4
0000000000 65535 f 
0000000010 00000 n 
0000000060 00000 n 
0000000117 00000 n 
trailer << /Size 4 /Root 1 0 R >>
startxref
190
%%EOF`;

export function ensureFixtures() {
  fs.mkdirSync(FIXTURES_DIR, { recursive: true });
  const skinPng = path.join(FIXTURES_DIR, "skin-sample.png");
  const hairPng = path.join(FIXTURES_DIR, "hair-sample.png");
  const bloodPdf = path.join(FIXTURES_DIR, "blood-report.pdf");
  const invalidTxt = path.join(FIXTURES_DIR, "invalid-file.txt");

  if (!fs.existsSync(skinPng)) fs.writeFileSync(skinPng, Buffer.from(TINY_PNG_BASE64, "base64"));
  if (!fs.existsSync(hairPng)) fs.writeFileSync(hairPng, Buffer.from(TINY_PNG_BASE64, "base64"));
  if (!fs.existsSync(bloodPdf)) fs.writeFileSync(bloodPdf, TINY_PDF_TEXT, "utf8");
  if (!fs.existsSync(invalidTxt)) fs.writeFileSync(invalidTxt, "not an image or pdf", "utf8");

  return { skinPng, hairPng, bloodPdf, invalidTxt };
}

export const TEST_DATA = {
  storageKey: "glowtics_web_v2",
  users: {
    primary: {
      name: "Chaitanya QA",
      email: "chaitanya.qa@glowtics.example.com",
      password: "Password@123",
    },
    secondary: {
      name: "Aarav Test",
      email: "aarav.test@glowtics.example.com",
      password: "SecurePass!99",
    },
  },
  invalidEmails: [
    "plainaddress",
    "@missinglocal.com",
    "missingdomain@",
    "bad space@test.com",
    "no-tld@domain",
  ],
  foods: {
    breakfast: ["Oatmeal & Berries", "Greek Yogurt", "Chia Smoothie", "Boiled Eggs", "Avocado Toast"],
    lunch: ["Quinoa Salad", "Grilled Paneer", "Dal & Brown Rice", "Chickpea Bowl", "Tofu Stir Fry"],
    dinner: ["Roasted Veggies", "Lentil Soup", "Grilled Salmon", "Steamed Broccoli", "Herb Millet"],
    snacks: ["Almonds", "Walnuts", "Green Tea", "Apple Slices", "Pumpkin Seeds"],
  },
  products: [
    "CeraVe Hydrating Cleanser",
    "Minimalist Niacinamide 10%",
    "La Roche-Posay Sunscreen SPF 50",
    "The Ordinary Hyaluronic Acid",
    "Neutrogena Hydro Boost Gel",
  ],
  viewports: [
    { name: "Mobile S", width: 375, height: 812 },
    { name: "Mobile L", width: 414, height: 896 },
    { name: "Tablet", width: 768, height: 1024 },
    { name: "Laptop", width: 1280, height: 800 },
    { name: "Desktop HD", width: 1440, height: 900 },
  ],
  seededAppData: {
    user: { name: "Chaitanya QA", memberSince: "December 2026", streak: 5 },
    analysisResults: {
      skinAnalysis: {
        glowScore: 86,
        skinScore: 84,
        hairScore: 82,
        nutritionScore: 88,
        dailySummary: "Strong skin barrier with mild afternoon dehydration.",
        rootCause: "Moderate water intake and occasional late sleep.",
        routineReminder: "Apply hyaluronic serum on damp skin before moisturizer.",
        dailyTip: "Aim for 8 glasses of water and SPF 50 every morning.",
        topIngredients: ["Niacinamide", "Hyaluronic Acid", "Ceramides"],
        avoidIngredients: ["Alcohol Denat", "Harsh Sulfates"],
        insights: [
          { icon: "droplets", title: "Hydration", value: "Good", colorDot: "teal" },
          { icon: "moon", title: "Sleep", value: "7.5 hrs", colorDot: "green" },
          { icon: "zap", title: "Stress", value: "Low", colorDot: "amber" },
        ],
      },
      hairAnalysis: null,
      lastAnalyzedAt: new Date().toISOString(),
      skinAnswers: ["Combination", "Mild dryness", "2", "Balanced", ["Dryness"]],
      hairAnswers: [],
    },
    nutritionLog: { breakfast: ["Oatmeal"], lunch: ["Quinoa Bowl"], dinner: ["Soup"], snacks: ["Almonds"] },
    nutritionInsights: null,
    reports: {
      glowScoreHistory: [{ score: 82, at: new Date(Date.now() - 86400000).toISOString() }, { score: 86, at: new Date().toISOString() }],
      triggerHistory: [],
      productLog: [],
      savedReports: [
        {
          id: "rep-seed-1",
          type: "skin",
          title: "Skin Care Baseline Report",
          date: new Date().toISOString(),
          result: { glowScore: 86, skinScore: 84, hairScore: 82, nutritionScore: 88, dailySummary: "Strong skin barrier." },
        },
      ],
    },
    products: ["Gentle Cleanser", "SPF 50 Sunscreen"],
    dailyLog: { sleep: 8, stress: 2, water: 7, food: [], productsUsed: ["Gentle Cleanser"] },
    activity: [{ icon: "zap", text: "Completed AI skin analysis", time: new Date().toISOString() }],
    achievements: ["First Scan", "Hydration Streak"],
    logDays: [new Date().toDateString()],
  },
};
