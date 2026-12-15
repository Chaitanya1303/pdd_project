import { checkProductCompatibility } from "./rulesEngine";
import type { ConcernId } from "./types";

export interface RecommendedProduct {
  id: string;
  category: "skin" | "hair";
  name: string;
  keyIngredients: string[];
  bestFor: string;
  searchQuery: string;
  keywords: string[];
  concerns: ConcernId[];
}

const PRODUCT_RECOMMENDATIONS: RecommendedProduct[] = [
  // Skin care
  {
    id: "skin-salicylic-cleanser",
    category: "skin",
    name: "Salicylic Acid 2% Gentle Gel Cleanser",
    keyIngredients: ["salicylic acid", "zinc pca", "panthenol"],
    bestFor: "Unclogs pores and helps calm inflammatory acne & congestion",
    searchQuery: "salicylic acid 2% gentle face cleanser fragrance free",
    keywords: ["acne", "congestion", "blemish", "pore", "breakout", "oily", "sebum"],
    concerns: ["acne_blemishes", "oiliness"],
  },
  {
    id: "skin-niacinamide-serum",
    category: "skin",
    name: "Niacinamide 5% + Zinc Clarifying Serum",
    keyIngredients: ["niacinamide", "zinc", "allantoin"],
    bestFor: "Balances excess oil and visibly calms redness & post-blemish marks",
    searchQuery: "niacinamide 5% zinc serum fragrance free",
    keywords: ["acne", "congestion", "redness", "oil", "pore", "inflammation", "spot"],
    concerns: ["acne_blemishes", "oiliness", "sensitivity_redness"],
  },
  {
    id: "skin-ceramide-moisturizer",
    category: "skin",
    name: "Ceramide + Hyaluronic Barrier Gel-Cream",
    keyIngredients: ["ceramides", "hyaluronic acid", "glycerin", "squalane"],
    bestFor: "Restores hydration for dehydrated or barrier-stressed skin without heaviness",
    searchQuery: "ceramide hyaluronic acid oil free moisturizer",
    keywords: ["dehydrat", "dry", "flak", "barrier", "tight", "sleep", "redness", "sensitiv"],
    concerns: ["dryness_flaking", "sensitivity_redness", "acne_blemishes"],
  },
  {
    id: "skin-matte-sunscreen",
    category: "skin",
    name: "Broad-Spectrum SPF 50 Non-Comedogenic Sunscreen",
    keyIngredients: ["zinc oxide", "niacinamide", "glycerin"],
    bestFor: "Daily UV protection without clogging pores or leaving white cast",
    searchQuery: "non comedogenic matte sunscreen spf 50 pa++++",
    keywords: ["acne", "spot", "pigment", "sun", "redness", "barrier", "dull"],
    concerns: ["acne_blemishes", "sensitivity_redness", "dryness_flaking"],
  },
  {
    id: "skin-centella-soothing",
    category: "skin",
    name: "Centella Asiatica (Cica) Calming Toner",
    keyIngredients: ["centella asiatica", "madecassoside", "panthenol"],
    bestFor: "Soothes visible redness, irritation, and reactive skin",
    searchQuery: "centella asiatica cica calming toner alcohol free",
    keywords: ["redness", "irritat", "sensitiv", "inflamm", "calm"],
    concerns: ["sensitivity_redness"],
  },

  // Hair & Scalp care
  {
    id: "hair-gentle-scalp-shampoo",
    category: "hair",
    name: "Sulfate-Free Gentle Scalp Cleansing Shampoo",
    keyIngredients: ["coco-glucoside", "panthenol", "aloe vera"],
    bestFor: "Cleanses scalp buildup gently without stripping natural moisture",
    searchQuery: "sulfate free gentle scalp shampoo fragrance free",
    keywords: ["scalp", "dry", "sensitiv", "buildup", "itch", "clean"],
    concerns: ["scalp_dryness", "hair_shedding"],
  },
  {
    id: "hair-anti-flake-shampoo",
    category: "hair",
    name: "Piroctone Olamine / Ketoconazole Scalp Care Shampoo",
    keyIngredients: ["piroctone olamine", "salicylic acid", "zinc pyrithione"],
    bestFor: "Targets visible flaking, dandruff, and itchy scalp",
    searchQuery: "piroctone olamine ketoconazole anti dandruff scalp shampoo",
    keywords: ["flak", "dandruff", "itch", "seborrh", "buildup", "oil"],
    concerns: ["scalp_dryness"],
  },
  {
    id: "hair-peptide-rosemary-tonic",
    category: "hair",
    name: "Rosemary + Redensyl Peptide Scalp Serum",
    keyIngredients: ["rosemary extract", "redensyl", "biotin", "caffeine"],
    bestFor: "Supports scalp circulation and fuller-looking hair density",
    searchQuery: "rosemary redensyl peptide hair growth scalp serum",
    keywords: ["shed", "thin", "density", "fall", "root", "weak", "volume"],
    concerns: ["hair_shedding"],
  },
  {
    id: "hair-hydrating-conditioner",
    category: "hair",
    name: "Ceramide + Argan Lightweight Hair Conditioner",
    keyIngredients: ["ceramides", "argan oil", "hydrolyzed keratin"],
    bestFor: "Reduces breakage, frizz, and dryness along hair lengths",
    searchQuery: "ceramide lightweight anti breakage hair conditioner",
    keywords: ["dry", "frizz", "break", "split", "rough", "dull"],
    concerns: ["scalp_dryness", "hair_shedding"],
  },
];

export function getAmazonSearchUrl(query: string): string {
  return `https://www.amazon.in/s?k=${encodeURIComponent(query)}`;
}

export function getFlipkartSearchUrl(query: string): string {
  return `https://www.flipkart.com/search?q=${encodeURIComponent(query)}`;
}

export function recommendProductsForAnalysis(params: {
  category: "skin" | "hair";
  observationText: string;
  concerns: ConcernId[];
  allergies: string[];
  profileContextText?: string;
  limit?: number;
}): Array<RecommendedProduct & { matchedReason: string; allergyWarning: string | null }> {
  const { category, observationText, concerns, allergies, profileContextText = "", limit = 4 } = params;
  const lowerObs = `${observationText} ${profileContextText}`.toLowerCase();

  const scored = PRODUCT_RECOMMENDATIONS.filter((p) => p.category === category).map((product) => {
    const obsMatches = product.keywords.filter((kw) => lowerObs.includes(kw));
    const concernMatches = product.concerns.filter((c) => concerns.includes(c));
    const score = obsMatches.length * 3 + concernMatches.length * 2;

    const compat = checkProductCompatibility(product.keyIngredients, allergies);
    const allergyWarning =
      compat.status === "possible_match"
        ? `Check label: possible match for ${compat.matches.map((m) => m.matchedAllergy).join(", ")}`
        : null;

    const matchedReason =
      obsMatches.length > 0
        ? `Matched to your analysis (${obsMatches.slice(0, 2).join(", ")})`
        : concernMatches.length > 0
        ? "Matched to your configured focus"
        : product.bestFor;

    return {
      ...product,
      score,
      matchedReason,
      allergyWarning,
    };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
