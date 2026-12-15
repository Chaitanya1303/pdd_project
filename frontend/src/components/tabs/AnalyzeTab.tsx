import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Image as RNImage,
  Linking,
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
  Copy,
  Droplets,
  ExternalLink,
  FileText,
  FlaskConical,
  Layers,
  MessageSquare,
  Package,
  RefreshCw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react-native";
import { useApp } from "../../context/AppContext";
import { useTheme, useThemedStyles } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { buildBiomarkerSkinHairInsights } from "../../domain/biomarkerInsights";
import { NUTRITION_CATALOG, ROUTINE_CATALOG } from "../../domain/catalog";
import {
  getAmazonSearchUrl,
  getFlipkartSearchUrl,
  recommendProductsForAnalysis,
} from "../../domain/productRecommendations";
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
  getNutritionInsights,
  getSignedPrivatePhotoUrl,
  saveRemoteConsent,
  saveRemoteLabEntry,
  saveRemoteProductEntry,
  uploadPrivatePhotoEntry,
} from "../../services/api";
import { Fonts, Radius, Space, type ThemePalette } from "../../theme/tokens";
import {
  capturePhotoFromCamera,
  pickImageFromLibrary,
  pickPdfDocument,
  showAlert,
} from "../../utils/mediaPicker";
import {
  AiThinkingDots,
  DnaHelixLoader,
  MolecularLoader,
  ScanningOverlay,
  TermTooltip,
} from "../ui/BioLoaders";
import { HorizontalBar, SkeletonBlock } from "../ui/Charts";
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
  prompt?: string;
}

