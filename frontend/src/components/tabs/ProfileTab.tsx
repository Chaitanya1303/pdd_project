import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { AlertTriangle, Bell, Download, FileText, ShieldCheck, User } from "lucide-react-native";
import { useApp } from "../../context/AppContext";
import { useTheme, useThemedStyles } from "../../context/ThemeContext";
import { CONSENT_VERSION } from "../../domain/rulesEngine";
import type { ConcernId, DietPreferenceId, GoalId, WellnessProfile } from "../../domain/types";
import { saveRemoteConsent } from "../../services/api";
import { Fonts, Radius, Space, type ThemePalette } from "../../theme/tokens";
import { showAlert } from "../../utils/mediaPicker";
import { buildBioReportPdfBytes, buildBioReportSummaryText } from "../../utils/pdfReport";
import {
  Chip,
  FieldInput,
  PrimaryButton,
  SecondaryButton,
  SectionCard,
  StatusBadge,
  TertiaryButton,
} from "../ui/Primitives";

const GOALS: Array<{ id: GoalId; label: string }> = [
  { id: "calm_breakouts", label: "Calm breakouts" },
  { id: "barrier_hydration", label: "Barrier hydration" },
  { id: "scalp_comfort", label: "Scalp comfort" },
  { id: "balanced_habits", label: "Balanced daily habits" },
];

const DIETS: Array<{ id: DietPreferenceId; label: string }> = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "dairy_free", label: "Dairy-free" },
  { id: "gluten_free", label: "Gluten-free" },
  { id: "nut_free", label: "Nut-free" },
];

const SEX_OPTIONS: Array<{ id: NonNullable<WellnessProfile["biologicalSex"]>; label: string }> = [
  { id: "female", label: "Female" },
  { id: "male", label: "Male" },
  { id: "other", label: "Other" },
  { id: "prefer_not_to_say", label: "Prefer not to say" },
];

const SKIN_TYPES: Array<{ id: NonNullable<WellnessProfile["skinType"]>; label: string }> = [
  { id: "oily", label: "Oily" },
  { id: "dry", label: "Dry" },
  { id: "combination", label: "Combination" },
  { id: "normal", label: "Normal" },
  { id: "sensitive", label: "Sensitive" },
];

const SCALP_TYPES: Array<{ id: NonNullable<WellnessProfile["scalpType"]>; label: string }> = [
  { id: "oily", label: "Oily" },
  { id: "dry", label: "Dry" },
  { id: "balanced", label: "Balanced" },
  { id: "flaky_sensitive", label: "Flaky / Sensitive" },
];

const HAIR_TEXTURES: Array<{ id: NonNullable<WellnessProfile["hairTexture"]>; label: string }> = [
  { id: "straight", label: "Straight" },
  { id: "wavy", label: "Wavy" },
  { id: "curly", label: "Curly" },
  { id: "coily", label: "Coily" },
];

const CONCERNS: Array<{ id: ConcernId; label: string }> = [
  { id: "acne_blemishes", label: "Acne & blemishes" },
  { id: "dryness_flaking", label: "Dryness / flaking" },
  { id: "oiliness", label: "Oiliness" },
  { id: "sensitivity_redness", label: "Sensitivity / redness" },
  { id: "scalp_dryness", label: "Scalp dryness" },
  { id: "hair_shedding", label: "Hair shedding" },
];

const SUN_OPTIONS: Array<{ id: NonNullable<WellnessProfile["sunExposure"]>; label: string }> = [
  { id: "low", label: "Low" },
  { id: "moderate", label: "Moderate" },
  { id: "high", label: "High" },
];

