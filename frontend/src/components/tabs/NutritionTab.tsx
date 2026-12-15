import React, { useMemo, useState } from "react";
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Salad, Sparkles, Utensils } from "lucide-react-native";
import { useApp } from "../../context/AppContext";
import { useTheme, useThemedStyles } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { NUTRITION_CATALOG } from "../../domain/catalog";
import { buildProblemTargetedIndianFoods } from "../../domain/indianFoodGuide";
import { filterAndRankNutrition, formatLocalDate } from "../../domain/rulesEngine";
import type { DietPreferenceId } from "../../domain/types";
import { getNutritionInsights, upsertRemoteCheckIn } from "../../services/api";
import { Fonts, Radius, Space, type ThemePalette } from "../../theme/tokens";
import { MolecularLoader } from "../ui/BioLoaders";
import { HorizontalBar, MetricRing } from "../ui/Charts";
import {
  Chip,
  FieldInput,
  PrimaryButton,
  SecondaryButton,
  SectionCard,
  StatusBadge,
} from "../ui/Primitives";

const DIETS: Array<{ id: DietPreferenceId; label: string }> = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "dairy_free", label: "Dairy-free" },
  { id: "gluten_free", label: "Gluten-free" },
  { id: "nut_free", label: "Nut-free" },
];

