import type {
  CompatibilityResult,
  DailyCheckIn,
  LabDocumentEntry,
  NutritionCatalogItem,
  PatternObservation,
  RoutineCatalogItem,
  WellnessProfile,
} from "./types";

export const RULE_VERSION = "1.0.0";
export const CONSENT_VERSION = "2026-12-v1";

export function formatLocalDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addCalendarDays(localDate: string, deltaDays: number): string {
  const [y, m, d] = localDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export interface CheckInInput {
  localDate: string;
  sleepHours?: string | number | null;
  waterGlasses?: string | number | null;
  stressLevel?: string | number | null;
  symptomRating?: string | number | null;
  meals?: string[];
  productsUsed?: string[];
  notes?: string | null;
}

export interface CheckInValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  sanitized: Omit<DailyCheckIn, "id" | "updatedAt"> | null;
}

function parseOptionalNumber(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "string" && raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : NaN;
}

/**
 * Validates daily check-in fields and keeps omitted values as null (never 0).
 */
export function validateDailyCheckInInput(input: CheckInInput): CheckInValidationResult {
  const errors: Record<string, string> = {};

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.localDate || "")) {
    errors.localDate = "Enter a valid date (YYYY-MM-DD).";
  }

  const sleep = parseOptionalNumber(input.sleepHours);
  if (Number.isNaN(sleep) || (sleep !== null && (sleep < 0 || sleep > 24))) {
    errors.sleepHours = "Sleep hours must be between 0 and 24, or left blank.";
  }

  const water = parseOptionalNumber(input.waterGlasses);
  if (
    Number.isNaN(water) ||
    (water !== null && (!Number.isInteger(water) || water < 0 || water > 30))
  ) {
    errors.waterGlasses = "Water glasses must be a whole number from 0 to 30, or left blank.";
  }

  const stress = parseOptionalNumber(input.stressLevel);
  if (
    Number.isNaN(stress) ||
    (stress !== null && (!Number.isInteger(stress) || stress < 1 || stress > 5))
  ) {
    errors.stressLevel = "Stress level must be from 1 to 5, or left blank.";
  }

  const symptom = parseOptionalNumber(input.symptomRating);
  if (
    Number.isNaN(symptom) ||
    (symptom !== null && (!Number.isInteger(symptom) || symptom < 0 || symptom > 3))
  ) {
    errors.symptomRating = "Symptom rating must be from 0 to 3, or left blank.";
  }

  const hasAnyField =
    sleep !== null ||
    water !== null ||
    stress !== null ||
    symptom !== null ||
    (input.meals && input.meals.length > 0) ||
    (input.productsUsed && input.productsUsed.length > 0) ||
    Boolean(input.notes && input.notes.trim().length > 0);

  if (!hasAnyField) {
    errors.form = "Enter at least one field before saving a check-in.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, sanitized: null };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      localDate: input.localDate,
      sleepHours: sleep !== null ? Math.round(sleep * 100) / 100 : null,
      waterGlasses: water,
      stressLevel: stress,
      symptomRating: symptom,
      meals: (input.meals || []).map((m) => m.trim()).filter(Boolean).slice(0, 30),
      productsUsed: (input.productsUsed || []).map((p) => p.trim()).filter(Boolean).slice(0, 30),
      notes: input.notes && input.notes.trim() ? input.notes.trim().slice(0, 1000) : null,
    },
  };
}

/**
 * Section 5A illustrative rule:
 * - Last 28 calendar days (excluding example rows)
 * - Pair each recorded symptom_rating (0-3) with previous calendar day's sleep_hours
 * - Skip missing dates; never interpolate
 * - Require >= 14 valid next-day pairs, >= 5 with sleep < 7h and >= 5 with sleep >= 7h
 * - Emit observation only if |avgShort - avgLong| >= 0.5
 */
