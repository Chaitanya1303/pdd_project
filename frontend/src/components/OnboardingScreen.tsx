import React, { useState } from "react";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Activity, Layers, Lock, ShieldCheck, Sparkles } from "lucide-react-native";
import logoGlow from "../../assets/images/logo-glow.png";
import { useApp } from "../context/AppContext";
import { CONSENT_VERSION } from "../domain/rulesEngine";
import type { ConcernId, DietPreferenceId, GoalId } from "../domain/types";
import { C, Fonts, Radius, Space } from "../theme/tokens";
import {
  Chip,
  PrimaryButton,
  SecondaryButton,
  SectionCard,
  TertiaryButton,
} from "./ui/Primitives";

const GOALS: Array<{ id: GoalId; label: string }> = [
  { id: "calm_breakouts", label: "Calm breakouts" },
  { id: "barrier_hydration", label: "Barrier hydration" },
  { id: "scalp_comfort", label: "Scalp comfort" },
  { id: "balanced_habits", label: "Balanced daily habits" },
];

const CONCERNS: Array<{ id: ConcernId; label: string }> = [
  { id: "acne_blemishes", label: "Breakouts" },
  { id: "dryness_flaking", label: "Dryness or flaking" },
  { id: "oiliness", label: "Oiliness" },
  { id: "sensitivity_redness", label: "Sensitivity or redness" },
  { id: "scalp_dryness", label: "Scalp dryness" },
  { id: "hair_shedding", label: "Hair shedding" },
];

const DIETS: Array<{ id: DietPreferenceId; label: string }> = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "dairy_free", label: "Dairy-free" },
  { id: "gluten_free", label: "Gluten-free" },
  { id: "nut_free", label: "Nut-free" },
];