export function AnalyzeTab({
  activeSection,
  onChangeSection,
}: {
  activeSection?: AnalyzeSection;
  onChangeSection?: (s: AnalyzeSection) => void;
}) {
  const { data, update, updateProfile, setTab } = useApp();
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useToast();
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
  const [compareSplit, setCompareSplit] = useState(50);
  const [dragActive, setDragActive] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [analyzingPhotoId, setAnalyzingPhotoId] = useState<string | null>(null);
  const [aiError, setAiError] = useState("");

  // Product journal state
  const [prodName, setProdName] = useState("");
  const [prodIngredients, setProdIngredients] = useState("");
  const [prodReaction, setProdReaction] = useState<ReactionType>("none");
  const [prodNotes, setProdNotes] = useState("");
  const [prodErr, setProdErr] = useState("");
  const [savingProd, setSavingProd] = useState(false);

  // GLOWTICS AI Assistant state
  const [chatInput, setChatInput] = useState("");
  const [assistantTyping, setAssistantTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Welcome to GLOWTICS AI. Ask about your skin observations, hair care, uploaded blood reports, nutritional gaps, or 28-day habit trends. All responses distinguish measured records from AI observations.",
      source: "GLOWTICS Bio-Intelligence",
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
    setAnalyzingPhotoId(entry.id);
    setAiError("");
    try {
      const profileSignals = [
        ...data.profile.concerns.map((c) => c.replace(/_/g, " ")),
        data.profile.age ? `age:${data.profile.age}` : "",
        data.profile.biologicalSex ? `sex:${data.profile.biologicalSex}` : "",
        data.profile.skinType ? `skinType:${data.profile.skinType}` : "",
        data.profile.scalpType ? `scalpType:${data.profile.scalpType}` : "",
        data.profile.hairTexture ? `hairTexture:${data.profile.hairTexture}` : "",
        ...(data.profile.healthConditions || []).map((c) => `condition:${c}`),
        data.profile.medications ? `medications:${data.profile.medications}` : "",
        data.profile.sunExposure ? `sunExposure:${data.profile.sunExposure}` : "",
        data.profile.currentProductsNote ? `currentProducts:${data.profile.currentProductsNote}` : "",
      ].filter(Boolean);
      const res = await analyzePhotoObservation({
        analysisType: entry.category,
        diagnosticAnswers: profileSignals,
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
      showToast("AI photo observation ready", "success");
    } catch (e: any) {
      setAiError(e?.message || "Optional AI observation could not complete.");
      showToast("AI observation could not complete", "error");
    } finally {
      setAiLoading(false);
      setAnalyzingPhotoId(null);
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

  const answerAssistantQuery = async (rawQ: string, isRegenerate = false) => {
    const q = rawQ.trim();
    if (!q) return;
    if (!isRegenerate) {
      setChatMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: q }]);
      setChatInput("");
    }
    setAssistantTyping(true);

    try {
      const lower = q.toLowerCase();
      let reply = "";
      let source = "GLOWTICS Grounded Rules";

      if (lower.includes("nutrition") || lower.includes("meal") || lower.includes("deficien") || lower.includes("diet")) {
        const todayMeals = data.checkIns.find((c) => !c.isExample && c.localDate === today)?.meals || [];
        if (todayMeals.length > 0) {
          try {
            const aiNut = await getNutritionInsights({
              breakfast: todayMeals,
              lunch: [],
              dinner: [],
              snacks: [],
            });
            if (aiNut?.nutritionFeedback) {
              reply = `${aiNut.nutritionFeedback} Suggestions: ${(aiNut.suggestions || []).join(" · ")}`;
              source = "Supabase AI Nutrition Edge Function";
            }
          } catch {
            // Fall back to deterministic catalog below
          }
        }
        if (!reply) {
          const top = meals.slice(0, 2).map((m) => `${m.title} (${m.reason})`).join("; ");
          reply = top
            ? `Based on your preferences, sample meal ideas include: ${top}. Note: GlowTics never infers vitamin deficiencies without confirmed lab records.`
            : "No sample meals matched all combined filters. Adjust preferences in Nutrition or Profile.";
          source = "Reviewed Nutrition Catalog";
        }
      } else if (lower.includes("blood") || lower.includes("lab") || lower.includes("biomarker")) {
        if (data.labDocuments.length === 0) {
          reply =
            "No confirmed blood report values are stored yet. Enable the Blood Report prototype and confirm printed lab values to inspect them here — GlowTics never invents or diagnoses lab values.";
        } else {
          reply = `You have ${data.labDocuments.length} confirmed lab record(s): ${data.labDocuments
            .slice(0, 4)
            .map((d) => `${d.analyte}: ${d.value} ${d.unit} (printed range: ${d.printedRange || "none"})`)
            .join("; ")}. Discuss abnormal values with a qualified clinician.`;
        }
        source = "Confirmed Lab Records";
      } else if (lower.includes("skin")) {
        const skinPhotos = data.photoJournal.filter((p) => p.category === "skin");
        const obs = skinPhotos.find((p) => p.aiObservation)?.aiObservation;
        const topRoutine = routines[0];
        reply = `${obs ? `Latest AI observation (non-diagnostic): ${obs} ` : ""}You have ${skinPhotos.length} private skin entry/entries and ${data.products.length} logged product(s). Recommended low-risk step: ${topRoutine?.title || "Use a gentle fragrance-free cleanser"}.`;
        source = "Skin Intelligence & Routine Catalog";
      } else if (lower.includes("hair") || lower.includes("scalp")) {
        const hairPhotos = data.photoJournal.filter((p) => p.category === "hair");
        const obs = hairPhotos.find((p) => p.aiObservation)?.aiObservation;
        reply = `${obs ? `Latest AI hair observation (non-diagnostic): ${obs} ` : ""}You have ${hairPhotos.length} private hair/scalp photo(s). Gentle scalp care: massage gently with fingertips using lukewarm water and avoid harsh sulfates if sensitive.`;
        source = "Hair Intelligence & MedlinePlus Guidance";
      } else {
        reply = `${pattern.message} (${pattern.reason}) ${pattern.limitations}`;
        source = `Rules Engine v${pattern.ruleVersion}`;
      }

      setChatMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: reply, source, prompt: q },
      ]);
    } finally {
      setAssistantTyping(false);
    }
  };

  const handleCopyMessage = (msg: ChatMsg) => {
    if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(msg.text).catch(() => {});
    }
    setCopiedId(msg.id);
    showToast("Copied to clipboard", "success");
    setTimeout(() => setCopiedId(null), 1500);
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
    const latestObservation = items.find((p) => p.aiObservation)?.aiObservation || "";
    const profileContextText = [
      data.profile.skinType,
      data.profile.scalpType,
      data.profile.hairTexture,
      data.profile.sunExposure ? `${data.profile.sunExposure} sun` : "",
      ...(data.profile.healthConditions || []),
    ]
      .filter(Boolean)
      .join(" ");
    const recommendedProducts = recommendProductsForAnalysis({
      category,
      observationText: latestObservation,
      concerns: data.profile.concerns,
      allergies: data.profile.allergies,
      profileContextText,
      limit: 4,
    });
    const openShopLink = async (url: string) => {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }
      await Linking.openURL(url).catch(() => {
        showToast("Could not open shopping link", "error");
      });
    };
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
                <Sparkles size={19} color={C.mint} />
              ) : (
                <Droplets size={19} color={C.teal} />
              )}
              <Text style={styles.cardTitle}>
                {category === "skin" ? "Skin Intelligence" : "Hair & Scalp Intelligence"}
              </Text>
            </View>
            <Text style={styles.copy}>
              Photos are optional and stored privately in your account vault. Use consistent
              lighting for side-by-side comparison. AI observations are informational, not clinical
              diagnoses.
            </Text>
            <View style={{ marginBottom: 10 }}>
              <TermTooltip
                term="TEWL / Barrier"
                explanation="Transepidermal water loss (TEWL) reflects how well the outer skin barrier retains moisture. Gentle cleansers and humectants help support comfort."
              />
            </View>

            <View style={styles.careItem}>
              <View style={styles.prodHeader}>
                <Text style={styles.careTitle}>Active Bio-Profile Context</Text>
                <TertiaryButton label="Edit in Profile" onPress={() => setTab("profile")} />
              </View>
              <Text style={styles.careStep}>
                Demographics:{" "}
                {data.profile.age ? `${data.profile.age} yrs` : "Age not set"}
                {data.profile.biologicalSex
                  ? ` · ${data.profile.biologicalSex.replace(/_/g, " ")}`
                  : ""}
              </Text>
              <Text style={styles.careStep}>
                Baseline:{" "}
                {category === "skin"
                  ? `Skin: ${data.profile.skinType || "Not set"} · Sun: ${
                      data.profile.sunExposure || "Not set"
                    }`
                  : `Scalp: ${data.profile.scalpType || "Not set"} · Texture: ${
                      data.profile.hairTexture || "Not set"
                    }`}
              </Text>
              <Text style={styles.careStep}>
                Health &amp; Habits:{" "}
                {data.profile.healthConditions && data.profile.healthConditions.length > 0
                  ? data.profile.healthConditions.join(", ")
                  : "No conditions listed"}
                {data.profile.medications ? ` · Meds: ${data.profile.medications}` : ""}
                {data.profile.allergies.length > 0
                  ? ` · Allergies: ${data.profile.allergies.join(", ")}`
                  : ""}
              </Text>
            </View>

            <View style={styles.consentRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.consentTitle}>Private photo journal consent</Text>
                <Text style={styles.consentSub}>v{CONSENT_VERSION} · Withdraw anytime.</Text>
              </View>
              <Switch
                value={photoConsent}
                onValueChange={(v) => toggleConsent("photo_journal", v)}
                trackColor={{ false: "rgba(255,255,255,0.16)", true: C.teal }}
                thumbColor={photoConsent ? C.lime : "#E5E7EB"}
              />
            </View>

            {photoConsent ? (
              <View style={styles.consentRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.consentTitle}>Optional AI photo observation</Text>
                  <Text style={styles.consentSub}>
                    Only runs when you tap Review photo. Non-diagnostic.
                  </Text>
                </View>
                <Switch
                  value={aiConsent}
                  onValueChange={(v) => toggleConsent("ai_photo_review", v)}
                  trackColor={{ false: "rgba(255,255,255,0.16)", true: C.teal }}
                  thumbColor={aiConsent ? C.lime : "#E5E7EB"}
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
              <View>
                {Platform.OS === "web" ? (
                  <View
                    {...({
                      onDragOver: (e: any) => {
                        e.preventDefault();
                        setDragActive(true);
                      },
                      onDragLeave: () => setDragActive(false),
                      onDrop: (e: any) => {
                        e.preventDefault();
                        setDragActive(false);
                        const file = e.dataTransfer?.files?.[0];
                        if (!file || typeof FileReader === "undefined") return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result !== "string") return;
                          const check = validateUploadFile({ dataUrl: reader.result, kind: "photo" });
                          if (!check.valid) {
                            setUploadErr(check.error || "Invalid photo file.");
                            return;
                          }
                          setUploadErr("");
                          setPreviewUri(reader.result);
                        };
                        reader.readAsDataURL(file);
                      },
                    } as any)}
                    style={{
                      borderWidth: 1.5,
                      borderStyle: "dashed",
                      borderColor: dragActive ? C.lime : C.borderMint,
                      backgroundColor: dragActive
                        ? "rgba(215, 245, 165, 0.12)"
                        : "rgba(165, 243, 209, 0.05)",
                      borderRadius: Radius.md,
                      padding: 14,
                      alignItems: "center",
                      marginBottom: 10,
                    }}
                  >
                    <Text style={{ color: C.mint, fontFamily: Fonts.body, fontWeight: "600", fontSize: 12.5 }}>
                      {dragActive
                        ? "Drop image to preview"
                        : "Drag & drop a photo here, or use the buttons below"}
                    </Text>
                  </View>
                ) : null}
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
              </View>
            )}
          </SectionCard>

          <SectionCard>
            <Text style={styles.cardTitle}>
              {category === "skin" ? "Personalized skincare habits" : "Personalized haircare & nutrition"}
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
            <SectionCard tone="teal" tilt>
              <Text style={styles.cardTitle}>Interactive Before / After Comparison</Text>
              <Text style={styles.consentSub}>
                Lighting, distance, and angle affect appearance even on the same day.
              </Text>
              {signedUrls[comparePair[0].id] && signedUrls[comparePair[1].id] ? (
                <View style={{ marginTop: 10, marginBottom: 10 }}>
                  <View
                    style={{
                      width: "100%",
                      height: 220,
                      borderRadius: Radius.md,
                      overflow: "hidden",
                      position: "relative",
                      borderWidth: 1,
                      borderColor: C.borderMint,
                    }}
                  >
                    <RNImage
                      source={{ uri: signedUrls[comparePair[1].id] }}
                      style={{ width: "100%", height: "100%", resizeMode: "cover" }}
                    />
                    <View
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        bottom: 0,
                        width: `${compareSplit}%`,
                        overflow: "hidden",
                        borderRightWidth: 2,
                        borderRightColor: C.lime,
                      }}
                    >
                      <RNImage
                        source={{ uri: signedUrls[comparePair[0].id] }}
                        style={{ width: "100%", height: "100%", resizeMode: "cover" }}
                      />
                    </View>
                  </View>
                  <View style={[styles.btnRow, { marginTop: 8, alignItems: "center" }]}>
                    {[25, 50, 75].map((pct) => (
                      <Chip
                        key={pct}
                        label={`${pct}%`}
                        selected={compareSplit === pct}
                        onPress={() => setCompareSplit(pct)}
                      />
                    ))}
                    {Platform.OS === "web" ? (
                      <input
                        type="range"
                        min={5}
                        max={95}
                        value={compareSplit}
                        onChange={(e) => setCompareSplit(Number(e.target.value))}
                        aria-label="Comparison split slider"
                        style={{ flex: 1, accentColor: C.mint }}
                      />
                    ) : null}
                  </View>
                </View>
              ) : null}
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
            <Text style={styles.cardTitle}>Analysis &amp; Photo History ({items.length})</Text>
            {aiLoading ? (
              <View style={{ marginBottom: 12 }}>
                <MolecularLoader label="Running non-diagnostic visual observation..." />
              </View>
            ) : null}
            {aiError ? (
              <View style={{ marginBottom: 10 }}>
                <StatusBadge label={aiError} tone="coral" />
              </View>
            ) : null}
            {items.length === 0 ? (
              <Text style={styles.copy}>
                No private {category} entries saved yet. Photos are optional.
              </Text>
            ) : (
              items.map((entry) => {
                const selectedForCompare = compareIds.includes(entry.id);
                return (
                  <View key={entry.id} style={styles.photoCard}>
                    {signedUrls[entry.id] ? (
                      <View style={{ position: "relative", overflow: "hidden", borderRadius: Radius.md }}>
                        <RNImage source={{ uri: signedUrls[entry.id] }} style={styles.savedThumb} />
                        {aiLoading && analyzingPhotoId === entry.id ? (
                          <ScanningOverlay label="Scanning surface..." />
                        ) : null}
                      </View>
                    ) : (
                      <View style={styles.thumbPlaceholder}>
                        <Camera size={22} color={C.muted} />
                      </View>
                    )}
                    <Text style={styles.photoDate}>
                      {new Date(entry.capturedAt).toLocaleString()}
                    </Text>
                    {entry.aiObservation ? (
                      <Text style={styles.aiObsText}>AI Observation: {entry.aiObservation}</Text>
                    ) : null}
                    <View style={styles.photoActions}>
                      <Chip
                        label={selectedForCompare ? "Selected" : "Compare"}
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
                          label={aiLoading ? "Analyzing..." : "Review photo"}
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

          <SectionCard tilt delayMs={140}>
            <View style={styles.rowHeader}>
              <ShoppingBag size={18} color={C.lime} />
              <Text style={styles.cardTitle}>
                {category === "skin"
                  ? "Recommended Skin Care — Buy Online"
                  : "Recommended Hair & Scalp Care — Buy Online"}
              </Text>
            </View>
            <View style={{ marginBottom: 10 }}>
              <StatusBadge
                label={
                  latestObservation
                    ? "Tailored to your latest AI analysis"
                    : "Run Review photo to tailor to your analysis"
                }
                tone={latestObservation ? "teal" : "neutral"}
              />
            </View>
            <Text style={styles.copy}>
              Non-prescription care options matched to your {category} observations. Tap Amazon or
              Flipkart to compare prices and buy online.
            </Text>
            {recommendedProducts.map((prod) => (
              <View key={prod.id} style={styles.careItem}>
                <View style={styles.rowHeader}>
                  <ExternalLink size={14} color={C.mint} />
                  <Text style={[styles.careTitle, { flex: 1 }]}>{prod.name}</Text>
                </View>
                <Text style={styles.careMeta}>{prod.matchedReason}</Text>
                <Text style={styles.careStep}>{prod.bestFor}</Text>
                <Text style={[styles.consentSub, { marginTop: 4, marginBottom: 8 }]}>
                  Key ingredients: {prod.keyIngredients.join(", ")}
                </Text>
                {prod.allergyWarning ? (
                  <View style={{ marginBottom: 8 }}>
                    <StatusBadge label={prod.allergyWarning} tone="amber" />
                  </View>
                ) : null}
                <View style={styles.btnRow}>
                  <PrimaryButton
                    label="Buy on Amazon"
                    onPress={() => openShopLink(getAmazonSearchUrl(prod.searchQuery))}
                    style={{ flex: 1 }}
                  />
                  <SecondaryButton
                    label="Buy on Flipkart"
                    onPress={() => openShopLink(getFlipkartSearchUrl(prod.searchQuery))}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ))}
          </SectionCard>
        </View>
      </View>
    );
  };

  const renderGapAnalyzer = () => {
    const flaggedCount = data.products.filter(
      (p) =>
        checkProductCompatibility(p.ingredientList, data.profile.allergies).status ===
        "possible_match"
    ).length;

    const gaps: Array<{ title: string; detail: string; actionLabel?: string; onAction?: () => void }> =
      [];
    if (data.profile.allergies.length === 0) {
      gaps.push({
        title: "Allergy profile missing",
        detail: "Ingredient compatibility cannot detect potential allergens until allergies are listed.",
        actionLabel: "Set allergies",
        onAction: () => setTab("profile"),
      });
    }
    if (coverage.loggedInWindow < 14) {
      gaps.push({
        title: `Insufficient check-in pairs (${pattern.totalPairs}/14)`,
        detail: "Log sleep and next-day symptoms across at least 14 paired days to evaluate patterns.",
        actionLabel: "Log today",
        onAction: () => setTab("home"),
      });
    }
    if (data.labDocuments.length === 0) {
      gaps.push({
        title: "No confirmed blood report biomarkers",
        detail: "Optional lab values are missing; GLOWTICS will not estimate deficiencies.",
        actionLabel: "Open Blood Report",
        onAction: () => setSubTab("lab"),
      });
    }
    if (flaggedCount > 0) {
      gaps.push({
        title: `${flaggedCount} product(s) matched stated allergies`,
        detail: "Review labels carefully and patch-test before continuing use.",
      });
    }

    return (
      <View style={isWebWide ? styles.twoCol : undefined}>
        <View style={isWebWide ? styles.col : undefined}>
          <SectionCard>
            <View style={styles.rowHeader}>
              <Layers size={19} color={C.mint} />
              <Text style={styles.cardTitle}>Bio-Intelligence Gap Analyzer</Text>
            </View>
            <Text style={styles.copy}>
              Clearly separates measured user records from missing information across habits,
              products, nutrition, and labs.
            </Text>
            <View style={{ marginBottom: 10 }}>
              <TermTooltip
                term="Synonym Matching"
                explanation="Checks ingredient lists against known INCI aliases and common synonyms for your stated allergens, flagging possible matches for patch-testing."
              />
            </View>

            <HorizontalBar
              label="28-day check-in coverage (measured)"
              valueText={`${coverage.loggedInWindow}/28 days`}
              ratio={coverage.loggedInWindow / 28}
            />
            <HorizontalBar
              label="Sleep/symptom pattern readiness"
              valueText={`${Math.min(14, pattern.totalPairs)}/14 pairs`}
              ratio={pattern.totalPairs / 14}
              color={pattern.qualified ? C.lime : C.teal}
            />
            <HorizontalBar
              label="Allergy & compatibility baseline"
              valueText={data.profile.allergies.length > 0 ? "Configured" : "Not set"}
              ratio={data.profile.allergies.length > 0 ? 1 : 0.25}
              color={data.profile.allergies.length > 0 ? C.mint : C.amber}
            />
            <HorizontalBar
              label="Confirmed lab biomarkers"
              valueText={`${data.labDocuments.length} verified`}
              ratio={data.labDocuments.length > 0 ? 1 : 0.15}
              color={data.labDocuments.length > 0 ? C.mint : C.amber}
            />

            {gaps.map((g, i) => (
              <View key={i} style={styles.gapRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.gapTitle}>{g.title}</Text>
                  <Text style={styles.gapDetail}>{g.detail}</Text>
                </View>
                {g.actionLabel && g.onAction ? (
                  <TertiaryButton label={g.actionLabel} onPress={g.onAction} />
                ) : null}
              </View>
            ))}
          </SectionCard>

          <SectionCard>
            <View style={styles.rowHeader}>
              <Package size={19} color={C.teal} />
              <Text style={styles.cardTitle}>Log product &amp; ingredients</Text>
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
            <Text style={styles.cardTitle}>Compatibility &amp; reaction log ({data.products.length})</Text>
            {data.products.length === 0 ? (
              <Text style={styles.copy}>
                No products logged yet. Add a product to check ingredients against your stated
                allergies.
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
      <View style={isWebWide ? { flex: 1.35 } : undefined}>
        <SectionCard>
          <View style={styles.rowHeader}>
            <MessageSquare size={19} color={C.mint} />
            <Text style={styles.cardTitle}>GLOWTICS AI Assistant</Text>
          </View>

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
                  style={[styles.chatText, msg.role === "user" ? styles.chatTextUser : null]}
                >
                  {msg.text}
                </Text>
                {msg.source ? <Text style={styles.chatSource}>Source: {msg.source}</Text> : null}
                {msg.role === "assistant" && msg.prompt ? (
                  <View style={styles.msgActions}>
                    <TertiaryButton
                      label={copiedId === msg.id ? "Copied" : "Copy"}
                      onPress={() => handleCopyMessage(msg)}
                    />
                    <TertiaryButton
                      label="Regenerate"
                      onPress={() => answerAssistantQuery(msg.prompt!, true)}
                    />
                  </View>
                ) : null}
              </View>
            ))}
            {assistantTyping ? (
              <View style={[styles.chatBubble, styles.chatBubbleAssistant, { gap: 8 }]}>
                <AiThinkingDots />
                <SkeletonBlock height={12} width="70%" />
              </View>
            ) : null}
          </View>

          <View style={styles.chatComposer}>
            <TextInput
              value={chatInput}
              onChangeText={setChatInput}
              placeholder="Ask GLOWTICS AI about your skin, hair, blood report, or nutrition..."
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

      <View style={isWebWide ? { flex: 0.65 } : undefined}>
        <SectionCard>
          <View style={styles.rowHeader}>
            <Send size={16} color={C.mint} />
            <Text style={styles.cardTitle}>Suggested Prompts</Text>
          </View>
          {[
            "Analyze my skin health",
            "Explain my blood report",
            "Suggest a balanced nutrition plan",
            "Help me understand my hair health",
            "Explain nutritional deficiencies",
          ].map((prompt) => (
            <SecondaryButton
              key={prompt}
              label={prompt}
              onPress={() => answerAssistantQuery(prompt)}
              style={{ marginBottom: 8, alignItems: "flex-start" }}
            />
          ))}
          <View style={styles.msgActions}>
            <Copy size={12} color={C.muted} />
            <RefreshCw size={12} color={C.muted} />
            <Text style={styles.consentSub}>Copy or regenerate any response</Text>
          </View>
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
          Disabled by default. Extracts and stores user-confirmed values, units, report dates, and
          printed laboratory reference ranges only — never fabricates biomarkers or infers medical
          diagnoses.
        </Text>
        <View style={styles.consentRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.consentTitle}>Enable Blood Report Intelligence</Text>
            <Text style={styles.consentSub}>Opt-in for personal biomarker tracking.</Text>
          </View>
          <Switch
            value={labEnabled}
            onValueChange={(v) => toggleConsent("lab_prototype", v)}
            trackColor={{ false: "rgba(255,255,255,0.16)", true: C.teal }}
            thumbColor={labEnabled ? C.lime : "#E5E7EB"}
          />
        </View>
      </SectionCard>

      {labEnabled ? (
        <View style={isWebWide ? styles.twoCol : undefined}>
          <View style={isWebWide ? styles.col : undefined}>
            <SectionCard>
              <View style={styles.rowHeader}>
                <FileText size={18} color={C.mint} />
                <Text style={styles.cardTitle}>Upload Lab PDF / Image or Enter Manually</Text>
              </View>
              {labStatusMsg ? (
                <View style={{ marginBottom: 10 }}>
                  <StatusBadge label={labStatusMsg} tone="teal" />
                </View>
              ) : null}
              <SecondaryButton
                label={extractingLab ? "Processing lab document..." : "Upload Blood Report (PDF / Image)"}
                disabled={extractingLab}
                onPress={handleExtractLabFile}
                style={{ marginBottom: 14 }}
              />
              {extractingLab ? (
                <View style={{ marginBottom: 14 }}>
                  <DnaHelixLoader label="Extracting printed biomarkers..." />
                </View>
              ) : null}
              <View style={{ marginBottom: 10 }}>
                <TermTooltip
                  term="Ferritin & Reference Ranges"
                  explanation="Lab reference ranges vary by laboratory method and demographic. GLOWTICS displays only values you verify and never invents missing analytes."
                />
              </View>
              {labDrafts.map((draft, idx) => (
                <View key={idx} style={styles.draftBox}>
                  <StatusBadge label="Unconfirmed OCR draft — verify decimals & units" tone="amber" />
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
                        label="Measured value"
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
                label="Biomarker / Analyte"
                value={labAnalyte}
                onChangeText={setLabAnalyte}
                placeholder="e.g., Ferritin"
                error={labErrors.analyte}
              />
              <View style={styles.inputRow}>
                <View style={{ flex: 1 }}>
                  <FieldInput
                    label="Measured value"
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
              <PrimaryButton label="Confirm & save biomarker" onPress={() => handleConfirmLabRow()} />
            </SectionCard>
          </View>

          <View style={isWebWide ? styles.col : undefined}>
            <SectionCard>
              <Text style={styles.cardTitle}>Biomarker Dashboard ({data.labDocuments.length})</Text>
              {data.labDocuments.length === 0 ? (
                <Text style={styles.copy}>
                  No confirmed biomarkers yet. Extracted values require your confirmation before
                  appearing here.
                </Text>
              ) : (
                data.labDocuments.map((doc) => (
                  <View key={doc.id} style={styles.labRow}>
                    <View style={styles.prodHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.prodTitle}>
                          {doc.analyte} — {doc.value} {doc.unit}
                        </Text>
                        <Text style={styles.photoDate}>
                          Date: {doc.reportDate || "—"} · Printed range:{" "}
                          {doc.printedRange || "Not entered"}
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
                    <HorizontalBar
                      label="User-confirmed lab entry"
                      valueText={`${doc.value} ${doc.unit}`}
                      ratio={0.75}
                      color={C.teal}
                    />
                  </View>
                ))
              )}
            </SectionCard>

            {data.labDocuments.length > 0 ? (
              <SectionCard tone="teal" tilt delayMs={120}>
                <View style={styles.rowHeader}>
                  <Sparkles size={18} color={C.lime} />
                  <Text style={styles.cardTitle}>
                    Internal Cause → Skin &amp; Hair Care Insights
                  </Text>
                </View>
                <Text style={styles.copy}>
                  Educational explanation of how your confirmed blood biomarkers can connect
                  internally to skin and hair behavior. Discuss clinical diagnosis with a doctor.
                </Text>
                {buildBiomarkerSkinHairInsights(data.labDocuments).map((item) => (
                  <View key={`insight-${item.id}`} style={styles.careItem}>
                    <View style={[styles.prodHeader, { marginBottom: 6 }]}>
                      <Text style={[styles.careTitle, { flex: 1 }]}>
                        {item.analyte} ({item.valueText})
                      </Text>
                      <StatusBadge
                        label={item.rangeStatusLabel}
                        tone={
                          item.rangeStatus === "outside_printed"
                            ? "amber"
                            : item.rangeStatus === "within_printed"
                            ? "teal"
                            : "neutral"
                        }
                      />
                    </View>
                    <Text style={styles.careStep}>
                      <Text style={{ fontWeight: "700", color: C.mint }}>Internal mechanism: </Text>
                      {item.internalCause}
                    </Text>
                    <Text style={[styles.careStep, { marginTop: 4 }]}>{item.skinImpact}</Text>
                    <Text style={[styles.careStep, { marginTop: 4 }]}>{item.hairImpact}</Text>
                  </View>
                ))}
              </SectionCard>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Bio-Intelligence Studio</Text>
      <Text style={styles.subtitle}>
        Skin, hair, blood report analytics, gap analyzer, and GLOWTICS AI assistant.
      </Text>

      <View style={styles.tabRow}>
        <Chip label="Skin" selected={subTab === "skin"} onPress={() => setSubTab("skin")} />
        <Chip label="Hair" selected={subTab === "hair"} onPress={() => setSubTab("hair")} />
        <Chip label="Blood Report" selected={subTab === "lab"} onPress={() => setSubTab("lab")} />
        <Chip label="Gap Analyzer" selected={subTab === "gaps"} onPress={() => setSubTab("gaps")} />
        <Chip
          label="AI Assistant"
          selected={subTab === "assistant"}
          onPress={() => setSubTab("assistant")}
        />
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

const createStyles = (C: ThemePalette) =>
  StyleSheet.create({
  container: {
    padding: Space.sm,
    paddingBottom: Space.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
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
    backgroundColor: "rgba(255,255,255,0.04)",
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
    color: C.mint,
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
    backgroundColor: "rgba(255,255,255,0.04)",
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
    color: C.mint,
    backgroundColor: "rgba(165, 243, 209, 0.12)",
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
    padding: 13,
    borderRadius: Radius.md,
    maxWidth: "92%",
  },
  chatBubbleUser: {
    alignSelf: "flex-end",
    backgroundColor: C.darkEmerald,
    borderWidth: 1,
    borderColor: C.borderMint,
  },
  chatBubbleAssistant: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: C.border,
  },
  chatText: {
    fontSize: 14,
    color: C.dark,
    lineHeight: 20,
  },
  chatTextUser: {
    color: C.mint,
    fontWeight: "600",
  },
  chatSource: {
    fontSize: 11,
    color: C.muted,
    marginTop: 6,
    fontWeight: "600",
  },
  msgActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  chatComposer: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  chatInput: {
    flex: 1,
    minHeight: 46,
    backgroundColor: "rgba(7, 27, 25, 0.72)",
    borderWidth: 1,
    borderColor: C.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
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
    borderColor: "rgba(252, 211, 77, 0.25)",
    marginBottom: 14,
    gap: 8,
  },
  labRow: {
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