export function analyzeSleepSymptomPattern(
  checkIns: DailyCheckIn[],
  referenceDate: string = formatLocalDate()
): PatternObservation {
  const realCheckIns = checkIns.filter((c) => !c.isExample);
  const windowStart = addCalendarDays(referenceDate, -27);
  const prevDayStart = addCalendarDays(windowStart, -1);

  const byDate = new Map<string, DailyCheckIn>();
  for (const c of realCheckIns) {
    if (c.localDate >= prevDayStart && c.localDate <= referenceDate) {
      byDate.set(c.localDate, c);
    }
  }

  const shortSleepSymptoms: number[] = [];
  const longSleepSymptoms: number[] = [];
  const pairedDates: string[] = [];

  for (let offset = 0; offset < 28; offset++) {
    const day = addCalendarDays(windowStart, offset);
    const prevDay = addCalendarDays(day, -1);
    const todayRec = byDate.get(day);
    const prevRec = byDate.get(prevDay);

    if (
      todayRec &&
      prevRec &&
      todayRec.symptomRating !== null &&
      prevRec.sleepHours !== null
    ) {
      pairedDates.push(day);
      if (prevRec.sleepHours < 7) {
        shortSleepSymptoms.push(todayRec.symptomRating);
      } else {
        longSleepSymptoms.push(todayRec.symptomRating);
      }
    }
  }

  const totalPairs = pairedDates.length;
  const shortCount = shortSleepSymptoms.length;
  const longCount = longSleepSymptoms.length;
  const dateRange =
    pairedDates.length > 0
      ? { start: pairedDates[0], end: pairedDates[pairedDates.length - 1] }
      : null;

  const limitations =
    "This observation reflects recorded next-day pairs only. It does not prove sleep caused your symptoms; stress, products, meals, and natural variation also matter.";

  if (totalPairs < 14 || shortCount < 5 || longCount < 5) {
    return {
      ruleVersion: RULE_VERSION,
      insightKey: "sleep_symptom_28d",
      qualified: false,
      title: "Sleep & next-day symptom check",
      message: "Not enough consistent data to identify a pattern.",
      reason: `Needs at least 14 valid next-day pairs in the last 28 days with at least 5 under 7h and 5 at or above 7h (currently ${totalPairs} pairs: ${shortCount} <7h, ${longCount} >=7h).`,
      limitations,
      dateRange,
      totalPairs,
      shortSleepPairs: shortCount,
      longSleepPairs: longCount,
      shortSleepAvgSymptom: null,
      longSleepAvgSymptom: null,
      difference: null,
    };
  }

  const avgShort =
    shortSleepSymptoms.reduce((acc, v) => acc + v, 0) / shortSleepSymptoms.length;
  const avgLong =
    longSleepSymptoms.reduce((acc, v) => acc + v, 0) / longSleepSymptoms.length;
  const roundedShort = Math.round(avgShort * 10) / 10;
  const roundedLong = Math.round(avgLong * 10) / 10;
  const diff = Math.round(Math.abs(avgShort - avgLong) * 100) / 100;

  if (diff < 0.5) {
    return {
      ruleVersion: RULE_VERSION,
      insightKey: "sleep_symptom_28d",
      qualified: false,
      title: "Sleep & next-day symptom check",
      message: "Not enough consistent data to identify a pattern.",
      reason: `Across ${totalPairs} paired days (${shortCount} <7h averaging ${roundedShort}, ${longCount} >=7h averaging ${roundedLong}), the difference (${diff.toFixed(1)} on the 0-3 scale) is below the 0.5 threshold.`,
      limitations,
      dateRange,
      totalPairs,
      shortSleepPairs: shortCount,
      longSleepPairs: longCount,
      shortSleepAvgSymptom: roundedShort,
      longSleepAvgSymptom: roundedLong,
      difference: diff,
    };
  }

  return {
    ruleVersion: RULE_VERSION,
    insightKey: "sleep_symptom_28d",
    qualified: true,
    title: "Sleep & next-day symptom observation",
    message: `During the last 28 days (${dateRange?.start} to ${dateRange?.end}), your next-day symptom rating averaged ${roundedShort} after shorter-sleep days under 7h (${shortCount} entries) and ${roundedLong} after other days (${longCount} entries).`,
    reason: `Met threshold: ${totalPairs} paired days (${shortCount} <7h, ${longCount} >=7h) with a ${diff.toFixed(1)}-point difference on the 0-3 scale.`,
    limitations,
    dateRange,
    totalPairs,
    shortSleepPairs: shortCount,
    longSleepPairs: longCount,
    shortSleepAvgSymptom: roundedShort,
    longSleepAvgSymptom: roundedLong,
    difference: diff,
  };
}

