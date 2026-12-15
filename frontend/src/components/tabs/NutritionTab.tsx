import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Salad, Utensils } from "lucide-react-native";
import { useApp } from "../../context/AppContext";
import { NUTRITION_CATALOG } from "../../domain/catalog";
import { filterAndRankNutrition, formatLocalDate } from "../../domain/rulesEngine";
import type { DietPreferenceId } from "../../domain/types";
import { upsertRemoteCheckIn } from "../../services/api";
import { C, Fonts, Radius, Space } from "../../theme/tokens";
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
  const { width } = useWindowDimensions();
  const isWide = width >= 780;

  const [mealText, setMealText] = useState("");
  const [mealErr, setMealErr] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  const today = formatLocalDate();
  const todayCheckIn = useMemo(
    () => data.checkIns.find((c) => !c.isExample && c.localDate === today) || null,
    [data.checkIns, today]
  );

  const meals = useMemo(
    () => filterAndRankNutrition(NUTRITION_CATALOG, data.profile),
    [data.profile]
  );

  const toggleDiet = (id: DietPreferenceId) => {
    const current = data.profile.dietPreferences;
    const next = current.includes(id) ? current.filter((d) => d !== id) : [...current, id];
    updateProfile({ dietPreferences: next });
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
    } catch (e: any) {
      setMealErr(e?.message || "Could not save meal.");
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Nutrition Intelligence</Text>
      <Text style={styles.subtitle}>
        Food ideas for your routine, filtered by stated dietary preferences and allergies — no scan
        required.
      </Text>

      <View style={isWide ? styles.twoCol : undefined}>
        <View style={isWide ? styles.col : undefined}>
          <SectionCard>
            <View style={styles.rowHeader}>
              <Salad size={18} color={C.emerald} />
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
          <SectionCard>
            <View style={styles.rowHeader}>
              <Utensils size={18} color={C.emerald} />
              <Text style={styles.cardTitle}>Today's meal log ({today})</Text>
            </View>
            {savedNotice ? (
              <View style={{ marginBottom: 10 }}>
                <StatusBadge label={savedNotice} tone="green" />
              </View>
            ) : null}
            <FieldInput
              label="Add a meal or snack"
              value={mealText}
              onChangeText={setMealText}
              placeholder="e.g., Warm oats with berries"
              error={mealErr}
            />
            <PrimaryButton label="Log meal" onPress={handleLogMeal} />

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
          </SectionCard>
        </View>
      </View>

      <Text style={styles.sectionHeading}>Meal ideas &amp; substitutions (no medical claims)</Text>
      {meals.length === 0 ? (
        <SectionCard>
          <Text style={styles.copy}>
            No sample meals matched all combined filters. Adjust preferences above or in Profile.
          </Text>
        </SectionCard>
      ) : (
        <View style={isWide ? styles.gridTwo : undefined}>
          {meals.map((item) => (
            <SectionCard key={item.id} style={isWide ? { width: "48.8%" } : undefined}>
              <StatusBadge label={`Example · ${item.mealType} · ${item.prepTime}`} tone="teal" />
              <Text style={styles.mealTitle}>{item.title}</Text>
              <Text style={styles.reasonText}>Why shown: {item.reason}</Text>
              <Text style={styles.copy}>Ingredients: {item.ingredients.join(", ")}</Text>
              <Text style={styles.subText}>Substitution: {item.substitution}</Text>
              <Text style={styles.cautionText}>{item.cautionNote}</Text>
            </SectionCard>
          ))}
        </View>
      )}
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
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
  },
  loggedLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: C.dark,
    marginBottom: 4,
  },
  loggedItem: {
    fontSize: 13,
    color: C.body,
    lineHeight: 20,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
    marginBottom: 10,
  },
  gridTwo: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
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
    color: C.emerald,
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
