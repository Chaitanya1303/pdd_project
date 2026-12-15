import { buildBiomarkerSkinHairInsights } from "../domain/biomarkerInsights";
import { buildProblemTargetedIndianFoods } from "../domain/indianFoodGuide";
import { recommendProductsForAnalysis } from "../domain/productRecommendations";
import { analyzeSleepSymptomPattern, formatLocalDate } from "../domain/rulesEngine";
import type { BlueprintAppData } from "../domain/types";

interface PdfLine {
  text: string;
  bold?: boolean;
  size?: number;
  spaceBefore?: number;
}

function toAscii(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2192/g, "->")
    .replace(/\u00B7/g, "|")
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E]/g, " ");
}

function escapePdfText(text: string): string {
  return toAscii(text)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars = 88): string[] {
  const clean = toAscii(text).replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function buildReportLines(
  data: BlueprintAppData,
  userEmail?: string,
): PdfLine[] {
  const lines: PdfLine[] = [];
  const today = formatLocalDate();
  const p = data.profile;

  const pushWrapped = (text: string, opts?: { bold?: boolean; size?: number; maxChars?: number; spaceBefore?: number }) => {
    const wrapped = wrapText(text, opts?.maxChars ?? 88);
    wrapped.forEach((w, idx) => {
      lines.push({
        text: w,
        bold: opts?.bold,
        size: opts?.size ?? 10,
        spaceBefore: idx === 0 ? opts?.spaceBefore : 0,
      });
    });
  };

  pushWrapped("GLOWTICS - PERSONAL BIO-INTELLIGENCE REPORT", {
    bold: true,
    size: 16,
    maxChars: 65,
  });
  pushWrapped(
    `Generated: ${today} | Name: ${p.name || "Not set"} | Email: ${userEmail || "Account"}`,
    { size: 9, spaceBefore: 4 }
  );

  // 1. Profile & Baseline
  pushWrapped("1. BIO-PROFILE & BASELINE ISSUES", { bold: true, size: 12, spaceBefore: 12 });
  pushWrapped(
    `Demographics: Age ${p.age ?? "Not set"} | Sex: ${p.biologicalSex ? p.biologicalSex.replace(/_/g, " ") : "Not set"}`
  );
  pushWrapped(
    `Baseline Traits: Skin: ${p.skinType || "Not set"} | Scalp: ${p.scalpType || "Not set"} | Hair Texture: ${p.hairTexture || "Not set"} | Sun Exposure: ${p.sunExposure || "Not set"}`
  );
  pushWrapped(
    `Health Context: Conditions: ${p.healthConditions && p.healthConditions.length > 0 ? p.healthConditions.join(", ") : "None"} | Medications: ${p.medications || "None"} | Allergies: ${p.allergies.length > 0 ? p.allergies.join(", ") : "None"}`
  );
  pushWrapped(
    `Top Concerns: ${p.concerns.length > 0 ? p.concerns.map((c) => c.replace(/_/g, " ")).join(", ") : "None selected"}`
  );

  // 2. Skin & Hair Analysis
  pushWrapped("2. SKIN & HAIR ANALYSIS OBSERVATIONS", { bold: true, size: 12, spaceBefore: 12 });
  const skinObs = data.photoJournal
    .filter((x) => x.category === "skin" && x.deletionStatus !== "deleted" && x.aiObservation)
    .slice(0, 2);
  const hairObs = data.photoJournal
    .filter((x) => x.category === "hair" && x.deletionStatus !== "deleted" && x.aiObservation)
    .slice(0, 2);

  if (skinObs.length === 0 && hairObs.length === 0) {
    pushWrapped("No AI photo observations recorded yet.");
  } else {
    skinObs.forEach((s) => {
      pushWrapped(`- Skin Observation (${s.capturedAt.slice(0, 10)}): ${s.aiObservation}`);
    });
    hairObs.forEach((h) => {
      pushWrapped(`- Hair Observation (${h.capturedAt.slice(0, 10)}): ${h.aiObservation}`);
    });
  }

  if (data.products.length > 0) {
    pushWrapped("Logged Product Reactions:", { bold: true, size: 10, spaceBefore: 6 });
    data.products.slice(0, 5).forEach((prod) => {
      pushWrapped(
        `- ${prod.name} (Reaction: ${prod.reaction || "none"}) | Ingredients: ${prod.ingredientList.join(", ") || "not listed"}`
      );
    });
  }

  // 3. Blood Report Internal Causes
  pushWrapped("3. BLOOD REPORT & INTERNAL CAUSES", { bold: true, size: 12, spaceBefore: 12 });
  if (data.labDocuments.length === 0) {
    pushWrapped("No confirmed blood report biomarkers recorded yet.");
  } else {
    const labInsights = buildBiomarkerSkinHairInsights(data.labDocuments);
    labInsights.forEach((item) => {
      pushWrapped(
        `- ${item.analyte}: ${item.valueText} [${item.rangeStatusLabel}]`,
        { bold: true, spaceBefore: 4 }
      );
      pushWrapped(`  Internal mechanism: ${item.internalCause}`);
      pushWrapped(`  ${item.skinImpact}`);
      pushWrapped(`  ${item.hairImpact}`);
    });
  }

  // 4. Solutions: Skin & Hair Products
  pushWrapped("4. RECOMMENDED CARE SOLUTIONS (SKIN & HAIR)", { bold: true, size: 12, spaceBefore: 12 });
  const skinProducts = recommendProductsForAnalysis({
    category: "skin",
    observationText: skinObs[0]?.aiObservation || "",
    concerns: p.concerns,
    allergies: p.allergies,
    profileContextText: `${p.skinType || ""} ${p.sunExposure || ""}`,
    limit: 3,
  });
  const hairProducts = recommendProductsForAnalysis({
    category: "hair",
    observationText: hairObs[0]?.aiObservation || "",
    concerns: p.concerns,
    allergies: p.allergies,
    profileContextText: `${p.scalpType || ""} ${p.hairTexture || ""}`,
    limit: 3,
  });
  pushWrapped("Skin Care Solutions:", { bold: true, spaceBefore: 4 });
  skinProducts.forEach((sp) => {
    pushWrapped(`- ${sp.name}: ${sp.bestFor} (Key: ${sp.keyIngredients.join(", ")})`);
  });
  pushWrapped("Hair & Scalp Care Solutions:", { bold: true, spaceBefore: 6 });
  hairProducts.forEach((hp) => {
    pushWrapped(`- ${hp.name}: ${hp.bestFor} (Key: ${hp.keyIngredients.join(", ")})`);
  });

  // 5. Indian Foods Solution
  pushWrapped("5. RECOMMENDED NUTRITIOUS INDIAN FOODS", { bold: true, size: 12, spaceBefore: 12 });
  const indianFoods = buildProblemTargetedIndianFoods({
    profile: p,
    photos: data.photoJournal,
    labs: data.labDocuments,
  }).slice(0, 6);
  indianFoods.forEach((f) => {
    pushWrapped(`- [${f.targetArea}] ${f.foodName}: ${f.whyItHelps} (How: ${f.howToTake})`);
  });

  // 6. Sleep & Check-In Pattern
  const pattern = analyzeSleepSymptomPattern(data.checkIns, today);
  pushWrapped("6. HABIT & SLEEP PATTERN SUMMARY", { bold: true, size: 12, spaceBefore: 12 });
  pushWrapped(`${pattern.title}: ${pattern.message}`);

  pushWrapped(
    "Disclaimer: This GLOWTICS report summarizes your self-logged records and non-diagnostic AI/rule observations. Discuss medical diagnoses or treatment with a qualified healthcare professional.",
    { size: 8, spaceBefore: 14 }
  );

  return lines;
}

/**
 * Generates a valid multi-page PDF 1.4 binary string for download.
 */
export function buildBioReportPdfBytes(
  data: BlueprintAppData,
  userEmail?: string,
): Uint8Array {
  const lines = buildReportLines(data, userEmail);
  const pages: string[][] = [];
  let currentStream: string[] = [];
  let y = 760;

  for (const line of lines) {
    const size = line.size ?? 10;
    const step = size + 4;
    const extra = line.spaceBefore ?? 0;
    if (y - extra - step < 52 && currentStream.length > 0) {
      pages.push(currentStream);
      currentStream = [];
      y = 760;
    } else {
      y -= extra;
    }
    const fontKey = line.bold ? "/F2" : "/F1";
    currentStream.push(`BT ${fontKey} ${size} Tf 48 ${y} Td (${escapePdfText(line.text)}) Tj ET`);
    y -= step;
  }
  if (currentStream.length > 0) {
    pages.push(currentStream);
  }

  // Object layout:
  // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold,
  // 5..: [PageObj, ContentObj] pairs
  const objects: string[] = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  const pageRefs: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    pageRefs.push(`${5 + i * 2} 0 R`);
  }
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageRefs.join(" ")}] /Count ${pages.length} >>\nendobj\n`);
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

  for (let i = 0; i < pages.length; i++) {
    const pageObjId = 5 + i * 2;
    const contentObjId = pageObjId + 1;
    const stream = pages[i].join("\n");
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  }

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export function buildBioReportSummaryText(data: BlueprintAppData, userEmail?: string): string {
  return buildReportLines(data, userEmail)
    .map((l) => l.text)
    .join("\n");
}