/**
 * Computes 7-day rolling mean for a numeric check-in metric; returns null if < 4 recorded days.
 */
export function computeRollingMean7Day(
  checkIns: DailyCheckIn[],
  metric: "sleepHours" | "waterGlasses" | "stressLevel" | "symptomRating",
  targetDates: string[]
): Array<number | null> {
  const realMap = new Map<string, DailyCheckIn>();
  for (const c of checkIns) {
    if (!c.isExample) realMap.set(c.localDate, c);
  }

  return targetDates.map((date) => {
    const vals: number[] = [];
    for (let offset = -6; offset <= 0; offset++) {
      const d = addCalendarDays(date, offset);
      const v = realMap.get(d)?.[metric];
      if (typeof v === "number") {
        vals.push(v);
      }
    }
    if (vals.length < 4) return null;
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    return Math.round(mean * 10) / 10;
  });
}

export function computeCoverageStats(
  checkIns: DailyCheckIn[],
  windowDays = 28,
  referenceDate: string = formatLocalDate()
): { loggedInWindow: number; loggedThisWeek: number; windowDays: number } {
  const real = checkIns.filter((c) => !c.isExample);
  const windowStart = addCalendarDays(referenceDate, -(windowDays - 1));
  const weekStart = addCalendarDays(referenceDate, -6);

  const windowSet = new Set<string>();
  const weekSet = new Set<string>();

  for (const c of real) {
    if (c.localDate >= windowStart && c.localDate <= referenceDate) {
      windowSet.add(c.localDate);
    }
    if (c.localDate >= weekStart && c.localDate <= referenceDate) {
      weekSet.add(c.localDate);
    }
  }

  return {
    loggedInWindow: windowSet.size,
    loggedThisWeek: weekSet.size,
    windowDays,
  };
}

// ─── CURATED INGREDIENT & ALLERGY SYNONYM DICTIONARY (Section 5C) ─────────────

const INGREDIENT_SYNONYMS: Record<string, string[]> = {
  fragrance: ["fragrance", "parfum", "perfume", "aroma", "linalool", "limonene", "citronellol", "geraniol"],
  sls: ["sls", "sodium lauryl sulfate", "sodium laureth sulfate", "sles"],
  salicylic_acid: ["salicylic acid", "bha", "beta hydroxy acid", "willow bark"],
  retinol: ["retinol", "retinoid", "retinaldehyde", "vitamin a", "adapalene"],
  niacinamide: ["niacinamide", "nicotinamide", "vitamin b3"],
  lanolin: ["lanolin", "wool wax", "wool alcohol", "lanolin alcohol"],
  coconut: ["coconut", "coconut oil", "cocos nucifera", "cocamidopropyl"],
  peanut: ["peanut", "peanuts", "arachis hypogaea"],
  tree_nuts: ["almond", "prunus amygdalus", "walnut", "cashew", "hazelnut", "shea nut", "tree nut", "nuts"],
  dairy: ["dairy", "milk", "lactose", "whey", "casein", "yogurt", "butter", "cheese"],
  gluten: ["gluten", "wheat", "triticum", "barley", "rye", "oats"],
  soy: ["soy", "soya", "glycine soja", "soybean", "tofu", "soy sauce"],
  sesame: ["sesame", "tahini", "sesamum indicum"],
  fish: ["fish", "salmon", "tuna", "cod", "marine collagen"],
  egg: ["egg", "eggs", "ovalbumin"],
};

