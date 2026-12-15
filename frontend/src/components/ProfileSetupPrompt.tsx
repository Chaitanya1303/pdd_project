import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sparkles, UserCheck } from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { useTheme, useThemedStyles } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import type { ConcernId, WellnessProfile } from "../domain/types";
import { Fonts, Space, type ThemePalette } from "../theme/tokens";
import {
  Chip,
  FieldInput,
  PrimaryButton,
  SectionCard,
  SecondaryButton,
} from "./ui/Primitives";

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

const CONDITION_PRESETS = ["PCOS", "Thyroid", "Anemia", "Eczema", "None"];

const CONCERN_OPTIONS: Array<{ id: ConcernId; label: string }> = [
  { id: "acne_blemishes", label: "Acne & blemishes" },
  { id: "dryness_flaking", label: "Dryness / flaking" },
  { id: "oiliness", label: "Oiliness" },
  { id: "sensitivity_redness", label: "Sensitivity / redness" },
  { id: "scalp_dryness", label: "Scalp dryness" },
  { id: "hair_shedding", label: "Hair shedding" },
];

const SUN_OPTIONS: Array<{ id: NonNullable<WellnessProfile["sunExposure"]>; label: string }> = [
  { id: "low", label: "Low (mostly indoors)" },
  { id: "moderate", label: "Moderate (30–90 min/day)" },
  { id: "high", label: "High (2+ hrs outdoors)" },
];

