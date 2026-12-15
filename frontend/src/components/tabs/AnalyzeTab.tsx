import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Image as RNImage,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import {
  Camera,
  Droplets,
  FileText,
  FlaskConical,
  Layers,
  MessageSquare,
  Package,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react-native";
import { useApp } from "../../context/AppContext";
import { NUTRITION_CATALOG, ROUTINE_CATALOG } from "../../domain/catalog";
import {
  analyzeSleepSymptomPattern,
  checkProductCompatibility,
  computeCoverageStats,
  CONSENT_VERSION,
  filterAndRankNutrition,
  filterAndRankRoutines,
  formatLocalDate,
  validateLabEntry,
  validateUploadFile,
} from "../../domain/rulesEngine";
import type {
  LabDocumentEntry,
  PhotoJournalEntry,
  ProductEntry,
  ReactionType,
} from "../../domain/types";
import {
  analyzePhotoObservation,
  deletePrivatePhotoEntry,
  deleteRemoteLabEntry,
  deleteRemoteProductEntry,
  extractLabDraft,
  getSignedPrivatePhotoUrl,
  saveRemoteConsent,
  saveRemoteLabEntry,
  saveRemoteProductEntry,
  uploadPrivatePhotoEntry,
} from "../../services/api";
import { C, Fonts, Radius, Space } from "../../theme/tokens";
import {
  capturePhotoFromCamera,
  pickImageFromLibrary,
  pickPdfDocument,
  showAlert,
} from "../../utils/mediaPicker";
import { HorizontalBar } from "../ui/Charts";
import {
  Chip,
  FieldInput,
  PrimaryButton,
  SecondaryButton,
  SectionCard,
  StatusBadge,
  TertiaryButton,
} from "../ui/Primitives";

export type AnalyzeSection = "skin" | "hair" | "gaps" | "assistant" | "lab";

const REACTIONS: Array<{ id: ReactionType; label: string }> = [
  { id: "none", label: "No reaction" },
  { id: "mild_irritation", label: "Mild irritation" },
  { id: "redness", label: "Redness" },
  { id: "breakout", label: "Breakout" },
  { id: "itching", label: "Itching" },
  { id: "other", label: "Other" },
];

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  text: string;
  source?: string;
}