function normalizeTerm(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function resolveCanonicalTerms(raw: string): string[] {
  const norm = normalizeTerm(raw);
  if (!norm) return [];
  const matches: string[] = [];
  for (const [canonical, synonyms] of Object.entries(INGREDIENT_SYNONYMS)) {
    if (synonyms.some((syn) => norm === syn || norm.split(" ").includes(syn) || norm.includes(syn))) {
      matches.push(canonical);
    }
  }
  return matches.length > 0 ? matches : [norm];
}

export function checkProductCompatibility(
  ingredientList: string[],
  userAllergies: string[]
): CompatibilityResult {
  const cleanIngredients = ingredientList.map((i) => i.trim()).filter(Boolean);
  const cleanAllergies = userAllergies.map((a) => a.trim()).filter(Boolean);

  if (cleanAllergies.length === 0 || cleanIngredients.length === 0) {
    return {
      status: "unverified",
      matches: [],
      message: "Ingredients or allergies not verified — patch-test and check the full product label.",
    };
  }

  const allergyCanonicals = cleanAllergies.map((a) => ({
    raw: a,
    canonicals: resolveCanonicalTerms(a),
  }));

  const matches: CompatibilityResult["matches"] = [];
  for (const ing of cleanIngredients) {
    const ingCanonicals = resolveCanonicalTerms(ing);
    for (const allergy of allergyCanonicals) {
      const overlap = ingCanonicals.find((c) => allergy.canonicals.includes(c));
      if (overlap) {
        matches.push({
          ingredient: ing,
          matchedAllergy: allergy.raw,
          canonicalTerm: overlap,
        });
      }
    }
  }

  if (matches.length > 0) {
    return {
      status: "possible_match",
      matches,
      message: `Possible match — check the label (${matches.map((m) => `${m.ingredient} ↔ ${m.matchedAllergy}`).join(", ")}).`,
    };
  }

  return {
    status: "unverified",
    matches: [],
    message:
      "No known match in entered ingredients, but unknown aliases or incomplete labels do not confirm safety.",
  };
}

export interface RankedRoutineItem extends RoutineCatalogItem {
  reason: string;
  safetyNote: string;
}

export function filterAndRankRoutines(
  catalog: RoutineCatalogItem[],
  profile: WellnessProfile
): RankedRoutineItem[] {
  const allergyCanonicals = new Set(profile.allergies.flatMap(resolveCanonicalTerms));

  return catalog
    .filter((item) => {
      if (allergyCanonicals.size === 0) return true;
      return !item.avoidIngredients.some((ing) =>
        resolveCanonicalTerms(ing).some((c) => allergyCanonicals.has(c))
      );
    })
    .map((item) => {
      const goalOverlap = item.goals.filter((g) => profile.goals.includes(g));
      const concernOverlap = item.concerns.filter((c) => profile.concerns.includes(c));
      const score = goalOverlap.length * 2 + concernOverlap.length;

      let reason = "Starter low-risk daily step";
      if (goalOverlap.length > 0) {
        reason = `Matches your "${goalOverlap[0].replace(/_/g, " ")}" goal`;
      } else if (concernOverlap.length > 0) {
        reason = `Matches your "${concernOverlap[0].replace(/_/g, " ")}" preference`;
      }

      const safetyNote =
        profile.allergies.length > 0
          ? "Filtered for your stated allergies; still check exact product labels."
          : "Allergies not set — check product ingredients before use.";

      return { item, score, reason, safetyNote };
    })
    .sort((a, b) => b.score - a.score)
    .map((entry) => ({
      ...entry.item,
      reason: entry.reason,
      safetyNote: entry.safetyNote,
    }));
}

export interface RankedNutritionItem extends NutritionCatalogItem {
  reason: string;
  cautionNote: string;
}

export function filterAndRankNutrition(
  catalog: NutritionCatalogItem[],
  profile: WellnessProfile
): RankedNutritionItem[] {
  const allergyCanonicals = new Set(profile.allergies.flatMap(resolveCanonicalTerms));

  return catalog
    .filter((item) => {
      // Remove explicit diet conflicts
      for (const diet of profile.dietPreferences) {
        if (!item.dietTags.includes(diet)) {
          return false;
        }
      }
      // Remove explicit allergen conflicts
      if (allergyCanonicals.size > 0) {
        const conflict = [...item.allergens, ...item.ingredients].some((ing) =>
          resolveCanonicalTerms(ing).some((c) => allergyCanonicals.has(c))
        );
        if (conflict) return false;
      }
      return true;
    })
    .map((item) => {
      const goalOverlap = item.goals.filter((g) => profile.goals.includes(g));
      const score = goalOverlap.length * 2 + profile.dietPreferences.length;

      let reason = "Balanced whole-food meal idea";
      if (profile.dietPreferences.length > 0) {
        reason = `Matches your ${profile.dietPreferences[0].replace(/_/g, " ")} preference`;
      } else if (goalOverlap.length > 0) {
        reason = `Supports your ${goalOverlap[0].replace(/_/g, " ")} goal`;
      }

      const cautionNote =
        profile.allergies.length > 0
          ? "Filtered for stated allergies — check packaged ingredient labels."
          : "Ingredients or allergies not verified — review ingredients if you have food sensitivities.";

      return { item, score, reason, cautionNote };
    })
    .sort((a, b) => b.score - a.score)
    .map((entry) => ({
      ...entry.item,
      reason: entry.reason,
      cautionNote: entry.cautionNote,
    }));
}

export function validateUploadFile(params: {
  dataUrl: string;
  kind: "photo" | "lab";
}): { valid: boolean; error?: string; mimeType?: string; approxBytes?: number } {
  const match = params.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    return { valid: false, error: "Unsupported file format. Please choose a valid file." };
  }
  const mimeType = match[1].toLowerCase();
  const base64Body = match[2];
  const approxBytes = Math.floor((base64Body.length * 3) / 4);

  if (params.kind === "photo") {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(mimeType)) {
      return { valid: false, error: "Photos must be JPEG, PNG, or WebP." };
    }
    if (approxBytes > 5 * 1024 * 1024) {
      return { valid: false, error: "Photo exceeds 5 MB limit. Choose a smaller image." };
    }
    if (approxBytes < 1024) {
      return { valid: false, error: "Image appears too small or empty. Retake with clear lighting." };
    }
    return { valid: true, mimeType, approxBytes };
  }

  const allowedLab = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
  if (!allowedLab.includes(mimeType)) {
    return { valid: false, error: "Lab files must be PDF, JPEG, PNG, or WebP." };
  }
  if (approxBytes > 10 * 1024 * 1024) {
    return { valid: false, error: "Document exceeds 10 MB limit." };
  }
  return { valid: true, mimeType, approxBytes };
}

export function validateLabEntry(entry: Partial<LabDocumentEntry>): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  if (!entry.analyte || !entry.analyte.trim()) {
    errors.analyte = "Analyte name is required.";
  }
  const val = (entry.value || "").trim();
  if (!val || !/^\d+(\.\d+)?$/.test(val)) {
    errors.value = "Enter exact numeric/decimal value (e.g., 12.4) as printed.";
  }
  if (!entry.unit || !entry.unit.trim()) {
    errors.unit = "Unit as printed (e.g., ng/mL, g/dL) is required.";
  }
  if (entry.reportDate && !/^\d{4}-\d{2}-\d{2}$/.test(entry.reportDate)) {
    errors.reportDate = "Report date must be YYYY-MM-DD.";
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