export function OnboardingScreen({ onComplete }: { onComplete: () => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWebDesktop = Platform.OS === "web" && width >= 900;
  const { data, updateProfile } = useApp();

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [goals, setGoals] = useState<GoalId[]>(data.profile.goals);
  const [concerns, setConcerns] = useState<ConcernId[]>(data.profile.concerns);
  const [allergiesText, setAllergiesText] = useState(data.profile.allergies.join(", "));
  const [diets, setDiets] = useState<DietPreferenceId[]>(data.profile.dietPreferences);
  const [photoConsent, setPhotoConsent] = useState(data.profile.consents.photo_journal);
  const [aiConsent, setAiConsent] = useState(data.profile.consents.ai_photo_review);

  const toggleGoal = (id: GoalId) => {
    setGoals((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]));
  };

  const toggleConcern = (id: ConcernId) => {
    setConcerns((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const toggleDiet = (id: DietPreferenceId) => {
    setDiets((prev) => (prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]));
  };

  const finishOnboarding = (skipOptional = false) => {
    const parsedAllergies = skipOptional
      ? []
      : allergiesText
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean);

    updateProfile({
      goals: goals.length > 0 ? goals : ["balanced_habits"],
      concerns: skipOptional ? [] : concerns,
      allergies: parsedAllergies,
      dietPreferences: skipOptional ? [] : diets,
      consents: {
        photo_journal: skipOptional ? false : photoConsent,
        ai_photo_review: skipOptional ? false : photoConsent && aiConsent,
        lab_prototype: false,
        consentVersion: CONSENT_VERSION,
        updatedAt: new Date().toISOString(),
      },
    });
    onComplete();
  };

  const setupCard = (
    <SectionCard style={styles.formCard}>
      <View style={styles.stepBar}>
        {[0, 1, 2].map((idx) => (
          <View
            key={idx}
            style={[styles.stepSegment, idx <= step ? styles.stepSegmentActive : null]}
          />
        ))}
      </View>
      <Text style={styles.stepLabel}>STEP {step + 1} OF 3</Text>

      {step === 0 ? (
        <View>
          <Text style={styles.cardTitle}>Configure your bio-intelligence focus</Text>
          <Text style={styles.subtitle}>
            Select optional goals to personalize your workspace. GlowTics tracks real records and
            observations — never invented scores.
          </Text>

          <Text style={styles.sectionLabel}>Primary goals (optional)</Text>
          <View style={styles.chipWrap}>
            {GOALS.map((g) => (
              <Chip
                key={g.id}
                label={g.label}
                selected={goals.includes(g.id)}
                onPress={() => toggleGoal(g.id)}
              />
            ))}
          </View>

          <View style={styles.footerRow}>
            <TertiaryButton label="Skip setup" onPress={() => finishOnboarding(true)} />
            <PrimaryButton label="Continue" onPress={() => setStep(1)} style={{ flex: 1 }} />
          </View>
        </View>
      ) : null}

      {step === 1 ? (
        <View>
          <Text style={styles.cardTitle}>Concerns, diet &amp; allergies</Text>
          <Text style={styles.subtitle}>
            Every sensitive field is optional. You can skip anything and still use daily check-ins,
            routines, and nutrition intelligence.
          </Text>

          <Text style={styles.sectionLabel}>Skin or hair focus (optional)</Text>
          <View style={styles.chipWrap}>
            {CONCERNS.map((c) => (
              <Chip
                key={c.id}
                label={c.label}
                selected={concerns.includes(c.id)}
                onPress={() => toggleConcern(c.id)}
              />
            ))}
          </View>

          <Text style={styles.sectionLabel}>Dietary preferences (optional)</Text>
          <View style={styles.chipWrap}>
            {DIETS.map((d) => (
              <Chip
                key={d.id}
                label={d.label}
                selected={diets.includes(d.id)}
                onPress={() => toggleDiet(d.id)}
              />
            ))}
          </View>

          <Text style={styles.sectionLabel}>Known allergies (optional, comma-separated)</Text>
          <TextInput
            value={allergiesText}
            onChangeText={setAllergiesText}
            placeholder="e.g., fragrance, peanuts, dairy"
            placeholderTextColor={C.muted}
            style={styles.input}
            accessibilityLabel="Known allergies"
          />

          <View style={styles.footerRow}>
            <SecondaryButton label="Back" onPress={() => setStep(0)} />
            <TertiaryButton label="Skip" onPress={() => setStep(2)} />
            <PrimaryButton label="Continue" onPress={() => setStep(2)} style={{ flex: 1 }} />
          </View>
        </View>
      ) : null}

      {step === 2 ? (
        <View>
          <View style={styles.privacyHeader}>
            <ShieldCheck size={20} color={C.mint} />
            <Text style={styles.cardTitle}>Privacy &amp; photo consent</Text>
          </View>
          <Text style={styles.subtitle}>
            Photos and lab uploads are optional. Saved photos stay in private per-user storage and
            you can delete them or withdraw consent anytime.
          </Text>

          <View style={styles.toggleCard}>
            <View style={styles.toggleText}>
              <Text style={styles.toggleTitle}>Private Photo Journal (optional)</Text>
              <Text style={styles.toggleDesc}>
                Store private skin or scalp photos to compare your own entries over time.
              </Text>
            </View>
            <Switch
              value={photoConsent}
              onValueChange={(val) => {
                setPhotoConsent(val);
                if (!val) setAiConsent(false);
              }}
              trackColor={{ false: "rgba(255,255,255,0.16)", true: C.teal }}
              thumbColor={photoConsent ? C.lime : "#E5E7EB"}
            />
          </View>

          <View style={styles.toggleCard}>
            <View style={styles.toggleText}>
              <Text style={styles.toggleTitle}>Optional AI Photo Observations</Text>
              <Text style={styles.toggleDesc}>
                Only sends a photo for non-diagnostic observation when you tap Review photo.
              </Text>
            </View>
            <Switch
              value={aiConsent}
              disabled={!photoConsent}
              onValueChange={setAiConsent}
              trackColor={{ false: "rgba(255,255,255,0.16)", true: C.teal }}
              thumbColor={aiConsent ? C.lime : "#E5E7EB"}
            />
          </View>

          <View style={styles.footerRow}>
            <SecondaryButton label="Back" onPress={() => setStep(1)} />
            <PrimaryButton
              label="Launch GLOWTICS"
              onPress={() => finishOnboarding(false)}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      ) : null}
    </SectionCard>
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        isWebDesktop ? styles.contentDesktop : null,
        {
          paddingTop: isWebDesktop ? 48 : Math.max(insets.top + 16, 28),
          paddingBottom: Math.max(insets.bottom + 24, 32),
        },
      ]}
    >
      <View style={[styles.shell, isWebDesktop ? styles.shellDesktop : null]}>
        {isWebDesktop ? (
          <View style={styles.heroCol}>
            <View style={styles.brandRow}>
              <View style={styles.logoHalo}>
                <RNImage source={logoGlow} style={styles.logoLarge} />
              </View>
              <Text style={styles.brandTextLarge}>GLOWTICS</Text>
            </View>
            <View style={styles.eyebrow}>
              <Sparkles size={14} color={C.lime} />
              <Text style={styles.eyebrowText}>AI-Powered Bio-Intelligence Platform</Text>
            </View>
            <Text style={styles.heroHeadline}>
              Spatial clarity for your skin, hair, and nutritional health.
            </Text>
            <Text style={styles.heroBody}>
              A next-generation personal bio-intelligence workspace combining daily check-ins,
              ingredient compatibility, explainable 28-day trends, and private photo journaling.
            </Text>

            <View style={styles.pillarGrid}>
              <View style={styles.pillarCard}>
                <Activity size={18} color={C.mint} />
                <Text style={styles.pillarTitle}>Explainable Signals</Text>
                <Text style={styles.pillarDesc}>
                  28-day paired observations with exact counts and zero fabricated scores.
                </Text>
              </View>
              <View style={styles.pillarCard}>
                <Layers size={18} color={C.teal} />
                <Text style={styles.pillarTitle}>Gap Analyzer</Text>
                <Text style={styles.pillarDesc}>
                  Detect allergy overlaps, routine gaps, and missing lab records.
                </Text>
              </View>
              <View style={styles.pillarCard}>
                <Lock size={18} color={C.lime} />
                <Text style={styles.pillarTitle}>Private Vault</Text>
                <Text style={styles.pillarDesc}>
                  Per-user Supabase RLS, explicit consents, JSON export, and deletion.
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.brandRowMobile}>
            <View style={styles.logoHalo}>
              <RNImage source={logoGlow} style={styles.logo} />
            </View>
            <Text style={styles.brandText}>GLOWTICS</Text>
          </View>
        )}

        <View style={isWebDesktop ? styles.formColDesktop : undefined}>{setupCard}</View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "transparent",
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Space.sm,
  },
  contentDesktop: {
    justifyContent: "center",
    paddingHorizontal: 36,
  },
  shell: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
  },
  shellDesktop: {
    maxWidth: 1180,
    flexDirection: "row",
    alignItems: "center",
    gap: 56,
  },
  heroCol: {
    flex: 1.15,
  },
  formColDesktop: {
    flex: 0.95,
  },
  formCard: {
    padding: Space.md,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  brandRowMobile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: Space.sm,
  },
  logoHalo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(165, 243, 209, 0.14)",
    borderWidth: 1,
    borderColor: C.borderMint,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 24,
    height: 24,
    resizeMode: "contain",
  },
  logoLarge: {
    width: 26,
    height: 26,
    resizeMode: "contain",
  },
  brandText: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 1.4,
    color: C.dark,
    fontFamily: Fonts.display,
  },
  brandTextLarge: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 1.6,
    color: C.dark,
    fontFamily: Fonts.display,
  },
  eyebrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: "rgba(165, 243, 209, 0.12)",
    borderWidth: 1,
    borderColor: C.borderMint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    marginBottom: 16,
  },
  eyebrowText: {
    fontSize: 12,
    fontWeight: "700",
    color: C.mint,
  },
  heroHeadline: {
    fontSize: 40,
    fontWeight: "700",
    color: C.dark,
    lineHeight: 48,
    letterSpacing: -0.6,
    fontFamily: Fonts.display,
    marginBottom: 14,
  },
  heroBody: {
    fontSize: 16,
    color: C.muted,
    lineHeight: 25,
    marginBottom: 28,
  },
  pillarGrid: {
    flexDirection: "row",
    gap: 12,
  },
  pillarCard: {
    flex: 1,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radius.lg,
    padding: 14,
    gap: 6,
  },
  pillarTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
  },
  pillarDesc: {
    fontSize: 12,
    color: C.muted,
    lineHeight: 18,
  },
  stepBar: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 10,
  },
  stepSegment: {
    flex: 1,
    height: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  stepSegmentActive: {
    backgroundColor: C.mint,
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    color: C.mint,
    marginBottom: 8,
  },
  privacyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: C.muted,
    lineHeight: 21,
    marginBottom: Space.sm,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: C.dark,
    marginTop: 6,
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: C.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    fontSize: 14,
    color: C.dark,
    backgroundColor: "rgba(7, 27, 25, 0.65)",
    marginBottom: Space.sm,
  },
  toggleCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 12,
  },
  toggleText: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: C.dark,
    marginBottom: 2,
  },
  toggleDesc: {
    fontSize: 12,
    color: C.muted,
    lineHeight: 17,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
});