export function ProfileSetupPrompt() {
  const { data, updateProfile } = useApp();
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useToast();

  const [ageText, setAgeText] = useState(
    data.profile.age ? String(data.profile.age) : ""
  );
  const [biologicalSex, setBiologicalSex] = useState<WellnessProfile["biologicalSex"]>(
    data.profile.biologicalSex || ""
  );
  const [skinType, setSkinType] = useState<WellnessProfile["skinType"]>(
    data.profile.skinType || ""
  );
  const [scalpType, setScalpType] = useState<WellnessProfile["scalpType"]>(
    data.profile.scalpType || ""
  );
  const [hairTexture, setHairTexture] = useState<WellnessProfile["hairTexture"]>(
    data.profile.hairTexture || ""
  );
  const [conditions, setConditions] = useState<string[]>(data.profile.healthConditions || []);
  const [medications, setMedications] = useState(data.profile.medications || "");
  const [allergiesText, setAllergiesText] = useState(data.profile.allergies.join(", "));
  const [concerns, setConcerns] = useState<ConcernId[]>(data.profile.concerns || []);
  const [currentProducts, setCurrentProducts] = useState(
    data.profile.currentProductsNote || ""
  );
  const [sunExposure, setSunExposure] = useState<WellnessProfile["sunExposure"]>(
    data.profile.sunExposure || ""
  );
  const [ageErr, setAgeErr] = useState("");

  const toggleCondition = (label: string) => {
    if (label === "None") {
      setConditions((prev) => (prev.includes("None") ? [] : ["None"]));
      return;
    }
    setConditions((prev) => {
      const cleaned = prev.filter((x) => x !== "None");
      return cleaned.includes(label) ? cleaned.filter((x) => x !== label) : [...cleaned, label];
    });
  };

  const toggleConcern = (id: ConcernId) => {
    setConcerns((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const handleSave = () => {
    setAgeErr("");
    let parsedAge: number | null = null;
    if (ageText.trim()) {
      const n = Number(ageText.trim());
      if (!Number.isFinite(n) || n < 10 || n > 110) {
        setAgeErr("Enter a valid age between 10 and 110 (or leave blank).");
        return;
      }
      parsedAge = Math.round(n);
    }

    const allergies = allergiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    updateProfile({
      age: parsedAge,
      biologicalSex,
      skinType,
      scalpType,
      hairTexture,
      healthConditions: conditions,
      medications: medications.trim(),
      allergies,
      concerns,
      currentProductsNote: currentProducts.trim(),
      sunExposure,
      profileSetupCompleted: true,
    });
    showToast("Bio-profile saved for personalized analysis", "success");
  };

  const handleSkip = () => {
    updateProfile({ profileSetupCompleted: true });
    showToast("You can complete your bio-profile anytime in Profile", "info");
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.hero}>
            <View style={styles.iconBadge}>
              <UserCheck size={20} color={C.mint} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Complete Your Bio-Profile</Text>
              <Text style={styles.subtitle}>
                Share these details once so Skin, Hair, Blood Report, and Nutrition analysis
                tailor safely to your biology.
              </Text>
            </View>
          </View>

          <SectionCard tilt delayMs={40}>
            <Text style={styles.cardTitle}>1. Demographics</Text>
            <Text style={styles.why}>
              Guides hormone-related oil changes and anti-aging vs. acne focus.
            </Text>
            <FieldInput
              label="Age"
              value={ageText}
              onChangeText={setAgeText}
              keyboardType="number-pad"
              placeholder="e.g., 24"
              error={ageErr}
            />
            <Text style={styles.groupLabel}>Biological sex</Text>
            <View style={styles.chipWrap}>
              {SEX_OPTIONS.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={biologicalSex === opt.id}
                  onPress={() => setBiologicalSex(biologicalSex === opt.id ? "" : opt.id)}
                />
              ))}
            </View>
          </SectionCard>

          <SectionCard tilt delayMs={80}>
            <Text style={styles.cardTitle}>2. Baseline Traits</Text>
            <Text style={styles.why}>
              Prevents clogging pores or stripping natural moisture.
            </Text>
            <Text style={styles.groupLabel}>Skin type</Text>
            <View style={styles.chipWrap}>
              {SKIN_TYPES.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={skinType === opt.id}
                  onPress={() => setSkinType(skinType === opt.id ? "" : opt.id)}
                />
              ))}
            </View>
            <Text style={styles.groupLabel}>Scalp type</Text>
            <View style={styles.chipWrap}>
              {SCALP_TYPES.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={scalpType === opt.id}
                  onPress={() => setScalpType(scalpType === opt.id ? "" : opt.id)}
                />
              ))}
            </View>
            <Text style={styles.groupLabel}>Hair texture</Text>
            <View style={styles.chipWrap}>
              {HAIR_TEXTURES.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={hairTexture === opt.id}
                  onPress={() => setHairTexture(hairTexture === opt.id ? "" : opt.id)}
                />
              ))}
            </View>
          </SectionCard>

          <SectionCard tilt delayMs={120}>
            <Text style={styles.cardTitle}>3. Health Context</Text>
            <Text style={styles.why}>
              Identifies internal triggers and avoids harmful ingredient interactions.
            </Text>
            <Text style={styles.groupLabel}>Conditions (e.g., PCOS, thyroid)</Text>
            <View style={styles.chipWrap}>
              {CONDITION_PRESETS.map((c) => (
                <Chip
                  key={c}
                  label={c}
                  selected={conditions.includes(c)}
                  onPress={() => toggleCondition(c)}
                />
              ))}
            </View>
            <FieldInput
              label="Current medications (optional)"
              value={medications}
              onChangeText={setMedications}
              placeholder="e.g., isotretinoin, levothyroxine, none"
            />
            <FieldInput
              label="Allergies (comma-separated, optional)"
              value={allergiesText}
              onChangeText={setAllergiesText}
              placeholder="e.g., fragrance, peanuts, curry leaves"
            />
          </SectionCard>

          <SectionCard tilt delayMs={160}>
            <Text style={styles.cardTitle}>4. Goals &amp; Habits</Text>
            <Text style={styles.why}>
              Targets active ingredients safely without overlapping irritants.
            </Text>
            <Text style={styles.groupLabel}>Top skin &amp; hair concerns</Text>
            <View style={styles.chipWrap}>
              {CONCERN_OPTIONS.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={concerns.includes(opt.id)}
                  onPress={() => toggleConcern(opt.id)}
                />
              ))}
            </View>
            <FieldInput
              label="Current skincare / haircare products (optional)"
              value={currentProducts}
              onChangeText={setCurrentProducts}
              placeholder="e.g., salicylic cleanser, niacinamide serum, mild shampoo"
            />
            <Text style={styles.groupLabel}>Daily sun exposure</Text>
            <View style={styles.chipWrap}>
              {SUN_OPTIONS.map((opt) => (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={sunExposure === opt.id}
                  onPress={() => setSunExposure(sunExposure === opt.id ? "" : opt.id)}
                />
              ))}
            </View>
          </SectionCard>

          <View style={styles.actions}>
            <PrimaryButton
              label="Save Bio-Profile & Continue"
              onPress={handleSave}
              style={{ flex: 1 }}
            />
            <SecondaryButton label="Skip for now" onPress={handleSkip} />
          </View>
          <View style={styles.footerNote}>
            <Sparkles size={13} color={C.mint} />
            <Text style={styles.footerText}>
              You can update any detail anytime in Profile &amp; Settings.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (C: ThemePalette) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: "transparent",
    },
    container: {
      padding: Space.sm,
      paddingBottom: Space.lg * 1.5,
      alignItems: "center",
    },
    inner: {
      width: "100%",
      maxWidth: 760,
    },
    hero: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginBottom: Space.sm,
    },
    iconBadge: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: C.tealTint,
      borderWidth: 1,
      borderColor: C.borderMint,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontSize: 26,
      fontWeight: "800",
      color: C.dark,
      fontFamily: Fonts.display,
    },
    subtitle: {
      fontSize: 13.5,
      color: C.muted,
      lineHeight: 19,
      marginTop: 2,
    },
    cardTitle: {
      fontSize: 17,
      fontWeight: "700",
      color: C.dark,
      fontFamily: Fonts.display,
      marginBottom: 4,
    },
    why: {
      fontSize: 12.5,
      color: C.mint,
      marginBottom: 12,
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
    actions: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
      marginTop: 4,
    },
    footerNote: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      marginTop: 12,
    },
    footerText: {
      fontSize: 12,
      color: C.muted,
    },
  });