export function NutritionTab() {
  const { data, updateProfile, saveCheckIn, setTab } = useApp();
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useToast();
  const { width } = useWindowDimensions();
  const isWide = width >= 780;

  const [mealText, setMealText] = useState("");
  const [mealErr, setMealErr] = useState("");
  const [savedNotice, setSavedNotice] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiInsights, setAiInsights] = useState<{
    macroBreakdown?: { protein?: number; carbs?: number; fats?: number };
    nutritionFeedback?: string;
    suggestions?: string[];
  } | null>(null);

  const today = formatLocalDate();
  const todayCheckIn = useMemo(
    () => data.checkIns.find((c) => !c.isExample && c.localDate === today) || null,
    [data.checkIns, today]
  );

  const meals = useMemo(
    () => filterAndRankNutrition(NUTRITION_CATALOG, data.profile),
    [data.profile]
  );

  const indianFoods = useMemo(
    () =>
      buildProblemTargetedIndianFoods({
        profile: data.profile,
        photos: data.photoJournal,
        labs: data.labDocuments,
      }),
    [data.profile, data.photoJournal, data.labDocuments]
  );

  const toggleDiet = (id: DietPreferenceId) => {
    const current = data.profile.dietPreferences;
    const next = current.includes(id) ? current.filter((d) => d !== id) : [...current, id];
    updateProfile({ dietPreferences: next });
  };

  const handleQuickLogMeal = async (mealName: string) => {
    setMealErr("");
    setSavedNotice("");
    const updatedEntry = {
      id: todayCheckIn?.id || `local-${Date.now()}`,
      localDate: today,
      sleepHours: todayCheckIn?.sleepHours ?? null,
      waterGlasses: todayCheckIn?.waterGlasses ?? null,
      stressLevel: todayCheckIn?.stressLevel ?? null,
      symptomRating: todayCheckIn?.symptomRating ?? null,
      meals: [...(todayCheckIn?.meals || []), mealName].slice(0, 30),
      productsUsed: todayCheckIn?.productsUsed || [],
      notes: todayCheckIn?.notes ?? null,
      updatedAt: new Date().toISOString(),
    };
    try {
      const saved = await upsertRemoteCheckIn(updatedEntry);
      saveCheckIn(saved);
      setSavedNotice(`Added "${mealName}" to today's meals.`);
      showToast(`Added "${mealName}" to today's meals`, "success");
    } catch (e: any) {
      setMealErr(e?.message || "Could not save meal.");
      showToast("Could not save meal", "error");
    }
  };

  const handleLogMeal = async () => {
    setMealErr("");
    setSavedNotice("");
    const trimmed = mealText.trim();
    if (!trimmed) {
      setMealErr("Enter a meal or snack name to log.");
      return;
    }

    const updatedEntry = {
      id: todayCheckIn?.id || `local-${Date.now()}`,
      localDate: today,
      sleepHours: todayCheckIn?.sleepHours ?? null,
      waterGlasses: todayCheckIn?.waterGlasses ?? null,
      stressLevel: todayCheckIn?.stressLevel ?? null,
      symptomRating: todayCheckIn?.symptomRating ?? null,
      meals: [...(todayCheckIn?.meals || []), trimmed].slice(0, 30),
      productsUsed: todayCheckIn?.productsUsed || [],
      notes: todayCheckIn?.notes ?? null,
      updatedAt: new Date().toISOString(),
    };

    try {
      const saved = await upsertRemoteCheckIn(updatedEntry);
      saveCheckIn(saved);
      setMealText("");
      setSavedNotice(`Added "${trimmed}" to today's meals.`);
      showToast(`Added "${trimmed}" to today's meals`, "success");
    } catch (e: any) {
      setMealErr(e?.message || "Could not save meal.");
      showToast("Could not save meal", "error");
    }
  };

  const handleAnalyzeMeals = async () => {
    const loggedMeals = todayCheckIn?.meals || [];
    if (loggedMeals.length === 0) {
      setAiError("Log at least one meal today before requesting AI meal feedback.");
      return;
    }
    setAiError("");
    setAiLoading(true);
    try {
      const res = await getNutritionInsights({
        breakfast: loggedMeals,
        lunch: [],
        dinner: [],
        snacks: [],
      });
      setAiInsights(res);
      showToast("AI meal feedback ready", "success");
    } catch (e: any) {
      setAiError(e?.message || "Could not analyze today's meals.");
      showToast("Could not analyze today's meals", "error");
    } finally {
      setAiLoading(false);
    }
  };

  const mealsCount = todayCheckIn?.meals.length || 0;

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Nutrition Intelligence</Text>
          <Text style={styles.subtitle}>
            Meal recommendations, dietary filters, and daily nutrition tracking — no scan required.
          </Text>
        </View>
        <MetricRing
          value={Math.min(4, mealsCount)}
          max={4}
          size={64}
          strokeWidth={6}
          label={`${mealsCount}`}
          sublabel="Meals today"
        />
      </View>

      <View style={isWide ? styles.twoCol : undefined}>
        <View style={isWide ? styles.col : undefined}>
          <SectionCard tilt delayMs={60} style={isWide ? styles.topCardEqual : undefined}>
            <View style={styles.rowHeader}>
              <Salad size={18} color={C.mint} />
              <Text style={styles.cardTitle}>Dietary preferences &amp; allergies</Text>
            </View>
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

            {data.profile.allergies.length === 0 ? (
              <View style={styles.disclosureBox}>
                <StatusBadge
                  label="Allergies not set — check ingredients before trying"
                  tone="amber"
                />
              </View>
            ) : (
              <View style={styles.disclosureBox}>
                <StatusBadge
                  label={`Filtered for allergies: ${data.profile.allergies.join(", ")}`}
                  tone="teal"
                />
              </View>
            )}

            <View style={styles.actionRow}>
              <SecondaryButton
                label="Set food preferences & allergies"
                onPress={() => setTab("profile")}
              />
              <SecondaryButton label="Browse timeline" onPress={() => setTab("reports")} />
            </View>
          </SectionCard>
        </View>

        <View style={isWide ? styles.col : undefined}>
          <SectionCard tilt delayMs={120} style={isWide ? styles.topCardEqual : undefined}>
            <View style={styles.rowHeader}>
              <Utensils size={18} color={C.teal} />
              <Text style={styles.cardTitle}>Today's meal log ({today})</Text>
            </View>
            {savedNotice ? (
              <View style={{ marginBottom: 10 }}>
                <StatusBadge label={savedNotice} tone="green" />
              </View>
            ) : null}
            {aiError ? (
              <View style={{ marginBottom: 10 }}>
                <StatusBadge label={aiError} tone="coral" />
              </View>
            ) : null}
            <FieldInput
              label="Add a meal or snack"
              value={mealText}
              onChangeText={setMealText}
              placeholder="e.g., Warm oats with berries"
              error={mealErr}
            />
            <View style={styles.actionRow}>
              <PrimaryButton label="Log meal" onPress={handleLogMeal} style={{ flex: 1 }} />
              <SecondaryButton
                label={aiLoading ? "Analyzing..." : "AI meal feedback"}
                disabled={aiLoading}
                onPress={handleAnalyzeMeals}
              />
            </View>

            {todayCheckIn && todayCheckIn.meals.length > 0 ? (
              <View style={styles.loggedList}>
                <Text style={styles.loggedLabel}>Logged today:</Text>
                {todayCheckIn.meals.map((m, idx) => (
                  <Text key={idx} style={styles.loggedItem}>
                    • {m}
                  </Text>
                ))}
              </View>
            ) : null}

            {aiLoading ? (
              <View style={{ marginTop: 12 }}>
                <MolecularLoader label="Analyzing logged meals..." />
              </View>
            ) : null}

            {aiInsights ? (
              <View style={styles.insightBox}>
                <View style={styles.rowHeader}>
                  <Sparkles size={15} color={C.lime} />
                  <Text style={styles.loggedLabel}>Estimated meal breakdown</Text>
                </View>
                {aiInsights.macroBreakdown ? (
                  <>
                    <HorizontalBar
                      label="Protein"
                      valueText={`${aiInsights.macroBreakdown.protein ?? 0}%`}
                      ratio={(aiInsights.macroBreakdown.protein ?? 0) / 100}
                    />
                    <HorizontalBar
                      label="Carbohydrates"
                      valueText={`${aiInsights.macroBreakdown.carbs ?? 0}%`}
                      ratio={(aiInsights.macroBreakdown.carbs ?? 0) / 100}
                      color={C.teal}
                    />
                    <HorizontalBar
                      label="Fats"
                      valueText={`${aiInsights.macroBreakdown.fats ?? 0}%`}
                      ratio={(aiInsights.macroBreakdown.fats ?? 0) / 100}
                      color={C.lime}
                    />
                  </>
                ) : null}
                {aiInsights.nutritionFeedback ? (
                  <Text style={styles.copy}>{aiInsights.nutritionFeedback}</Text>
                ) : null}
                {(aiInsights.suggestions || []).map((s, i) => (
                  <Text key={i} style={styles.subText}>
                    • {s}
                  </Text>
                ))}
              </View>
            ) : null}
          </SectionCard>
        </View>
      </View>

      <Text style={styles.sectionHeading}>
        Nutritious Indian Foods for Your Skin &amp; Hair (Allergy-Filtered)
      </Text>
      <View style={isWide ? styles.gridTwo : undefined}>
        {indianFoods.slice(0, 6).map((food) => (
          <SectionCard key={food.id} tilt style={isWide ? styles.gridCard : undefined}>
            <View>
              <StatusBadge
                label={`${food.targetArea} · ${food.problemTag}`}
                tone={food.targetArea === "Internal / Lab" ? "amber" : "teal"}
              />
              <Text style={styles.mealTitle}>{food.foodName}</Text>
              <Text style={styles.reasonText}>{food.matchedBecause}</Text>
              <Text style={styles.copy}>
                <Text style={{ fontWeight: "700", color: C.mint }}>Key nutrients: </Text>
                {food.keyNutrients}
              </Text>
              <Text style={styles.copy}>{food.whyItHelps}</Text>
              <Text style={styles.subText}>How to take: {food.howToTake}</Text>
            </View>
            <SecondaryButton
              label="+ Log this Indian meal"
              onPress={() => handleQuickLogMeal(food.foodName)}
              style={{ marginTop: 8 }}
            />
          </SectionCard>
        ))}
      </View>

      <Text style={styles.sectionHeading}>Indian Meal Ideas &amp; Substitutions (non-diagnostic)</Text>
      {meals.length === 0 ? (
        <SectionCard>
          <Text style={styles.copy}>
            No sample meals matched all combined filters. Adjust preferences above or in Profile.
          </Text>
        </SectionCard>
      ) : (
        <View style={isWide ? styles.gridTwo : undefined}>
          {meals.map((item) => (
            <SectionCard key={item.id} style={isWide ? styles.gridCard : undefined}>
              <View>
                <StatusBadge label={`Example · ${item.mealType} · ${item.prepTime}`} tone="teal" />
                <Text style={styles.mealTitle}>{item.title}</Text>
                <Text style={styles.reasonText}>Why shown: {item.reason}</Text>
                <Text style={styles.copy}>Ingredients: {item.ingredients.join(", ")}</Text>
                <Text style={styles.subText}>Substitution: {item.substitution}</Text>
                <Text style={styles.cautionText}>{item.cautionNote}</Text>
              </View>
            </SectionCard>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const createStyles = (C: ThemePalette) =>
  StyleSheet.create({
  container: {
    padding: Space.sm,
    paddingBottom: Space.lg,
  },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: Space.sm,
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
    lineHeight: 20,
  },
  twoCol: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: Space.sm,
    marginBottom: Space.sm,
  },
  col: {
    flex: 1,
  },
  topCardEqual: {
    flex: 1,
    justifyContent: "space-between",
    marginBottom: 0,
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  disclosureBox: {
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  loggedList: {
    marginTop: 12,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: C.border,
  },
  loggedLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: C.mint,
    marginBottom: 4,
  },
  loggedItem: {
    fontSize: 13,
    color: C.body,
    lineHeight: 20,
  },
  insightBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: "rgba(16, 61, 53, 0.45)",
    borderWidth: 1,
    borderColor: C.borderMint,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
    marginTop: Space.sm,
    marginBottom: 12,
  },
  gridTwo: Platform.select({
    web: {
      display: "grid",
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      gap: 16,
      alignItems: "stretch",
    } as any,
    default: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 16,
    },
  }),
  gridCard: {
    width: "100%",
    marginBottom: 0,
    justifyContent: "space-between",
  },
  mealTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
    marginTop: 10,
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 13,
    fontWeight: "600",
    color: C.mint,
    marginBottom: 6,
  },
  copy: {
    fontSize: 14,
    color: C.body,
    lineHeight: 20,
    marginBottom: 6,
  },
  subText: {
    fontSize: 13,
    color: C.muted,
    lineHeight: 18,
    marginBottom: 6,
  },
  cautionText: {
    fontSize: 12,
    color: C.amber,
    lineHeight: 17,
  },
  });
