export type GoalId =
  | "calm_breakouts"
  | "barrier_hydration"
  | "scalp_comfort"
  | "balanced_habits";

export type ConcernId =
  | "acne_blemishes"
  | "dryness_flaking"
  | "oiliness"
  | "sensitivity_redness"
  | "scalp_dryness"
  | "hair_shedding";

export type DietPreferenceId =
  | "vegetarian"
  | "vegan"
  | "dairy_free"
  | "gluten_free"
  | "nut_free";

export type ConsentPurpose = "photo_journal" | "ai_photo_review" | "lab_prototype";

export interface ConsentState {
  photo_journal: boolean;
  ai_photo_review: boolean;
  lab_prototype: boolean;
  consentVersion: string;
  updatedAt: string | null;
}

export interface ReminderSettings {
  dailyCheckInEnabled: boolean;
  checkInTime: string;
  routineRemindersEnabled: boolean;
  streaksEnabled: boolean;
}

export interface WellnessProfile {
  name: string;
  memberSince: string;
  age?: number | null;
  biologicalSex?: "female" | "male" | "other" | "prefer_not_to_say" | "";
  skinType?: "oily" | "dry" | "combination" | "normal" | "sensitive" | "";
  scalpType?: "oily" | "dry" | "balanced" | "flaky_sensitive" | "";
  hairTexture?: "straight" | "wavy" | "curly" | "coily" | "";
  healthConditions?: string[];
  medications?: string;
  currentProductsNote?: string;
  sunExposure?: "low" | "moderate" | "high" | "";
  profileSetupCompleted?: boolean;
  goals: GoalId[];
  concerns: ConcernId[];
  allergies: string[];
  dietPreferences: DietPreferenceId[];
  consents: ConsentState;
  reminders: ReminderSettings;
}

export interface DailyCheckIn {
  id: string;
  localDate: string; // YYYY-MM-DD
  sleepHours: number | null;
  waterGlasses: number | null;
  stressLevel: number | null; // 1..5
  symptomRating: number | null; // 0..3
  meals: string[];
  productsUsed: string[];
  notes: string | null;
  isExample?: boolean;
  updatedAt: string;
}

export interface RoutineCatalogItem {
  id: string;
  title: string;
  schedule: "morning" | "evening" | "daily";
  duration: string;
  goals: GoalId[];
  concerns: ConcernId[];
  avoidIngredients: string[];
  evidenceSource: string;
  steps: string[];
}

export interface RoutineCompletion {
  id: string;
  catalogItemId: string;
  localDate: string;
  schedule: "morning" | "evening" | "daily";
  status: "done" | "skipped";
  completedAt: string;
}

export interface NutritionCatalogItem {
  id: string;
  title: string;
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  prepTime: string;
  goals: GoalId[];
  dietTags: DietPreferenceId[];
  allergens: string[];
  ingredients: string[];
  substitution: string;
  evidenceSource: string;
}

export interface PhotoJournalEntry {
  id: string;
  category: "skin" | "hair";
  privateStorageKey: string;
  previewDataUrl?: string;
  consentVersion: string;
  qualityNote: string;
  capturedAt: string;
  deletionStatus: "active" | "deleted";
  aiObservation?: string | null;
}

export type ReactionType =
  | "none"
  | "mild_irritation"
  | "redness"
  | "breakout"
  | "itching"
  | "other";

export interface ProductEntry {
  id: string;
  name: string;
  ingredientList: string[];
  source: string;
  usedAt: string | null;
  reaction: ReactionType | null;
  notes: string | null;
  createdAt: string;
}

export interface LabDocumentEntry {
  id: string;
  reportDate: string | null;
  analyte: string;
  value: string;
  unit: string;
  printedRange: string;
  verified: boolean;
  ocrUncertain: boolean;
  createdAt: string;
}

export interface PatternObservation {
  ruleVersion: string;
  insightKey: string;
  qualified: boolean;
  title: string;
  message: string;
  reason: string;
  limitations: string;
  dateRange: { start: string; end: string } | null;
  totalPairs: number;
  shortSleepPairs: number;
  longSleepPairs: number;
  shortSleepAvgSymptom: number | null;
  longSleepAvgSymptom: number | null;
  difference: number | null;
}

export interface CompatibilityResult {
  status: "possible_match" | "unverified";
  matches: Array<{ ingredient: string; matchedAllergy: string; canonicalTerm: string }>;
  message: string;
}

export interface BlueprintAppData {
  profile: WellnessProfile;
  checkIns: DailyCheckIn[];
  routineCompletions: RoutineCompletion[];
  photoJournal: PhotoJournalEntry[];
  products: ProductEntry[];
  labDocuments: LabDocumentEntry[];
  dismissedInsights: Record<string, string>; // insightKey -> dismissedAt ISO
}