export function ProfileTab() {
  const { data, updateProfile, deleteAllPersonalData, reset, userProfile } = useApp();
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { width } = useWindowDimensions();
  const isWebWide = Platform.OS === "web" && width >= 860;

  const [editingPrefs, setEditingPrefs] = useState(false);
  const [nameInput, setNameInput] = useState(data.profile.name);
  const [allergiesInput, setAllergiesInput] = useState(data.profile.allergies.join(", "));
  const [ageInput, setAgeInput] = useState(data.profile.age ? String(data.profile.age) : "");
  const [conditionsInput, setConditionsInput] = useState(
    (data.profile.healthConditions || []).join(", ")
  );
  const [medicationsInput, setMedicationsInput] = useState(data.profile.medications || "");
  const [productsInput, setProductsInput] = useState(data.profile.currentProductsNote || "");
  const [savedNotice, setSavedNotice] = useState("");
  const [exportJsonPreview, setExportJsonPreview] = useState<string | null>(null);
  const [deletingData, setDeletingData] = useState(false);

  const toggleGoal = (id: GoalId) => {
    const curr = data.profile.goals;
    const next = curr.includes(id) ? curr.filter((g) => g !== id) : [...curr, id];
    updateProfile({ goals: next.length > 0 ? next : ["balanced_habits"] });
  };

  const toggleDiet = (id: DietPreferenceId) => {
    const curr = data.profile.dietPreferences;
    const next = curr.includes(id) ? curr.filter((d) => d !== id) : [...curr, id];
    updateProfile({ dietPreferences: next });
  };

  const toggleConcern = (id: ConcernId) => {
    const curr = data.profile.concerns;
    const next = curr.includes(id) ? curr.filter((c) => c !== id) : [...curr, id];
    updateProfile({ concerns: next });
  };

  const saveBioDetails = () => {
    const parsedAge = ageInput.trim() ? Number(ageInput.trim()) : null;
    const age =
      parsedAge !== null && Number.isFinite(parsedAge) && parsedAge >= 10 && parsedAge <= 110
        ? Math.round(parsedAge)
        : null;
    const healthConditions = conditionsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    updateProfile({
      age,
      healthConditions,
      medications: medicationsInput.trim(),
      currentProductsNote: productsInput.trim(),
      profileSetupCompleted: true,
    });
    setSavedNotice("Bio-profile details saved & synced to analysis.");
  };

  const saveProfileEdits = () => {
    const allergies = allergiesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    updateProfile({ name: nameInput.trim(), allergies });
    setEditingPrefs(false);
    setSavedNotice("Profile and allergy preferences updated.");
  };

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

  const handleExportData = () => {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      account: userProfile,
      ...data,
      photoJournal: data.photoJournal.map(({ previewDataUrl: _omit, ...rest }) => rest),
    };
    const json = JSON.stringify(exportPayload, null, 2);

    if (Platform.OS === "web" && typeof document !== "undefined") {
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `glowtics-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSavedNotice("Downloaded your JSON export.");
      return;
    }

    setExportJsonPreview(json);
    setSavedNotice("JSON export ready below.");
  };

  const handleDownloadPdf = async () => {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const pdfBytes = buildBioReportPdfBytes(data, userProfile?.email);
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `glowtics-issues-solutions-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSavedNotice("Downloaded your Issues & Solutions PDF report.");
      return;
    }

    const summary = buildBioReportSummaryText(data, userProfile?.email);
    await Share.share({
      title: "GLOWTICS Bio-Intelligence Report",
      message: summary,
    }).catch(() => {});
    setSavedNotice("Report summary ready to share/save.");
  };

  const handleDeleteAllData = () => {
    showAlert(
      "Delete all personal data?",
      "This permanently deletes your check-ins, private photos, product logs, and lab records from your account.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete everything",
          style: "destructive",
          onPress: async () => {
            setDeletingData(true);
            try {
              await deleteAllPersonalData();
              setSavedNotice("All personal records and private photos were deleted.");
            } catch (e: any) {
              showAlert("Error", e?.message || "Failed to delete all records.");
            } finally {
              setDeletingData(false);
            }
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    showAlert("Sign out?", "Sign out and clear cached local data from this device?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: reset },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Profile &amp; Settings</Text>
      <Text style={styles.subtitle}>
        Manage your wellness goals, allergies, reminders, consents, and personal data.
      </Text>

      {savedNotice ? (
        <View style={{ marginBottom: 12 }}>
          <StatusBadge label={savedNotice} tone="green" />
        </View>
      ) : null}

      <View style={isWebWide ? styles.twoCol : undefined}>
        <View style={isWebWide ? styles.col : undefined}>
          <SectionCard>
            <View style={styles.rowHeader}>
              <User size={18} color={C.emerald} />
              <Text style={styles.cardTitle}>Account &amp; goals</Text>
            </View>
            <Text style={styles.copy}>
              Name: {data.profile.name || "Not set"} · Email: {userProfile?.email || "Local"} ·
              Member since {data.profile.memberSince}
            </Text>

            <Text style={styles.groupLabel}>Goals</Text>
            <View style={styles.chipWrap}>
              {GOALS.map((g) => (
                <Chip
                  key={g.id}
                  label={g.label}
                  selected={data.profile.goals.includes(g.id)}
                  onPress={() => toggleGoal(g.id)}
                />
              ))}
            </View>

            <Text style={styles.groupLabel}>Dietary preferences</Text>
            <View style={styles.chipWrap}>
              {DIETS.map((d) => (
                <Chip
                  key={d.id}
                  label={d.label}
                  selected={data.profile.dietPreferences.includes(d.id)}
                  onPress={() => toggleDiet(d.id)}
                />
              ))}
            </View>

            {editingPrefs ? (
              <View style={styles.editBox}>
                <FieldInput label="Display name" value={nameInput} onChangeText={setNameInput} />
                <FieldInput
                  label="Known allergies (comma-separated)"
                  value={allergiesInput}
                  onChangeText={setAllergiesInput}
                  placeholder="e.g., fragrance, peanuts, dairy"
                />
                <View style={styles.btnRow}>
                  <PrimaryButton label="Save changes" onPress={saveProfileEdits} style={{ flex: 1 }} />
                  <TertiaryButton label="Cancel" onPress={() => setEditingPrefs(false)} />
                </View>
              </View>
            ) : (
              <View>
                <Text style={styles.copy}>
                  Allergies:{" "}
                  {data.profile.allergies.length > 0
                    ? data.profile.allergies.join(", ")
                    : "None stated (unverified)"}
                </Text>
                <SecondaryButton
                  label="Edit name & allergies"
                  onPress={() => {
                    setNameInput(data.profile.name);
                    setAllergiesInput(data.profile.allergies.join(", "));
                    setEditingPrefs(true);
                  }}
                />
              </View>
            )}
          </SectionCard>

          <SectionCard>
            <View style={styles.rowHeader}>
              <User size={18} color={C.emerald} />
              <Text style={styles.cardTitle}>
                Bio-Profile Details (Used in Skin &amp; Hair Analysis)
              </Text>
            </View>
            <Text style={styles.copy}>
              Demographics, baseline traits, health context, and sun habits directly guide your
              Skin, Hair, Gap Analyzer, and product suggestions.
            </Text>

            <FieldInput
              label="Age"
              value={ageInput}
              onChangeText={setAgeInput}
              keyboardType="number-pad"
              placeholder="e.g., 24"
            />

            <Text style={styles.groupLabel}>Biological sex</Text>
            <View style={styles.chipWrap}>
              {SEX_OPTIONS.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={data.profile.biologicalSex === opt.id}
                  onPress={() =>
                    updateProfile({
                      biologicalSex: data.profile.biologicalSex === opt.id ? "" : opt.id,
                    })
                  }
                />
              ))}
            </View>

            <Text style={styles.groupLabel}>Skin type</Text>
            <View style={styles.chipWrap}>
              {SKIN_TYPES.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={data.profile.skinType === opt.id}
                  onPress={() =>
                    updateProfile({ skinType: data.profile.skinType === opt.id ? "" : opt.id })
                  }
                />
              ))}
            </View>

            <Text style={styles.groupLabel}>Scalp type</Text>
            <View style={styles.chipWrap}>
              {SCALP_TYPES.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={data.profile.scalpType === opt.id}
                  onPress={() =>
                    updateProfile({ scalpType: data.profile.scalpType === opt.id ? "" : opt.id })
                  }
                />
              ))}
            </View>

            <Text style={styles.groupLabel}>Hair texture</Text>
            <View style={styles.chipWrap}>
              {HAIR_TEXTURES.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={data.profile.hairTexture === opt.id}
                  onPress={() =>
                    updateProfile({
                      hairTexture: data.profile.hairTexture === opt.id ? "" : opt.id,
                    })
                  }
                />
              ))}
            </View>

            <Text style={styles.groupLabel}>Top skin &amp; hair concerns</Text>
            <View style={styles.chipWrap}>
              {CONCERNS.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={data.profile.concerns.includes(opt.id)}
                  onPress={() => toggleConcern(opt.id)}
                />
              ))}
            </View>

            <Text style={styles.groupLabel}>Sun exposure</Text>
            <View style={styles.chipWrap}>
              {SUN_OPTIONS.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={data.profile.sunExposure === opt.id}
                  onPress={() =>
                    updateProfile({
                      sunExposure: data.profile.sunExposure === opt.id ? "" : opt.id,
                    })
                  }
                />
              ))}
            </View>

            <FieldInput
              label="Health conditions (e.g., PCOS, thyroid — comma-separated)"
              value={conditionsInput}
              onChangeText={setConditionsInput}
              placeholder="e.g., PCOS, Thyroid"
            />
            <FieldInput
              label="Current medications (optional)"
              value={medicationsInput}
              onChangeText={setMedicationsInput}
              placeholder="e.g., none"
            />
            <FieldInput
              label="Current products (optional)"
              value={productsInput}
              onChangeText={setProductsInput}
              placeholder="e.g., gentle cleanser, sunscreen"
            />
            <PrimaryButton label="Save Bio-Profile Details" onPress={saveBioDetails} />
          </SectionCard>

          <SectionCard>
            <View style={styles.rowHeader}>
              <Bell size={18} color={C.emerald} />
              <Text style={styles.cardTitle}>Reminders &amp; check-in counters</Text>
            </View>
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>Daily check-in reminder</Text>
                <Text style={styles.toggleSub}>Gentle prompt to log optional sleep or habits.</Text>
              </View>
              <Switch
                value={data.profile.reminders.dailyCheckInEnabled}
                onValueChange={(v) =>
                  updateProfile({
                    reminders: { ...data.profile.reminders, dailyCheckInEnabled: v },
                  })
                }
                trackColor={{ false: "rgba(255,255,255,0.16)", true: C.teal }}
                thumbColor={data.profile.reminders.dailyCheckInEnabled ? C.lime : "#E5E7EB"}
              />
            </View>
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>Optional weekly check-in counter</Text>
                <Text style={styles.toggleSub}>Missed days never count as failed health.</Text>
              </View>
              <Switch
                value={data.profile.reminders.streaksEnabled}
                onValueChange={(v) =>
                  updateProfile({
                    reminders: { ...data.profile.reminders, streaksEnabled: v },
                  })
                }
                trackColor={{ false: "rgba(255,255,255,0.16)", true: C.teal }}
                thumbColor={data.profile.reminders.streaksEnabled ? C.lime : "#E5E7EB"}
              />
            </View>
          </SectionCard>
        </View>

        <View style={isWebWide ? styles.col : undefined}>
          <SectionCard>
            <View style={styles.rowHeader}>
              <ShieldCheck size={18} color={C.emerald} />
              <Text style={styles.cardTitle}>Privacy &amp; consent controls</Text>
            </View>
            <Text style={styles.copy}>
              Consent version: {data.profile.consents.consentVersion}. Withdraw anytime.
            </Text>
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>Private Photo Journal</Text>
                <Text style={styles.toggleSub}>Store private skin/hair photos in your account.</Text>
              </View>
              <Switch
                value={data.profile.consents.photo_journal}
                onValueChange={(v) => toggleConsent("photo_journal", v)}
                trackColor={{ false: "rgba(255,255,255,0.16)", true: C.teal }}
                thumbColor={data.profile.consents.photo_journal ? C.lime : "#E5E7EB"}
              />
            </View>
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>Optional AI Photo Observations</Text>
                <Text style={styles.toggleSub}>Runs only when you tap Review photo.</Text>
              </View>
              <Switch
                value={data.profile.consents.ai_photo_review}
                disabled={!data.profile.consents.photo_journal}
                onValueChange={(v) => toggleConsent("ai_photo_review", v)}
                trackColor={{ false: "rgba(255,255,255,0.16)", true: C.teal }}
                thumbColor={data.profile.consents.ai_photo_review ? C.lime : "#E5E7EB"}
              />
            </View>
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>Lab Organizer Prototype</Text>
                <Text style={styles.toggleSub}>Disabled by default; no clinical inference.</Text>
              </View>
              <Switch
                value={data.profile.consents.lab_prototype}
                onValueChange={(v) => toggleConsent("lab_prototype", v)}
                trackColor={{ false: "rgba(255,255,255,0.16)", true: C.teal }}
                thumbColor={data.profile.consents.lab_prototype ? C.lime : "#E5E7EB"}
              />
            </View>
          </SectionCard>

          <SectionCard tone="teal">
            <View style={styles.rowHeader}>
              <FileText size={18} color={C.lime} />
              <Text style={styles.cardTitle}>Download Issues &amp; Solutions PDF</Text>
            </View>
            <Text style={styles.copy}>
              Generate a complete PDF summary of your skin &amp; hair observations, blood report
              internal causes, recommended care products, and nutritious Indian food solutions.
            </Text>
            <PrimaryButton label="Download PDF Report" onPress={handleDownloadPdf} />
          </SectionCard>

          <SectionCard>
            <View style={styles.rowHeader}>
              <Download size={18} color={C.emerald} />
              <Text style={styles.cardTitle}>Export or delete data</Text>
            </View>
            <Text style={styles.copy}>
              Download all check-ins, routines, product notes, and lab entries as JSON, or wipe
              all personal data from Supabase.
            </Text>
            <View style={styles.btnRow}>
              <SecondaryButton
                label="Export JSON data"
                onPress={handleExportData}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                label="Delete all data"
                danger
                loading={deletingData}
                onPress={handleDeleteAllData}
                style={{ flex: 1 }}
              />
            </View>
            {exportJsonPreview ? (
              <View style={styles.exportBox}>
                <Text style={styles.exportText} selectable>
                  {exportJsonPreview}
                </Text>
              </View>
            ) : null}
          </SectionCard>

          <SectionCard tone="amber">
            <View style={styles.rowHeader}>
              <AlertTriangle size={18} color={C.amber} />
              <Text style={styles.cardTitle}>When to seek clinical care</Text>
            </View>
            <Text style={styles.copy}>
              Consult a qualified dermatologist or clinician for persistent or worsening symptoms,
              sudden patchy hair loss, or concerning reactions. Seek urgent local emergency care for
              severe allergic reactions or difficulty breathing.
            </Text>
          </SectionCard>

          <SecondaryButton label="Sign out" onPress={handleLogout} />
        </View>
      </View>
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
    fontWeight: "800",
    color: C.dark,
    fontFamily: Fonts.display,
  },
  subtitle: {
    fontSize: 14,
    color: C.muted,
    marginTop: 2,
    marginBottom: Space.sm,
    lineHeight: 20,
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
    marginBottom: 12,
  },
  editBox: {
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: C.border,
  },
  btnRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: C.dark,
  },
  toggleSub: {
    fontSize: 12,
    color: C.muted,
    marginTop: 2,
  },
  exportBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: Radius.md,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: C.border,
    maxHeight: 200,
  },
  exportText: {
    fontSize: 12,
    color: C.dark,
  },
  });
