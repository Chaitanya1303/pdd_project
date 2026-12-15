import type { LabDocumentEntry } from "./types";

export interface BiomarkerSkinHairInsight {
  id: string;
  analyte: string;
  valueText: string;
  printedRange: string;
  rangeStatus: "outside_printed" | "within_printed" | "review_with_clinician";
  rangeStatusLabel: string;
  internalCause: string;
  skinImpact: string;
  hairImpact: string;
}

function parseFirstNumber(raw: string): number | null {
  const m = raw.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}

function evaluateAgainstPrintedRange(
  valueStr: string,
  printedRange: string,
): { status: BiomarkerSkinHairInsight["rangeStatus"]; label: string } {
  const val = parseFirstNumber(valueStr);
  if (val === null || !printedRange.trim()) {
    return { status: "review_with_clinician", label: "Compare with lab range" };
  }

  // Match "Normal < 150", "Desirable: <200", "Upto 34", "< 150"
  const normalLt = printedRange.match(/(?:normal|desirable|upto|up to)?\s*[:<≤]\s*<\s*(\d+(?:\.\d+)?)|(?:upto|up to)\s*(\d+(?:\.\d+)?)/i);
  if (normalLt) {
    const upper = Number(normalLt[1] || normalLt[2]);
    if (!Number.isNaN(upper)) {
      return val <= upper
        ? { status: "within_printed", label: `Within printed limit (${upper})` }
        : { status: "outside_printed", label: `Above printed normal (${upper})` };
    }
  }

  // Match simple "12 - 150" or "30-100"
  const band = printedRange.match(/(\d+(?:\.\d+)?)\s*[-–to]+\s*(\d+(?:\.\d+)?)/i);
  if (band && !/borderline|high/i.test(printedRange)) {
    const low = Number(band[1]);
    const high = Number(band[2]);
    if (!Number.isNaN(low) && !Number.isNaN(high) && low <= high) {
      if (val < low) return { status: "outside_printed", label: `Below printed range (${low}–${high})` };
      if (val > high) return { status: "outside_printed", label: `Above printed range (${low}–${high})` };
      return { status: "within_printed", label: `Within printed range (${low}–${high})` };
    }
  }

  return { status: "review_with_clinician", label: "Review with printed range" };
}

