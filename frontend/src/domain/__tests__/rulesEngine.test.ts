import assert from "node:assert/strict";
import test from "node:test";
import { NUTRITION_CATALOG, ROUTINE_CATALOG } from "../catalog.ts";
import {
  addCalendarDays,
  analyzeSleepSymptomPattern,
  checkProductCompatibility,
  computeCoverageStats,
  computeRollingMean7Day,
  filterAndRankNutrition,
  filterAndRankRoutines,
  validateDailyCheckInInput,
  validateLabEntry,
  validateUploadFile,
} from "../rulesEngine.ts";
import type { DailyCheckIn, WellnessProfile } from "../types.ts";

const baseProfile: WellnessProfile = {
  name: "Test User",
  memberSince: "December 2026",
  goals: ["calm_breakouts"],
  concerns: ["acne_blemishes"],
  allergies: [],
  dietPreferences: [],
  consents: {
    photo_journal: false,
    ai_photo_review: false,
    lab_prototype: false,
    consentVersion: "2026-12-v1",
    updatedAt: null,
  },
  reminders: {
    dailyCheckInEnabled: false,
    checkInTime: "20:00",
    routineRemindersEnabled: false,
    streaksEnabled: false,
  },
};

test("validateDailyCheckInInput preserves omitted fields as null (never 0) and checks bounds", () => {
  const valid = validateDailyCheckInInput({
    localDate: "2026-12-15",
    sleepHours: "7.5",
    waterGlasses: "",
    stressLevel: null,
    symptomRating: "2",
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.sanitized?.sleepHours, 7.5);
  assert.equal(valid.sanitized?.waterGlasses, null);
  assert.equal(valid.sanitized?.stressLevel, null);
  assert.equal(valid.sanitized?.symptomRating, 2);

  const invalid = validateDailyCheckInInput({
    localDate: "2026-12-15",
    sleepHours: "28",
    symptomRating: "5",
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.sleepHours);
  assert.ok(invalid.errors.symptomRating);

  const empty = validateDailyCheckInInput({ localDate: "2026-12-15" });
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.form);
});

test("analyzeSleepSymptomPattern suppresses sparse or unbalanced data and never interpolates missing dates", () => {
  const sparse: DailyCheckIn[] = Array.from({ length: 10 }, (_, idx) => ({
    id: `c-${idx}`,
    localDate: addCalendarDays("2026-12-01", idx),
    sleepHours: idx % 2 === 0 ? 6 : 8,
    waterGlasses: null,
    stressLevel: null,
    symptomRating: idx % 2 === 0 ? 1 : 2,
    meals: [],
    productsUsed: [],
    notes: null,
    updatedAt: "2026-12-15T00:00:00Z",
  }));

  const resSparse = analyzeSleepSymptomPattern(sparse, "2026-12-15");
  assert.equal(resSparse.qualified, false);
  assert.equal(resSparse.message, "Not enough consistent data to identify a pattern.");
});

test("analyzeSleepSymptomPattern qualifies only with >=14 pairs, >=5 in each sleep group, and >=0.5 difference", () => {
  const checkIns: DailyCheckIn[] = [];
  const start = "2026-11-20";
  // Create 16 consecutive days -> 15 next-day pairs (8 short <7h followed by rating 2, 7 long >=7h followed by rating 1)
  for (let i = 0; i < 16; i++) {
    const date = addCalendarDays(start, i);
    const prevWasShort = i > 0 && (i - 1) < 8;
    checkIns.push({
      id: `d-${i}`,
      localDate: date,
      sleepHours: i < 8 ? 5.5 : 8.0,
      waterGlasses: null,
      stressLevel: null,
      symptomRating: i === 0 ? null : prevWasShort ? 2 : 1,
      meals: [],
      productsUsed: [],
      notes: null,
      updatedAt: "2026-12-15T00:00:00Z",
    });
  }

  const res = analyzeSleepSymptomPattern(checkIns, "2026-12-15");
  assert.equal(res.qualified, true);
  assert.equal(res.totalPairs, 15);
  assert.equal(res.shortSleepPairs, 8);
  assert.equal(res.longSleepPairs, 7);
  assert.equal(res.shortSleepAvgSymptom, 2);
  assert.equal(res.longSleepAvgSymptom, 1);
  assert.ok(res.message.includes("8 entries"));
  assert.ok(res.limitations.includes("does not prove"));

  // Check gap behavior: missing date breaks pair
  const withGap = checkIns.filter((c) => c.localDate !== addCalendarDays(start, 3));
  const resGap = analyzeSleepSymptomPattern(withGap, "2026-12-15");
  assert.equal(resGap.totalPairs, 13);
  assert.equal(resGap.qualified, false);
});

test("computeRollingMean7Day requires at least 4 recorded days", () => {
  const checkIns: DailyCheckIn[] = [
    {
      id: "1",
      localDate: "2026-12-10",
      sleepHours: 6,
      waterGlasses: null,
      stressLevel: null,
      symptomRating: 2,
      meals: [],
      productsUsed: [],
      notes: null,
      updatedAt: "",
    },
    {
      id: "2",
      localDate: "2026-12-11",
      sleepHours: 8,
      waterGlasses: null,
      stressLevel: null,
      symptomRating: 1,
      meals: [],
      productsUsed: [],
      notes: null,
      updatedAt: "",
    },
    {
      id: "3",
      localDate: "2026-12-12",
      sleepHours: 7,
      waterGlasses: null,
      stressLevel: null,
      symptomRating: 1,
      meals: [],
      productsUsed: [],
      notes: null,
      updatedAt: "",
    },
  ];
  const [meanTooFew] = computeRollingMean7Day(checkIns, "sleepHours", ["2026-12-12"]);
  assert.equal(meanTooFew, null);

  checkIns.push({
    id: "4",
    localDate: "2026-12-13",
    sleepHours: 7,
    waterGlasses: null,
    stressLevel: null,
    symptomRating: 0,
    meals: [],
    productsUsed: [],
    notes: null,
    updatedAt: "",
  });
  const [meanEnough] = computeRollingMean7Day(checkIns, "sleepHours", ["2026-12-13"]);
  assert.equal(meanEnough, 7);
});

test("computeCoverageStats ignores example entries", () => {
  const checkIns: DailyCheckIn[] = [
    {
      id: "ex",
      localDate: "2026-12-15",
      sleepHours: 7,
      waterGlasses: 6,
      stressLevel: 2,
      symptomRating: 1,
      meals: [],
      productsUsed: [],
      notes: null,
      isExample: true,
      updatedAt: "",
    },
  ];
  const cov = computeCoverageStats(checkIns, 28, "2026-12-15");
  assert.equal(cov.loggedInWindow, 0);
  assert.equal(cov.loggedThisWeek, 0);
});

test("checkProductCompatibility catches synonyms and never claims safety when unverified", () => {
  const match = checkProductCompatibility(["Aqua", "Parfum", "Glycerin"], ["Fragrance"]);
  assert.equal(match.status, "possible_match");
  assert.equal(match.matches[0].ingredient, "Parfum");
  assert.ok(match.message.includes("Possible match"));

  const unverifiedNoAllergies = checkProductCompatibility(["Aqua", "Glycerin"], []);
  assert.equal(unverifiedNoAllergies.status, "unverified");
  assert.ok(unverifiedNoAllergies.message.includes("not verified"));

  const unverifiedNoIngredients = checkProductCompatibility([], ["Fragrance"]);
  assert.equal(unverifiedNoIngredients.status, "unverified");
});

test("filterAndRankNutrition filters diet and allergen conflicts and discloses missing allergies", () => {
  const veganSoyFree = filterAndRankNutrition(NUTRITION_CATALOG, {
    ...baseProfile,
    dietPreferences: ["vegan"],
    allergies: ["soy"],
  });
  assert.ok(veganSoyFree.every((item) => item.dietTags.includes("vegan")));
  assert.ok(veganSoyFree.every((item) => !item.allergens.includes("soy")));

  const missingAllergy = filterAndRankNutrition(NUTRITION_CATALOG, baseProfile);
  assert.ok(missingAllergy.every((i) => i.cautionNote.includes("not verified")));

  const routinesNoSls = filterAndRankRoutines(ROUTINE_CATALOG, {
    ...baseProfile,
    allergies: ["sodium lauryl sulfate"],
  });
  assert.ok(routinesNoSls.every((r) => !r.avoidIngredients.includes("sls")));
});

test("validateUploadFile & validateLabEntry enforce file limits and exact decimals/units", () => {
  const badMime = validateUploadFile({
    dataUrl: "data:text/plain;base64,SGVsbG8=",
    kind: "photo",
  });
  assert.equal(badMime.valid, false);

  const labBad = validateLabEntry({ analyte: "Ferritin", value: "low", unit: "" });
  assert.equal(labBad.valid, false);
  assert.ok(labBad.errors.value);
  assert.ok(labBad.errors.unit);

  const labOk = validateLabEntry({
    analyte: "Ferritin",
    value: "24.5",
    unit: "ng/mL",
    reportDate: "2026-12-10",
  });
  assert.equal(labOk.valid, true);
});