export function AnalyzeTab({
  activeSection,
  onChangeSection,
}: {
  activeSection?: AnalyzeSection;
  onChangeSection?: (s: AnalyzeSection) => void;
}) {
  const { data, update, updateProfile, setTab } = useApp();
  const { width } = useWindowDimensions();
  const isWide = width >= 780;
  const isWebWide = Platform.OS === "web" && width >= 860;

  const [localSection, setLocalSection] = useState<AnalyzeSection>("skin");
  const subTab = activeSection || localSection;
  const setSubTab = (s: AnalyzeSection) => {
    setLocalSection(s);
    onChangeSection?.(s);
  };

  // Photo journal state
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [uploadErr, setUploadErr] = useState("");
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const fetchedIdsRef = useRef<Set<string>>(new Set());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  // Product journal state
  const [prodName, setProdName] = useState("");
  const [prodIngredients, setProdIngredients] = useState("");
  const [prodReaction, setProdReaction] = useState<ReactionType>("none");
  const [prodNotes, setProdNotes] = useState("");
  const [prodErr, setProdErr] = useState("");
  const [savingProd, setSavingProd] = useState(false);

  // Assistant state
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Ask about your 28-day sleep & symptom records, routine suggestions, product ingredient checks, or meal ideas. Answers are grounded strictly in your saved GlowTics records.",
      source: "GlowTics Grounded Assistant",
    },
  ]);

  // Lab prototype state
  const [labDrafts, setLabDrafts] = useState<Array<Partial<LabDocumentEntry>>>([]);
  const [labAnalyte, setLabAnalyte] = useState("");
  const [labValue, setLabValue] = useState("");
  const [labUnit, setLabUnit] = useState("");
  const [labDate, setLabDate] = useState(formatLocalDate());
  const [labRange, setLabRange] = useState("");
  const [labErrors, setLabErrors] = useState<Record<string, string>>({});
  const [extractingLab, setExtractingLab] = useState(false);
  const [labStatusMsg, setLabStatusMsg] = useState("");

  const photoConsent = data.profile.consents.photo_journal;
  const aiConsent = data.profile.consents.ai_photo_review;
  const labEnabled = data.profile.consents.lab_prototype;
  const today = formatLocalDate();

  const coverage = useMemo(
    () => computeCoverageStats(data.checkIns, 28, today),
    [data.checkIns, today]
  );
  const pattern = useMemo(
    () => analyzeSleepSymptomPattern(data.checkIns, today),
    [data.checkIns, today]
  );
  const routines = useMemo(
    () => filterAndRankRoutines(ROUTINE_CATALOG, data.profile),
    [data.profile]
  );
  const meals = useMemo(
    () => filterAndRankNutrition(NUTRITION_CATALOG, data.profile),
    [data.profile]
  );

  useEffect(() => {
    let active = true;
    const loadSignedUrls = async () => {
      const updates: Record<string, string> = {};
      for (const entry of data.photoJournal) {
        if (entry.previewDataUrl) {
          updates[entry.id] = entry.previewDataUrl;
          fetchedIdsRef.current.add(entry.id);
        } else if (!fetchedIdsRef.current.has(entry.id)) {
          fetchedIdsRef.current.add(entry.id);
          const url = await getSignedPrivatePhotoUrl(entry.privateStorageKey);
          if (url) updates[entry.id] = url;
        }
      }
      if (active && Object.keys(updates).length > 0) {
        setSignedUrls((prev) => ({ ...prev, ...updates }));
      }
    };
    loadSignedUrls();
    return () => {
      active = false;
    };
  }, [data.photoJournal]);

  const toggleConsent = async (
    purpose: "photo_journal" | "ai_photo_review" | "lab_prototype",
    granted: boolean
  ) => {
    const nextConsents = {
      ...data.profile.consents,
      [purpose]: granted,
      ...(purpose === "photo_journal" && !granted ? { ai_photo_review: false } : {}),
      consentVersion: CONSENT_VERSION,
      updatedAt: new Date().toISOString(),
    };
    updateProfile({ consents: nextConsents });
    await saveRemoteConsent(purpose, granted, CONSENT_VERSION).catch(() => {});
  };

  const handlePickPhoto = async (source: "library" | "camera") => {
    setUploadErr("");
    try {
      const uri =
        source === "camera" ? await capturePhotoFromCamera() : await pickImageFromLibrary();
      if (!uri) return;
      const check = validateUploadFile({ dataUrl: uri, kind: "photo" });
      if (!check.valid) {
        setUploadErr(check.error || "Invalid photo file.");
        return;
      }
      setPreviewUri(uri);
    } catch (e: any) {
      setUploadErr(e?.message || "Could not load photo.");
    }
  };

  const handleSavePhoto = async (category: "skin" | "hair") => {
    if (!previewUri) return;
    setSavingPhoto(true);
    setUploadErr("");
    try {
      const entry = await uploadPrivatePhotoEntry({
        dataUrl: previewUri,
        category,
        qualityNote: "Captured under user-checked lighting",
        consentVersion: CONSENT_VERSION,
      });
      update((d) => {
        d.photoJournal = [entry, ...d.photoJournal];
      });
      setSignedUrls((prev) => ({ ...prev, [entry.id]: previewUri }));
      setPreviewUri(null);
    } catch (e: any) {
      setUploadErr(e?.message || "Upload failed. Check connection and try again.");
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleDeletePhoto = (entry: PhotoJournalEntry) => {
    showAlert("Delete photo?", "This permanently removes the private photo from your account.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deletePrivatePhotoEntry(entry);
            update((d) => {
              d.photoJournal = d.photoJournal.filter((p) => p.id !== entry.id);
            });
            setCompareIds((prev) => prev.filter((id) => id !== entry.id));
          } catch (e: any) {
            showAlert("Error", e?.message || "Could not delete photo.");
          }
        },
      },
    ]);
  };

  const handleOptionalAiObservation = async (entry: PhotoJournalEntry) => {
    const img = entry.previewDataUrl || signedUrls[entry.id];
    if (!img) {
      setAiError("Photo preview not available. Re-open or capture a photo first.");
      return;
    }
    setAiLoading(true);
    setAiError("");
    try {
      const res = await analyzePhotoObservation({
        analysisType: entry.category,
        diagnosticAnswers: data.profile.concerns,
        dailyLog: { sleep: 0, stress: 0, water: 0, productsUsed: [] },
        image: img,
      });
      const summary =
        res?.dailySummary ||
        res?.skinAdvice?.headline ||
        "Observation generated — review alongside your daily check-ins.";
      update((d) => {
        d.photoJournal = d.photoJournal.map((p) =>
          p.id === entry.id ? { ...p, aiObservation: summary } : p
        );
      });
    } catch (e: any) {
      setAiError(e?.message || "Optional AI observation could not complete.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveProduct = async () => {
    setProdErr("");
    if (!prodName.trim()) {
      setProdErr("Product name is required.");
      return;
    }
    const ingredients = prodIngredients
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSavingProd(true);
    try {
      const draft: ProductEntry = {
        id: `prod-${Date.now()}`,
        name: prodName.trim(),
        ingredientList: ingredients,
        source: "user",
        usedAt: today,
        reaction: prodReaction,
        notes: prodNotes.trim() || null,
        createdAt: new Date().toISOString(),
      };
      const saved = await saveRemoteProductEntry(draft);
      update((d) => {
        d.products = [saved, ...d.products];
      });
      setProdName("");
      setProdIngredients("");
      setProdReaction("none");
      setProdNotes("");
    } catch (e: any) {
      setProdErr(e?.message || "Failed to save product entry.");
    } finally {
      setSavingProd(false);
    }
  };

  const answerAssistantQuery = (rawQ: string) => {
    const q = rawQ.trim();
    if (!q) return;
    const lower = q.toLowerCase();

    let reply = "";
    let source = "Reviewed Catalog & User Records";

    if (lower.includes("sleep") || lower.includes("trend") || lower.includes("pattern") || lower.includes("28")) {
      reply = `${pattern.message} (${pattern.reason}) ${pattern.limitations}`;
      source = `Rules Engine v${pattern.ruleVersion}`;
    } else if (lower.includes("allerg") || lower.includes("product") || lower.includes("ingredient")) {
      if (data.products.length === 0) {
        reply =
          "No products are logged yet. Add a product and its ingredient list in Gap Analyzer to check for possible matches against your stated allergies.";
      } else {
        const flagged = data.products.filter(
          (p) => checkProductCompatibility(p.ingredientList, data.profile.allergies).status === "possible_match"
        );
        reply =
          flagged.length > 0
            ? `Found ${flagged.length} product(s) with possible allergy matches: ${flagged.map((f) => f.name).join(", ")}. Review the label and patch-test before using.`
            : `Checked ${data.products.length} logged product(s). ${data.profile.allergies.length === 0 ? "Your allergies are not set yet, so compatibility cannot be verified." : "No exact matches were found, though unknown aliases do not confirm safety."}`;
      }
      source = "Product Compatibility Checker";
    } else if (lower.includes("meal") || lower.includes("food") || lower.includes("nutrition") || lower.includes("diet")) {
      const top = meals.slice(0, 2).map((m) => `${m.title} (${m.reason})`).join("; ");
      reply = top
        ? `Based on your preferences, sample meal ideas include: ${top}. ${data.profile.allergies.length === 0 ? "Allergies are not set — always verify ingredients." : ""}`
        : "No sample meals matched all combined filters. Adjust your dietary filters in Nutrition or Profile.";
      source = "Reviewed Nutrition Catalog";
    } else if (lower.includes("routine") || lower.includes("skin") || lower.includes("hair")) {
      const topR = routines.slice(0, 2).map((r) => `${r.title} (${r.reason})`).join("; ");
      reply = topR
        ? `Top low-risk routine steps for your goals: ${topR}.`
        : "No matching routines found. Review your goals and allergy settings in Profile.";
      source = "Reviewed Routine Catalog";
    } else {
      reply = `Your current 28-day coverage is ${coverage.loggedInWindow} day(s). I cannot provide medical diagnoses or prescribe treatments. Try asking about your 28-day sleep pattern, product allergies, routine steps, or meal ideas.`;
      source = "GlowTics Safety Guardrails";
    }

    setChatMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: q },
      { id: `a-${Date.now() + 1}`, role: "assistant", text: reply, source },
    ]);
    setChatInput("");
  };

  const handleExtractLabFile = async () => {
    setLabStatusMsg("");
    try {
      const picked = await pickPdfDocument();
      if (!picked) return;
      const check = validateUploadFile({ dataUrl: picked.dataUrl, kind: "lab" });
      if (!check.valid) {
        setLabStatusMsg(check.error || "Invalid lab document.");
        return;
      }
      setExtractingLab(true);
      const res = await extractLabDraft({
        image: picked.dataUrl,
        prototypeEnabled: labEnabled,
      });
      const entries = Array.isArray(res?.entries) ? res.entries : [];
      if (entries.length === 0) {
        setLabStatusMsg("No printed rows extracted. Enter values manually below.");
        return;
      }
      setLabDrafts(
        entries.map((item: any) => ({
          analyte: String(item.analyte || ""),
          value: String(item.value || ""),
          unit: String(item.unit || ""),
          printedRange: String(item.printedRange || ""),
          reportDate: res.reportDate || today,
          ocrUncertain: true,
        }))
      );
      setLabStatusMsg(
        `Extracted ${entries.length} draft row(s). Verify every decimal and unit before confirming.`
      );
    } catch (e: any) {
      setLabStatusMsg(e?.message || "Draft extraction unavailable. Enter values manually.");
    } finally {
      setExtractingLab(false);
    }
  };

  const handleConfirmLabRow = async (draft?: Partial<LabDocumentEntry>, draftIndex?: number) => {
    const candidate = draft || {
      analyte: labAnalyte,
      value: labValue,
      unit: labUnit,
      reportDate: labDate,
      printedRange: labRange,
      ocrUncertain: false,
    };
    const v = validateLabEntry(candidate);
    if (!v.valid) {
      setLabErrors(v.errors);
      return;
    }
    setLabErrors({});
    try {
      const saved = await saveRemoteLabEntry({
        id: `lab-${Date.now()}`,
        analyte: candidate.analyte!.trim(),
        value: candidate.value!.trim(),
        unit: candidate.unit!.trim(),
        reportDate: candidate.reportDate || today,
        printedRange: (candidate.printedRange || "").trim(),
        verified: true,
        ocrUncertain: false,
        createdAt: new Date().toISOString(),
      });
      update((d) => {
        d.labDocuments = [saved, ...d.labDocuments];
      });
      if (draftIndex !== undefined) {
        setLabDrafts((p) => p.filter((_, idx) => idx !== draftIndex));
      } else {
        setLabAnalyte("");
        setLabValue("");
        setLabUnit("");
        setLabRange("");
      }
      setLabStatusMsg("Confirmed and saved lab record.");
    } catch (e: any) {
      setLabStatusMsg(e?.message || "Failed to save lab record.");
    }
  };

  const renderPhotoIntelligence = (category: "skin" | "hair") => {
    const items = data.photoJournal.filter(
      (p) => p.category === category && p.deletionStatus !== "deleted"
    );
    const comparePair = items.filter((p) => compareIds.includes(p.id)).slice(0, 2);
    const relevantRoutines = routines.filter((r) =>
      category === "skin"
        ? !r.goals.includes("scalp_comfort") || r.goals.includes("barrier_hydration")
        : r.goals.includes("scalp_comfort") || r.goals.includes("balanced_habits")
    );

    return (
      <View style={isWebWide ? styles.twoCol : undefined}>
        <View style={isWebWide ? styles.col : undefined}>
          <SectionCard>
            <View style={styles.rowHeader}>
              {category === "skin" ? (
                <Sparkles size={19} color={C.emerald} />
              ) : (
                <Droplets size={19} color={C.emerald} />
              )}
              <Text style={styles.cardTitle}>
                {category === "skin" ? "Skin Intelligence & Photo Journal" : "Hair & Scalp Intelligence"}
              </Text>
            </View>
            <Text style={styles.copy}>
              Photos are optional and stored privately per account. Use consistent lighting to make
              your own entries easier to compare over time.
            </Text>

            <View style={styles.consentRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.consentTitle}>Private photo journal consent</Text>
                <Text style={styles.consentSub}>v{CONSENT_VERSION} · Turn off anytime.</Text>
              </View>
              <Switch
                value={photoConsent}
                onValueChange={(v) => toggleConsent("photo_journal", v)}
                trackColor={{ false: C.tint, true: C.emerald }}
              />
            </View>

            {photoConsent ? (
              <View style={styles.consentRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.consentTitle}>Optional AI photo observation</Text>
                  <Text style={styles.consentSub}>
                    Only runs when you tap Review photo. Observations are non-diagnostic.
                  </Text>
                </View>
                <Switch
                  value={aiConsent}
                  onValueChange={(v) => toggleConsent("ai_photo_review", v)}
                  trackColor={{ false: C.tint, true: C.emerald }}
                />
              </View>
            ) : null}

            {uploadErr ? (
              <View style={{ marginBottom: 10 }}>
                <StatusBadge label={uploadErr} tone="coral" />
              </View>
            ) : null}

            {!photoConsent ? (
              <StatusBadge label="Opt in above to capture or upload private photos" tone="neutral" />
            ) : previewUri ? (
              <View>
                <Text style={styles.consentTitle}>Preview before saving</Text>
                <RNImage source={{ uri: previewUri }} style={styles.previewImage} />
                <View style={styles.btnRow}>
                  <PrimaryButton
                    label="Save private photo"
                    onPress={() => handleSavePhoto(category)}
                    loading={savingPhoto}
                    style={{ flex: 1 }}
                  />
                  <SecondaryButton label="Retake" onPress={() => handlePickPhoto("library")} />
                  <TertiaryButton label="Cancel" onPress={() => setPreviewUri(null)} />
                </View>
              </View>
            ) : (
              <View style={styles.btnRow}>
                <PrimaryButton
                  label="Take photo"
                  onPress={() => handlePickPhoto("camera")}
                  style={{ flex: 1 }}
                />
                <SecondaryButton
                  label="Choose image"
                  onPress={() => handlePickPhoto("library")}
                  style={{ flex: 1 }}
                />
              </View>
            )}
          </SectionCard>

          <SectionCard>
            <Text style={styles.cardTitle}>
              {category === "skin" ? "Recommended skin care habits" : "Recommended scalp & hair habits"}
            </Text>
            {relevantRoutines.slice(0, 2).map((r) => (
              <View key={r.id} style={styles.careItem}>
                <Text style={styles.careTitle}>{r.title}</Text>
                <Text style={styles.careMeta}>
                  {r.schedule} · {r.duration} · {r.reason}
                </Text>
                {r.steps.map((s, idx) => (
                  <Text key={idx} style={styles.careStep}>
                    • {s}
                  </Text>
                ))}
              </View>
            ))}
          </SectionCard>
        </View>

        <View style={isWebWide ? styles.col : undefined}>
          {comparePair.length === 2 ? (
            <SectionCard tone="teal">
              <Text style={styles.cardTitle}>Side-by-side comparison</Text>
              <Text style={styles.consentSub}>
                Lighting, distance, and camera angle affect how skin or hair appears.
              </Text>
              <View style={styles.compareRow}>
                {comparePair.map((p) => (
                  <View key={p.id} style={styles.compareCol}>
                    {signedUrls[p.id] ? (
                      <RNImage source={{ uri: signedUrls[p.id] }} style={styles.compareImg} />
                    ) : null}
                    <Text style={styles.photoDate}>
                      {new Date(p.capturedAt).toLocaleDateString()}
                    </Text>
                  </View>
                ))}
              </View>
            </SectionCard>
          ) : null}

          <SectionCard>
            <Text style={styles.cardTitle}>Saved private entries ({items.length})</Text>
            {aiError ? (
              <View style={{ marginBottom: 10 }}>
                <StatusBadge label={aiError} tone="coral" />
              </View>
            ) : null}
            {items.length === 0 ? (
              <Text style={styles.copy}>
                No private {category} photos saved yet. Photos are completely optional.
              </Text>
            ) : (
              items.map((entry) => {
                const selectedForCompare = compareIds.includes(entry.id);
                return (
                  <View key={entry.id} style={styles.photoCard}>
                    {signedUrls[entry.id] ? (
                      <RNImage source={{ uri: signedUrls[entry.id] }} style={styles.savedThumb} />
                    ) : (
                      <View style={styles.thumbPlaceholder}>
                        <Camera size={22} color={C.muted} />
                      </View>
                    )}
                    <Text style={styles.photoDate}>
                      {new Date(entry.capturedAt).toLocaleString()}
                    </Text>
                    {entry.aiObservation ? (
                      <Text style={styles.aiObsText}>Observation: {entry.aiObservation}</Text>
                    ) : null}
                    <View style={styles.photoActions}>
                      <Chip
                        label={selectedForCompare ? "Selected to compare" : "Compare"}
                        selected={selectedForCompare}
                        onPress={() =>
                          setCompareIds((prev) =>
                            prev.includes(entry.id)
                              ? prev.filter((id) => id !== entry.id)
                              : [...prev.slice(-1), entry.id]
                          )
                        }
                      />
                      {aiConsent ? (
                        <SecondaryButton
                          label={aiLoading ? "Reviewing..." : "Review photo"}
                          disabled={aiLoading}
                          onPress={() => handleOptionalAiObservation(entry)}
                        />
                      ) : null}
                      <TertiaryButton
                        label="Delete"
                        danger
                        onPress={() => handleDeletePhoto(entry)}
                      />
                    </View>
                  </View>
                );
              })
            )}
          </SectionCard>
        </View>
      </View>
    );
  };

  const renderGapAnalyzer = () => {
    const flaggedCount = data.products.filter(
      (p) => checkProductCompatibility(p.ingredientList, data.profile.allergies).status === "possible_match"
    ).length;

    const gaps: Array<{ title: string; detail: string; actionLabel: string; onAction: () => void }> =
      [];
    if (data.profile.allergies.length === 0) {
      gaps.push({
        title: "Allergies not set",
        detail: "Ingredient compatibility cannot flag potential allergens until you enter known allergies.",
        actionLabel: "Set allergies",
        onAction: () => setTab("profile"),
      });
    }
    if (coverage.loggedInWindow < 14) {
      gaps.push({
        title: `Check-in coverage (${coverage.loggedInWindow}/14 pairs needed)`,
        detail: "Log sleep and next-day symptoms for at least 14 paired days to evaluate patterns.",
        actionLabel: "Log today",
        onAction: () => setTab("home"),
      });
    }
    if (data.products.length === 0) {
      gaps.push({
        title: "No skincare or haircare products logged",
        detail: "Add the products you currently use with their ingredient list to track reactions.",
        actionLabel: "Add below",
        onAction: () => {},
      });
    }
    if (flaggedCount > 0) {
      gaps.push({
        title: `${flaggedCount} product(s) matched stated allergies`,
        detail: "Check product labels carefully and pause use if irritation occurs.",
        actionLabel: "Review below",
        onAction: () => {},
      });
    }

    return (
      <View style={isWebWide ? styles.twoCol : undefined}>
        <View style={isWebWide ? styles.col : undefined}>
          <SectionCard>
            <View style={styles.rowHeader}>
              <Layers size={19} color={C.emerald} />
              <Text style={styles.cardTitle}>Gap Analyzer</Text>
            </View>
            <Text style={styles.copy}>
              Identifies missing records, routine coverage gaps, and potential ingredient-allergy
              overlaps.
            </Text>

            <HorizontalBar
              label="28-day check-in coverage"
              valueText={`${coverage.loggedInWindow}/28 days`}
              ratio={coverage.loggedInWindow / 28}
            />
            <HorizontalBar
              label="Pattern readiness (14 paired days)"
              valueText={`${Math.min(14, pattern.totalPairs)}/14 pairs`}
              ratio={pattern.totalPairs / 14}
              color={pattern.qualified ? C.green : C.emeraldLight}
            />
            <HorizontalBar
              label="Allergy & diet setup"
              valueText={data.profile.allergies.length > 0 ? "Configured" : "Missing allergies"}
              ratio={data.profile.allergies.length > 0 ? 1 : 0.35}
              color={data.profile.allergies.length > 0 ? C.emerald : C.amber}
            />

            {gaps.map((g, i) => (
              <View key={i} style={styles.gapRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.gapTitle}>{g.title}</Text>
                  <Text style={styles.gapDetail}>{g.detail}</Text>
                </View>
                {g.actionLabel !== "Add below" && g.actionLabel !== "Review below" ? (
                  <TertiaryButton label={g.actionLabel} onPress={g.onAction} />
                ) : null}
              </View>
            ))}
          </SectionCard>

          <SectionCard>
            <View style={styles.rowHeader}>
              <Package size={19} color={C.emerald} />
              <Text style={styles.cardTitle}>Log product & ingredients</Text>
            </View>
            {prodErr ? (
              <View style={{ marginBottom: 10 }}>
                <StatusBadge label={prodErr} tone="coral" />
              </View>
            ) : null}
            <FieldInput
              label="Product name"
              value={prodName}
              onChangeText={setProdName}
              placeholder="e.g., Gentle Hydrating Cleanser"
            />
            <FieldInput
              label="Ingredients (comma-separated, optional)"
              value={prodIngredients}
              onChangeText={setProdIngredients}
              placeholder="e.g., Aqua, Glycerin, Parfum, Niacinamide"
              multiline
            />
            <Text style={styles.groupLabel}>Reaction observed</Text>
            <View style={styles.chipWrap}>
              {REACTIONS.map((r) => (
                <Chip
                  key={r.id}
                  label={r.label}
                  selected={prodReaction === r.id}
                  onPress={() => setProdReaction(r.id)}
                />
              ))}
            </View>
            <FieldInput
              label="Patch-test or reaction notes (optional)"
              value={prodNotes}
              onChangeText={setProdNotes}
              placeholder="e.g., Patch tested behind ear for 48 hours"
            />
            <PrimaryButton
              label="Save product entry"
              onPress={handleSaveProduct}
              loading={savingProd}
            />
          </SectionCard>
        </View>

        <View style={isWebWide ? styles.col : undefined}>
          <SectionCard>
            <Text style={styles.cardTitle}>Compatibility & reaction log ({data.products.length})</Text>
            {data.products.length === 0 ? (
              <Text style={styles.copy}>
                No products logged yet. Add a product on the left to check ingredients against your
                stated allergies.
              </Text>
            ) : (
              data.products.map((prod) => {
                const compat = checkProductCompatibility(
                  prod.ingredientList,
                  data.profile.allergies
                );
                return (
                  <View key={prod.id} style={styles.productItem}>
                    <View style={styles.prodHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.prodTitle}>{prod.name}</Text>
                        <Text style={styles.photoDate}>
                          {prod.usedAt || ""} · Reaction:{" "}
                          {(prod.reaction || "none").replace(/_/g, " ")}
                        </Text>
                      </View>
                      <TertiaryButton
                        label="Delete"
                        danger
                        onPress={async () => {
                          await deleteRemoteProductEntry(prod.id).catch(() => {});
                          update((d) => {
                            d.products = d.products.filter((p) => p.id !== prod.id);
                          });
                        }}
                      />
                    </View>
                    <View style={{ marginVertical: 6 }}>
                      <StatusBadge
                        label={
                          compat.status === "possible_match"
                            ? "Possible match — check label"
                            : "Unverified"
                        }
                        tone={compat.status === "possible_match" ? "amber" : "neutral"}
                      />
                    </View>
                    <Text style={styles.copy}>{compat.message}</Text>
                  </View>
                );
              })
            )}
          </SectionCard>
        </View>
      </View>
    );
  };

  const renderAssistant = () => (
    <View style={isWebWide ? styles.twoCol : undefined}>
      <View style={isWebWide ? { flex: 1.3 } : undefined}>
        <SectionCard>
          <View style={styles.rowHeader}>
            <MessageSquare size={19} color={C.emerald} />
            <Text style={styles.cardTitle}>AI Intelligence Assistant</Text>
          </View>
          <Text style={styles.copy}>
            Grounded in your saved check-ins, allergy settings, and reviewed catalog. Does not
            diagnose, prescribe, or invent scores.
          </Text>

          <View style={styles.chatThread}>
            {chatMessages.map((msg) => (
              <View
                key={msg.id}
                style={[
                  styles.chatBubble,
                  msg.role === "user" ? styles.chatBubbleUser : styles.chatBubbleAssistant,
                ]}
              >
                <Text
                  style={[
                    styles.chatText,
                    msg.role === "user" ? styles.chatTextUser : null,
                  ]}
                >
                  {msg.text}
                </Text>
                {msg.source ? <Text style={styles.chatSource}>Source: {msg.source}</Text> : null}
              </View>
            ))}
          </View>

          <View style={styles.chatComposer}>
            <TextInput
              value={chatInput}
              onChangeText={setChatInput}
              placeholder="Ask about your sleep pattern, allergies, routines, or meals..."
              placeholderTextColor={C.muted}
              style={styles.chatInput}
              onSubmitEditing={() => answerAssistantQuery(chatInput)}
            />
            <PrimaryButton
              label="Send"
              onPress={() => answerAssistantQuery(chatInput)}
              style={{ paddingHorizontal: 18 }}
            />
          </View>
        </SectionCard>
      </View>

      <View style={isWebWide ? { flex: 0.7 } : undefined}>
        <SectionCard>
          <View style={styles.rowHeader}>
            <Send size={16} color={C.emerald} />
            <Text style={styles.cardTitle}>Suggested questions</Text>
          </View>
          {[
            "What do my last 28 days of sleep and symptoms show?",
            "Do my logged products match any allergies?",
            "Which routine steps fit my goals?",
            "What meal ideas match my dietary preferences?",
          ].map((prompt) => (
            <SecondaryButton
              key={prompt}
              label={prompt}
              onPress={() => answerAssistantQuery(prompt)}
              style={{ marginBottom: 8, alignItems: "flex-start" }}
            />
          ))}
        </SectionCard>
      </View>
    </View>
  );

  const renderLabPrototype = () => (
    <View>
      <SectionCard tone="amber">
        <View style={styles.rowHeader}>
          <FlaskConical size={19} color={C.amber} />
          <Text style={styles.cardTitle}>Blood Report Intelligence (Prototype)</Text>
        </View>
        <Text style={styles.copy}>
          Disabled by default. Organizes user-confirmed values, units, report dates, and printed
          laboratory ranges only — never infers a diagnosis, deficiency, cause, or supplement dose.
        </Text>
        <View style={styles.consentRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.consentTitle}>Enable lab organizer prototype</Text>
            <Text style={styles.consentSub}>Opt-in only for personal record keeping.</Text>
          </View>
          <Switch
            value={labEnabled}
            onValueChange={(v) => toggleConsent("lab_prototype", v)}
            trackColor={{ false: C.tint, true: C.emerald }}
          />
        </View>
      </SectionCard>

      {labEnabled ? (
        <View style={isWebWide ? styles.twoCol : undefined}>
          <View style={isWebWide ? styles.col : undefined}>
            <SectionCard>
              <View style={styles.rowHeader}>
                <FileText size={18} color={C.emerald} />
                <Text style={styles.cardTitle}>Extract draft or enter manually</Text>
              </View>
              {labStatusMsg ? (
                <View style={{ marginBottom: 10 }}>
                  <StatusBadge label={labStatusMsg} tone="teal" />
                </View>
              ) : null}
              <SecondaryButton
                label={extractingLab ? "Extracting draft..." : "Upload test lab PDF for draft"}
                disabled={extractingLab}
                onPress={handleExtractLabFile}
                style={{ marginBottom: 14 }}
              />
              {labDrafts.map((draft, idx) => (
                <View key={idx} style={styles.draftBox}>
                  <StatusBadge label="Unconfirmed draft — verify decimals & units" tone="amber" />
                  <FieldInput
                    label="Analyte"
                    value={draft.analyte || ""}
                    onChangeText={(t) =>
                      setLabDrafts((p) => p.map((d, i) => (i === idx ? { ...d, analyte: t } : d)))
                    }
                  />
                  <View style={styles.inputRow}>
                    <View style={{ flex: 1 }}>
                      <FieldInput
                        label="Value"
                        value={draft.value || ""}
                        onChangeText={(t) =>
                          setLabDrafts((p) => p.map((d, i) => (i === idx ? { ...d, value: t } : d)))
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <FieldInput
                        label="Unit"
                        value={draft.unit || ""}
                        onChangeText={(t) =>
                          setLabDrafts((p) => p.map((d, i) => (i === idx ? { ...d, unit: t } : d)))
                        }
                      />
                    </View>
                  </View>
                  <FieldInput
                    label="Printed reference range"
                    value={draft.printedRange || ""}
                    onChangeText={(t) =>
                      setLabDrafts((p) =>
                        p.map((d, i) => (i === idx ? { ...d, printedRange: t } : d))
                      )
                    }
                  />
                  <View style={styles.btnRow}>
                    <PrimaryButton
                      label="Confirm & save"
                      onPress={() => handleConfirmLabRow(draft, idx)}
                      style={{ flex: 1 }}
                    />
                    <TertiaryButton
                      label="Reject"
                      danger
                      onPress={() => setLabDrafts((p) => p.filter((_, i) => i !== idx))}
                    />
                  </View>
                </View>
              ))}

              <FieldInput
                label="Analyte name"
                value={labAnalyte}
                onChangeText={setLabAnalyte}
                placeholder="e.g., Ferritin"
                error={labErrors.analyte}
              />
              <View style={styles.inputRow}>
                <View style={{ flex: 1 }}>
                  <FieldInput
                    label="Exact value"
                    value={labValue}
                    onChangeText={setLabValue}
                    placeholder="e.g., 24.5"
                    error={labErrors.value}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <FieldInput
                    label="Unit as printed"
                    value={labUnit}
                    onChangeText={setLabUnit}
                    placeholder="e.g., ng/mL"
                    error={labErrors.unit}
                  />
                </View>
              </View>
              <View style={styles.inputRow}>
                <View style={{ flex: 1 }}>
                  <FieldInput
                    label="Report date (YYYY-MM-DD)"
                    value={labDate}
                    onChangeText={setLabDate}
                    error={labErrors.reportDate}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <FieldInput
                    label="Printed reference range"
                    value={labRange}
                    onChangeText={setLabRange}
                    placeholder="e.g., 15 - 150 ng/mL"
                  />
                </View>
              </View>
              <PrimaryButton label="Confirm & save lab entry" onPress={() => handleConfirmLabRow()} />
            </SectionCard>
          </View>

          <View style={isWebWide ? styles.col : undefined}>
            <SectionCard>
              <Text style={styles.cardTitle}>Confirmed biomarker table ({data.labDocuments.length})</Text>
              {data.labDocuments.length === 0 ? (
                <Text style={styles.copy}>
                  No confirmed lab values yet. Every row requires your confirmation before appearing
                  here.
                </Text>
              ) : (
                data.labDocuments.map((doc) => (
                  <View key={doc.id} style={styles.labRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.prodTitle}>
                        {doc.analyte} — {doc.value} {doc.unit}
                      </Text>
                      <Text style={styles.photoDate}>
                        Date: {doc.reportDate || "—"} · Range: {doc.printedRange || "Not entered"}
                      </Text>
                    </View>
                    <TertiaryButton
                      label="Delete"
                      danger
                      onPress={async () => {
                        await deleteRemoteLabEntry(doc.id).catch(() => {});
                        update((d) => {
                          d.labDocuments = d.labDocuments.filter((x) => x.id !== doc.id);
                        });
                      }}
                    />
                  </View>
                ))
              )}
            </SectionCard>
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Intelligence Hub</Text>
      <Text style={styles.subtitle}>
        Skin &amp; hair journals, gap analyzer, grounded AI assistant, and opt-in lab organizer.
      </Text>

      <View style={styles.tabRow}>
        <Chip label="Skin" selected={subTab === "skin"} onPress={() => setSubTab("skin")} />
        <Chip label="Hair" selected={subTab === "hair"} onPress={() => setSubTab("hair")} />
        <Chip label="Gap Analyzer" selected={subTab === "gaps"} onPress={() => setSubTab("gaps")} />
        <Chip
          label="AI Assistant"
          selected={subTab === "assistant"}
          onPress={() => setSubTab("assistant")}
        />
        <Chip label="Blood Lab" selected={subTab === "lab"} onPress={() => setSubTab("lab")} />
      </View>

      {subTab === "skin" ? renderPhotoIntelligence("skin") : null}
      {subTab === "hair" ? renderPhotoIntelligence("hair") : null}
      {subTab === "gaps" ? renderGapAnalyzer() : null}
      {subTab === "assistant" ? renderAssistant() : null}
      {subTab === "lab" ? renderLabPrototype() : null}

      {!isWide ? (
        <View style={styles.privacyFooter}>
          <ShieldCheck size={14} color={C.muted} />
          <Text style={styles.privacyFooterText}>
            Private per-user storage · Non-diagnostic observations
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Space.sm,
    paddingBottom: Space.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: C.dark,
    fontFamily: Fonts.display,
  },
  subtitle: {
    fontSize: 14,
    color: C.muted,
    marginTop: 2,
    marginBottom: Space.sm,
  },
  tabRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: Space.sm,
  },
  twoCol: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Space.sm,
  },
  col: {
    flex: 1,
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
  },
  copy: {
    fontSize: 14,
    color: C.body,
    lineHeight: 20,
    marginBottom: 10,
  },
  consentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 10,
  },
  consentTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: C.dark,
  },
  consentSub: {
    fontSize: 12,
    color: C.muted,
    marginTop: 2,
    lineHeight: 17,
  },
  btnRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 6,
  },
  previewImage: {
    width: "100%",
    height: 220,
    borderRadius: Radius.md,
    backgroundColor: C.tint,
    marginVertical: 10,
    resizeMode: "cover",
  },
  careItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  careTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: C.dark,
    marginBottom: 2,
  },
  careMeta: {
    fontSize: 12,
    fontWeight: "600",
    color: C.emerald,
    marginBottom: 6,
  },
  careStep: {
    fontSize: 13,
    color: C.body,
    lineHeight: 19,
  },
  photoCard: {
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bg,
    marginBottom: 12,
  },
  savedThumb: {
    width: "100%",
    height: 160,
    borderRadius: Radius.md,
    marginBottom: 8,
    resizeMode: "cover",
  },
  thumbPlaceholder: {
    width: "100%",
    height: 120,
    borderRadius: Radius.md,
    backgroundColor: C.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  photoDate: {
    fontSize: 12,
    color: C.muted,
    marginBottom: 6,
  },
  aiObsText: {
    fontSize: 13,
    color: C.body,
    backgroundColor: C.mintSoft,
    padding: 8,
    borderRadius: Radius.md,
    marginBottom: 8,
  },
  photoActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  compareRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 10,
  },
  compareCol: {
    flex: 1,
  },
  compareImg: {
    width: "100%",
    height: 160,
    borderRadius: Radius.md,
    marginBottom: 4,
    resizeMode: "cover",
  },
  gapRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  gapTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: C.dark,
  },
  gapDetail: {
    fontSize: 12,
    color: C.muted,
    lineHeight: 17,
  },
  groupLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  productItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  prodHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  prodTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
  },
  chatThread: {
    gap: 10,
    marginBottom: 14,
  },
  chatBubble: {
    padding: 12,
    borderRadius: Radius.md,
    maxWidth: "92%",
  },
  chatBubbleUser: {
    alignSelf: "flex-end",
    backgroundColor: C.emerald,
  },
  chatBubbleAssistant: {
    alignSelf: "flex-start",
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
  },
  chatText: {
    fontSize: 14,
    color: C.dark,
    lineHeight: 20,
  },
  chatTextUser: {
    color: "#FFFFFF",
  },
  chatSource: {
    fontSize: 11,
    color: C.muted,
    marginTop: 6,
    fontWeight: "600",
  },
  chatComposer: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  chatInput: {
    flex: 1,
    minHeight: 44,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    fontSize: 14,
    color: C.dark,
  },
  inputRow: {
    flexDirection: "row",
    gap: 12,
  },
  draftBox: {
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: C.amberTint,
    borderWidth: 1,
    borderColor: "rgba(180, 83, 9, 0.25)",
    marginBottom: 14,
    gap: 8,
  },
  labRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  privacyFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 8,
  },
  privacyFooterText: {
    fontSize: 12,
    color: C.muted,
  },
});