export function buildBiomarkerSkinHairInsights(
  labs: LabDocumentEntry[],
): BiomarkerSkinHairInsight[] {
  return labs.map((doc) => {
    const lower = doc.analyte.toLowerCase();
    const { status, label } = evaluateAgainstPrintedRange(doc.value, doc.printedRange);
    const valueText = `${doc.value} ${doc.unit}`.trim();

    if (lower.includes("triglyceride") || lower.includes("cholesterol") || lower.includes("ldl") || lower.includes("hdl") || lower.includes("lipid")) {
      return {
        id: doc.id,
        analyte: doc.analyte,
        valueText,
        printedRange: doc.printedRange,
        rangeStatus: status,
        rangeStatusLabel: label,
        internalCause:
          "Blood lipids reflect systemic lipid metabolism and oxidative balance. Elevated triglycerides or lipid shifts can influence inflammatory signaling and sebum composition.",
        skinImpact:
          "Skin care: Can correlate with excess sebum, clogged pores, or inflammatory breakouts. Favor gentle non-comedogenic cleansers, niacinamide, and lightweight hydration.",
        hairImpact:
          "Hair care: Lipid imbalance and microvascular stress may affect scalp oiliness and follicle nourishment. Use a mild scalp-cleansing wash and balanced whole-food fiber/omega-3 meals.",
      };
    }

    if (lower.includes("thyroid") || lower.includes("tpo") || lower.includes("tsh") || lower.includes("t3") || lower.includes("t4")) {
      return {
        id: doc.id,
        analyte: doc.analyte,
        valueText,
        printedRange: doc.printedRange,
        rangeStatus: status,
        rangeStatusLabel: label,
        internalCause:
          "Thyroid hormones and thyroid antibodies help regulate cellular turnover, metabolic rate, and the hair follicle growth (anagen) vs resting (telogen) cycle.",
        skinImpact:
          "Skin care: Thyroid shifts can slow skin barrier renewal, leading to dryness, flaking, or sensitivity. Support with ceramide moisturizers and avoid harsh stripping acids.",
        hairImpact:
          "Hair care: Thyroid pathways strongly influence diffuse hair shedding and strand brittleness. Minimize heat/tight tension and discuss thyroid trends with a clinician.",
      };
    }

    if (lower.includes("ferritin") || lower.includes("iron") || lower.includes("hemoglobin") || lower.includes("hb")) {
      return {
        id: doc.id,
        analyte: doc.analyte,
        valueText,
        printedRange: doc.printedRange,
        rangeStatus: status,
        rangeStatusLabel: label,
        internalCause:
          "Iron and ferritin support oxygen transport and mitochondrial energy in rapidly dividing hair matrix cells and skin repair tissue.",
        skinImpact:
          "Skin care: Low iron stores can contribute to dullness, slower blemish mark recovery, and dark under-eye appearance. Prioritize barrier hydration and gentle sun protection.",
        hairImpact:
          "Hair care: Suboptimal ferritin is a well-known internal factor linked with telogen hair shedding and reduced density. Pair gentle scalp care with clinician-guided nutrition.",
      };
    }

    if (lower.includes("vitamin d") || lower.includes("25-oh") || lower.includes("vit d")) {
      return {
        id: doc.id,
        analyte: doc.analyte,
        valueText,
        printedRange: doc.printedRange,
        rangeStatus: status,
        rangeStatusLabel: label,
        internalCause:
          "Vitamin D receptors regulate skin barrier immunity, calm inflammatory cytokines, and signal new hair follicle cycling.",
        skinImpact:
          "Skin care: Low vitamin D can coincide with reactive, dry, or flare-prone skin. Support barrier calm with panthenol/ceramides and daily SPF.",
        hairImpact:
          "Hair care: Supports healthy follicle cycling; low levels are frequently reviewed alongside unexplained shedding.",
      };
    }

    if (lower.includes("b12") || lower.includes("folate") || lower.includes("folic")) {
      return {
        id: doc.id,
        analyte: doc.analyte,
        valueText,
        printedRange: doc.printedRange,
        rangeStatus: status,
        rangeStatusLabel: label,
        internalCause:
          "Vitamin B12 and folate are essential for red blood cell production and rapid DNA synthesis in hair follicles and renewing skin cells.",
        skinImpact:
          "Skin care: Imbalances can show up as uneven tone or dry patches; focus on gentle hydration and antioxidant skincare.",
        hairImpact:
          "Hair care: Follicle matrix cells rely on B12/folate for steady strand growth; review dietary sources or supplementation with your doctor.",
      };
    }

    if (lower.includes("glucose") || lower.includes("hba1c") || lower.includes("insulin") || lower.includes("sugar")) {
      return {
        id: doc.id,
        analyte: doc.analyte,
        valueText,
        printedRange: doc.printedRange,
        rangeStatus: status,
        rangeStatusLabel: label,
        internalCause:
          "Frequent blood-sugar spikes can elevate insulin/IGF-1 signaling, increasing sebaceous gland activity and collagen glycation.",
        skinImpact:
          "Skin care: Linked with oiliness, hormonal-style breakouts, and dull elasticity. Pair balanced low-glycemic meals with salicylic acid or niacinamide.",
        hairImpact:
          "Hair care: Microvascular and inflammatory stress around follicles can impact scalp comfort and hair resilience.",
      };
    }

    return {
      id: doc.id,
      analyte: doc.analyte,
      valueText,
      printedRange: doc.printedRange,
      rangeStatus: status,
      rangeStatusLabel: label,
      internalCause:
        "This confirmed biomarker reflects an internal metabolic or physiological marker recorded in your lab report.",
      skinImpact:
        "Skin care: Track how changes in sleep, hydration, and gentle barrier skincare align with your check-ins.",
      hairImpact:
        "Hair care: Maintain gentle scalp hygiene and review this marker's clinical meaning with a qualified healthcare professional.",
    };
  });
}
