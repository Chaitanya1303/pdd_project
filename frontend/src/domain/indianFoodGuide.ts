import { checkProductCompatibility } from "./rulesEngine";
import type { LabDocumentEntry, PhotoJournalEntry, WellnessProfile } from "./types";

export interface IndianFoodRemedy {
  id: string;
  targetArea: "Skin" | "Hair" | "Internal / Lab";
  problemTag: string;
  foodName: string;
  keyNutrients: string;
  whyItHelps: string;
  ingredients: string[];
  howToTake: string;
  matchKeywords: string[];
}

const INDIAN_REMEDY_CATALOG: IndianFoodRemedy[] = [
  {
    id: "ind-amla-collagen",
    targetArea: "Skin",
    problemTag: "Acne Marks, Dullness & Barrier Repair",
    foodName: "Fresh Amla (Indian Gooseberry) + Ginger + Tulsi Shot",
    keyNutrients: "Vitamin C, Polyphenols, Antioxidants",
    whyItHelps:
      "Supports natural collagen synthesis, calms oxidative skin stress, and boosts iron absorption for clearer skin tone.",
    ingredients: ["amla", "ginger", "tulsi", "black pepper"],
    howToTake: "1 small glass diluted in warm water mid-morning (never on an irritated stomach).",
    matchKeywords: ["acne", "congestion", "dull", "pigment", "dehydrat", "barrier", "sleep"],
  },
  {
    id: "ind-moong-lauki",
    targetArea: "Skin",
    problemTag: "Inflammatory Acne, Oiliness & Dehydration",
    foodName: "Moong Dal Chilla with Grated Lauki & Mint Chutney",
    keyNutrients: "Low-GI Plant Protein, Zinc, Electrolytes",
    whyItHelps:
      "Helps avoid glycemic insulin spikes that trigger excess sebum while lauki and mint provide cooling hydration.",
    ingredients: ["moong dal", "bottle gourd", "lauki", "mint", "coriander", "cumin"],
    howToTake: "Enjoy 1–2 warm chillas for breakfast or light dinner without heavy fried sides.",
    matchKeywords: ["acne", "oil", "breakout", "congestion", "dehydrat", "inflamm"],
  },
  {
    id: "ind-haldi-ginger-sabzi",
    targetArea: "Skin",
    problemTag: "Redness, Sensitivity & Inflammation",
    foodName: "Turmeric (Haldi) + Black Pepper + Bottle Gourd (Lauki) Sabzi",
    keyNutrients: "Curcumin, Piperine, Soothing Fiber",
    whyItHelps:
      "Curcumin with a pinch of black pepper supports calm inflammatory pathways and gentle gut-skin comfort.",
    ingredients: ["turmeric", "black pepper", "bottle gourd", "jeera", "olive oil"],
    howToTake: "Pair with soft jowar roti or warm khichdi for lunch or dinner.",
    matchKeywords: ["redness", "sensitiv", "inflamm", "dry", "flak"],
  },
  {
    id: "ind-ragi-flax",
    targetArea: "Hair",
    problemTag: "Hair Shedding, Thinning & Brittle Strands",
    foodName: "Warm Ragi (Finger Millet) + Roasted Flaxseed (Alsi) Malt",
    keyNutrients: "Plant Iron, Calcium, Methionine, ALA Omega-3",
    whyItHelps:
      "Nourishes hair follicle matrix cells with minerals and plant omega-3 fats to support strand strength and scalp moisture.",
    ingredients: ["ragi", "flaxseed", "alsi", "cardamom", "oats"],
    howToTake: "1 warm bowl at breakfast, 4–5 times a week.",
    matchKeywords: ["shed", "thin", "hair", "scalp", "dry", "brittle", "thyroid", "tpo"],
  },
  {
    id: "ind-palak-masoor",
    targetArea: "Hair",
    problemTag: "Follicle Nourishment & Iron-Linked Shedding",
    foodName: "Palak (Spinach) + Masoor Dal Khichdi with Lemon Squeeze",
    keyNutrients: "Folate, Non-Heme Iron, Vitamin C (Lemon), Protein",
    whyItHelps:
      "Vitamin C from fresh lemon significantly improves iron uptake from spinach and lentils for healthy follicle oxygen delivery.",
    ingredients: ["spinach", "palak", "masoor dal", "rice", "lemon", "jeera", "turmeric"],
    howToTake: "Squeeze fresh lemon right before eating for lunch; skip curry leaves if allergic.",
    matchKeywords: ["shed", "ferritin", "iron", "hair", "scalp", "dull", "fatigue"],
  },
  {
    id: "ind-methi-seeds-jowar",
    targetArea: "Internal / Lab",
    problemTag: "High Triglycerides / Lipid & Scalp Oil Balance",
    foodName: "Soaked Methi (Fenugreek) Seeds + Jowar Bhakri & Greens",
    keyNutrients: "Soluble Fiber (Galactomannan), Nicotinic Acid, Magnesium",
    whyItHelps:
      "Soluble fiber in methi and millets helps support healthier lipid metabolism while supplying B-complex cofactors for scalp health.",
    ingredients: ["methi", "fenugreek", "jowar", "spinach", "garlic"],
    howToTake: "1 tsp overnight-soaked methi seeds in the morning + jowar roti with greens at lunch.",
    matchKeywords: ["triglyceride", "cholesterol", "lipid", "sugar", "hba1c", "thyroid", "tpo", "oil"],
  },
  {
    id: "ind-kala-chana-pomegranate",
    targetArea: "Hair",
    problemTag: "Scalp Vitality & Protein-Mineral Boost",
    foodName: "Sprouted Kala Chana & Pomegranate Chaat",
    keyNutrients: "Zinc, Iron, Copper, Punicalagin Antioxidants",
    whyItHelps:
      "Provides bioavailable plant protein and trace minerals needed for keratin structure and micro-circulation.",
    ingredients: ["kala chana", "chickpeas", "pomegranate", "cucumber", "lemon", "coriander"],
    howToTake: "1 small bowl as an evening snack between 4–6 PM.",
    matchKeywords: ["hair", "scalp", "shed", "acne", "skin", "thyroid"],
  },
];

export function buildProblemTargetedIndianFoods(params: {
  profile: WellnessProfile;
  photos: PhotoJournalEntry[];
  labs: LabDocumentEntry[];
}): Array<IndianFoodRemedy & { matchedBecause: string }> {
  const { profile, photos, labs } = params;

  const signalParts: string[] = [
    ...profile.concerns.map((c) => c.replace(/_/g, " ")),
    ...photos
      .filter((p) => p.deletionStatus !== "deleted" && p.aiObservation)
      .map((p) => p.aiObservation || ""),
    ...labs.map((l) => `${l.analyte} ${l.value}`),
  ];
  const combinedText = signalParts.join(" ").toLowerCase();

  const filtered = INDIAN_REMEDY_CATALOG.filter((item) => {
    // Respect user's stated allergies (e.g. peanuts, curry leaves, dairy, etc.)
    const compat = checkProductCompatibility(item.ingredients, profile.allergies);
    if (compat.status === "possible_match") return false;
    return true;
  }).map((item) => {
    const hits = item.matchKeywords.filter((kw) => combinedText.includes(kw));
    const matchedBecause =
      hits.length > 0
        ? `Matched to your profile/analysis (${hits.slice(0, 3).join(", ")})`
        : `Supports ${item.problemTag.toLowerCase()}`;
    return {
      ...item,
      score: hits.length,
      matchedBecause,
    };
  });

  return filtered.sort((a, b) => b.score - a.score);
}
