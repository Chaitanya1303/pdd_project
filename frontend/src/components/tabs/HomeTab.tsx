import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Droplets,
  FlaskConical,
  Layers,
  MessageSquare,
  Salad,
  Sparkles,
} from "lucide-react-native";
import { useApp } from "../../context/AppContext";
import { ROUTINE_CATALOG } from "../../domain/catalog";
import {
  addCalendarDays,
  analyzeSleepSymptomPattern,
  computeCoverageStats,
  filterAndRankRoutines,
  formatLocalDate,
  validateDailyCheckInInput,
} from "../../domain/rulesEngine";
import type { DailyCheckIn } from "../../domain/types";
import {
  deleteRemoteCheckIn,
  upsertRemoteCheckIn,
  upsertRemoteRoutineCompletion,
} from "../../services/api";
import { C, Fonts, Radius, Space } from "../../theme/tokens";
import { showAlert } from "../../utils/mediaPicker";
import { MetricRing, TrendLineChart } from "../ui/Charts";
import {
  Chip,
  FieldInput,
  PrimaryButton,
  SecondaryButton,
  SectionCard,
  StatusBadge,
  TertiaryButton,
} from "../ui/Primitives";
import type { AnalyzeSection } from "./AnalyzeTab";

export function HomeTab({
  onOpenIntelligence,
}: {
  onOpenIntelligence?: (section: AnalyzeSection) => void;
}) {
  const { data, saveCheckIn, update, setTab } = useApp();
  const { width } = useWindowDimensions();
  const isWide = width >= 780;
  const isDesktop = Platform.OS === "web" && width >= 960;

  const today = formatLocalDate();
  const existingToday = useMemo(
    () => data.checkIns.find((c) => !c.isExample && c.localDate === today) || null,
    [data.checkIns, today]
  );

  const exampleCheckIn = useMemo(
    () =>
      data.checkIns.some((c) => !c.isExample)
        ? null
        : data.checkIns.find((c) => c.isExample) || null,
    [data.checkIns]
  );

  const coverage = useMemo(
    () => computeCoverageStats(data.checkIns, 28, today),
    [data.checkIns, today]
  );

  const pattern = useMemo(
    () => analyzeSleepSymptomPattern(data.checkIns, today),
    [data.checkIns, today]
  );

  const rankedRoutines = useMemo(
    () => filterAndRankRoutines(ROUTINE_CATALOG, data.profile),
    [data.profile]
  );

  const nextRoutine = rankedRoutines[0] || null;
  const routineStatusToday = useMemo(() => {
    if (!nextRoutine) return null;
    return (
      data.routineCompletions.find(
        (r) => r.catalogItemId === nextRoutine.id && r.localDate === today
      )?.status || null
    );
  }, [data.routineCompletions, nextRoutine, today]);

  // Last 7 days sleep & symptom series (null stays null)
  const last7Dates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addCalendarDays(today, i - 6)),
    [today]
  );
  const sleep7Series = useMemo(() => {
    const map = new Map(
      data.checkIns.filter((c) => !c.isExample).map((c) => [c.localDate, c.sleepHours])
    );
    return last7Dates.map((d) => map.get(d) ?? null);
  }, [data.checkIns, last7Dates]);

  const skinPhotosCount = data.photoJournal.filter(
    (p) => p.category === "skin" && p.deletionStatus !== "deleted"
  ).length;
  const hairPhotosCount = data.photoJournal.filter(
    (p) => p.category === "hair" && p.deletionStatus !== "deleted"
  ).length;
  const mealsTodayCount = existingToday?.meals.length || 0;

  // Check-in form state
  const [editing, setEditing] = useState(!existingToday);
  const [sleepHours, setSleepHours] = useState(
    existingToday?.sleepHours !== null && existingToday?.sleepHours !== undefined
      ? String(existingToday.sleepHours)
      : ""
  );
  const [waterGlasses, setWaterGlasses] = useState(
    existingToday?.waterGlasses !== null && existingToday?.waterGlasses !== undefined
      ? String(existingToday.waterGlasses)
      : ""
  );
  const [stressLevel, setStressLevel] = useState<number | null>(
    existingToday?.stressLevel ?? null
  );
  const [symptomRating, setSymptomRating] = useState<number | null>(
    existingToday?.symptomRating ?? null
  );
  const [notes, setNotes] = useState(existingToday?.notes || "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");

  const startEdit = (entry: DailyCheckIn) => {
    setSleepHours(entry.sleepHours !== null ? String(entry.sleepHours) : "");
    setWaterGlasses(entry.waterGlasses !== null ? String(entry.waterGlasses) : "");
    setStressLevel(entry.stressLevel);
    setSymptomRating(entry.symptomRating);
    setNotes(entry.notes || "");
    setErrors({});
    setSavedNotice("");
    setEditing(true);
  };

  const handleSaveCheckIn = async () => {
    setSavedNotice("");
    const result = validateDailyCheckInInput({
      localDate: today,
      sleepHours,
      waterGlasses,
      stressLevel,
      symptomRating,
      notes,
      meals: existingToday?.meals || [],
      productsUsed: existingToday?.productsUsed || [],
    });

    if (!result.valid || !result.sanitized) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const localEntry: DailyCheckIn = {
        id: existingToday?.id || `local-${Date.now()}`,
        ...result.sanitized,
        updatedAt: new Date().toISOString(),
      };
      const persisted = await upsertRemoteCheckIn(localEntry);
      saveCheckIn(persisted);
      setEditing(false);
      setSavedNotice("Today's check-in saved.");
    } catch (err: any) {
      setErrors({ form: err?.message || "Could not save check-in. Try again." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteToday = () => {
    if (!existingToday) return;
    showAlert("Delete today's check-in?", "This removes today's logged values.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteRemoteCheckIn(today);
            update((d) => {
              d.checkIns = d.checkIns.filter((c) => c.localDate !== today);
            });
            setSleepHours("");
            setWaterGlasses("");
            setStressLevel(null);
            setSymptomRating(null);
            setNotes("");
            setEditing(true);
            setSavedNotice("Today's check-in removed.");
          } catch (err: any) {
            showAlert("Error", err?.message || "Could not delete check-in.");
          }
        },
      },
    ]);
  };

  const handleRoutineAction = async (status: "done" | "skipped") => {
    if (!nextRoutine) return;
    const comp = {
      id: `${nextRoutine.id}-${today}`,
      catalogItemId: nextRoutine.id,
      localDate: today,
      schedule: nextRoutine.schedule,
      status,
      completedAt: new Date().toISOString(),
    };
    update((d) => {
      d.routineCompletions = [
        comp,
        ...d.routineCompletions.filter(
          (r) => !(r.catalogItemId === nextRoutine.id && r.localDate === today)
        ),
      ];
    });
    await upsertRemoteRoutineCompletion(comp).catch(() => {});
  };

  const greetingName = data.profile.name ? `, ${data.profile.name}` : "";
  const recentRealCheckIns = data.checkIns.filter((c) => !c.isExample).slice(0, 4);

  const openSec = (sec: AnalyzeSection) => {
    if (onOpenIntelligence) onOpenIntelligence(sec);
    else setTab("analyze");
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Personalized Welcome Header */}
      <View style={styles.heroHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.dateKicker}>{today}</Text>
          <Text style={styles.title}>Good day{greetingName}</Text>
          <Text style={styles.subtitle}>
            Your skin, hair, and nutrition intelligence workspace.
          </Text>
        </View>
        <View style={styles.headerActions}>
          <StatusBadge
            label={
              coverage.loggedThisWeek === 0
                ? "No check-in yet"
                : `${coverage.loggedThisWeek} check-ins this week`
            }
            tone={coverage.loggedThisWeek > 0 ? "teal" : "neutral"}
          />
          <SecondaryButton
            label="Ask AI Assistant"
            onPress={() => openSec("assistant")}
          />
        </View>
      </View>

      {exampleCheckIn ? (
        <SectionCard tone="teal">
          <View style={styles.rowIconTitle}>
            <Sparkles size={16} color={C.emerald} />
            <Text style={styles.cardTitleSmall}>Starter example (replace with your own)</Text>
          </View>
          <Text style={styles.copy}>
            Example log: {exampleCheckIn.sleepHours}h sleep · {exampleCheckIn.waterGlasses} glasses
            water · symptom {exampleCheckIn.symptomRating}/3. Saving today's check-in clears this
            example automatically.
          </Text>
        </SectionCard>
      ) : null}

      {/* Health Intelligence Summary Grid */}
      <View style={[styles.summaryStrip, isWide ? styles.summaryStripWide : null]}>
        <SectionCard style={styles.summaryTile}>
          <MetricRing
            value={coverage.loggedThisWeek}
            max={7}
            size={68}
            strokeWidth={7}
            label={`${coverage.loggedThisWeek}/7`}
            sublabel="Weekly check-ins"
          />
        </SectionCard>

        <Pressable
          style={[styles.summaryTileCard, isWide ? { flex: 1 } : null]}
          onPress={() => openSec("skin")}
          accessibilityRole="button"
        >
          <View style={styles.tileTop}>
            <Sparkles size={16} color={C.emerald} />
            <Text style={styles.tileLabel}>Skin Summary</Text>
          </View>
          <Text style={styles.tileValue}>
            {skinPhotosCount > 0 ? `${skinPhotosCount} photo${skinPhotosCount > 1 ? "s" : ""}` : "No photos"}
          </Text>
          <Text style={styles.tileMeta}>
            {data.products.length > 0
              ? `${data.products.length} product(s) logged`
              : "Not enough data — log products or check-ins"}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.summaryTileCard, isWide ? { flex: 1 } : null]}
          onPress={() => openSec("hair")}
          accessibilityRole="button"
        >
          <View style={styles.tileTop}>
            <Droplets size={16} color={C.emerald} />
            <Text style={styles.tileLabel}>Hair Summary</Text>
          </View>
          <Text style={styles.tileValue}>
            {hairPhotosCount > 0 ? `${hairPhotosCount} photo${hairPhotosCount > 1 ? "s" : ""}` : "No photos"}
          </Text>
          <Text style={styles.tileMeta}>
            {data.profile.concerns.some((c) => c.includes("scalp") || c.includes("hair"))
              ? "Active scalp/hair focus"
              : "Optional scalp journal ready"}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.summaryTileCard, isWide ? { flex: 1 } : null]}
          onPress={() => setTab("nutrition")}
          accessibilityRole="button"
        >
          <View style={styles.tileTop}>
            <Salad size={16} color={C.emerald} />
            <Text style={styles.tileLabel}>Nutrition Overview</Text>
          </View>
          <Text style={styles.tileValue}>{mealsTodayCount} meals today</Text>
          <Text style={styles.tileMeta}>
            {data.profile.dietPreferences.length > 0
              ? data.profile.dietPreferences.map((d) => d.replace(/_/g, " ")).join(", ")
              : "Meal ideas ready without scan"}
          </Text>
        </Pressable>
      </View>

      {/* Main 2-Column Workspace */}
      <View style={isWide ? styles.twoCol : undefined}>
        {/* Left Column: Daily Check-In + 7-Day Visualization */}
        <View style={isWide ? styles.colPrimary : undefined}>
          <SectionCard>
            <View style={styles.cardHeaderRow}>
              <View style={styles.rowIconTitle}>
                <Calendar size={18} color={C.emerald} />
                <Text style={styles.cardTitle}>Today's check-in</Text>
              </View>
              {existingToday && !editing ? (
                <TertiaryButton label="Edit" onPress={() => startEdit(existingToday)} />
              ) : null}
            </View>

            {savedNotice ? (
              <View style={{ marginBottom: 12 }}>
                <StatusBadge label={savedNotice} tone="green" />
              </View>
            ) : null}

            {existingToday && !editing ? (
              <View>
                <View style={styles.metricsGrid}>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricLabel}>Sleep</Text>
                    <Text style={styles.metricVal}>
                      {existingToday.sleepHours !== null ? `${existingToday.sleepHours} h` : "—"}
                    </Text>
                  </View>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricLabel}>Water</Text>
                    <Text style={styles.metricVal}>
                      {existingToday.waterGlasses !== null
                        ? `${existingToday.waterGlasses} glasses`
                        : "—"}
                    </Text>
                  </View>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricLabel}>Stress (1-5)</Text>
                    <Text style={styles.metricVal}>
                      {existingToday.stressLevel !== null ? `${existingToday.stressLevel}/5` : "—"}
                    </Text>
                  </View>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricLabel}>Symptom (0-3)</Text>
                    <Text style={styles.metricVal}>
                      {existingToday.symptomRating !== null
                        ? `${existingToday.symptomRating}/3`
                        : "—"}
                    </Text>
                  </View>
                </View>

                {existingToday.notes ? (
                  <Text style={styles.notesText}>Notes: {existingToday.notes}</Text>
                ) : null}

                <View style={styles.btnRow}>
                  <SecondaryButton
                    label="Update today"
                    onPress={() => startEdit(existingToday)}
                    style={{ flex: 1 }}
                  />
                  <TertiaryButton label="Delete" danger onPress={handleDeleteToday} />
                </View>
              </View>
            ) : (
              <View>
                <Text style={styles.helperText}>
                  Leave any field blank if unrecorded — missing values stay null, never zero.
                </Text>
                {errors.form ? (
                  <View style={{ marginBottom: 10 }}>
                    <StatusBadge label={errors.form} tone="coral" />
                  </View>
                ) : null}

                <View style={styles.inputRow}>
                  <View style={{ flex: 1 }}>
                    <FieldInput
                      label="Sleep (hours)"
                      hint="0-24, optional"
                      value={sleepHours}
                      onChangeText={setSleepHours}
                      keyboardType="decimal-pad"
                      placeholder="e.g., 7.5"
                      error={errors.sleepHours}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <FieldInput
                      label="Water (glasses)"
                      hint="0-30, optional"
                      value={waterGlasses}
                      onChangeText={setWaterGlasses}
                      keyboardType="number-pad"
                      placeholder="e.g., 6"
                      error={errors.waterGlasses}
                    />
                  </View>
                </View>

                <Text style={styles.groupLabel}>Symptom rating (0 = calm, 3 = high)</Text>
                <View style={styles.chipRow}>
                  {[0, 1, 2, 3].map((val) => (
                    <Chip
                      key={val}
                      label={`${val}`}
                      selected={symptomRating === val}
                      onPress={() => setSymptomRating(symptomRating === val ? null : val)}
                    />
                  ))}
                </View>

                <Text style={styles.groupLabel}>Stress level (1 = low, 5 = high)</Text>
                <View style={styles.chipRow}>
                  {[1, 2, 3, 4, 5].map((val) => (
                    <Chip
                      key={val}
                      label={`${val}`}
                      selected={stressLevel === val}
                      onPress={() => setStressLevel(stressLevel === val ? null : val)}
                    />
                  ))}
                </View>

                <FieldInput
                  label="Notes (optional)"
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Meals, new products, or changes noticed today"
                  multiline
                />

                <View style={styles.btnRow}>
                  <PrimaryButton
                    label="Save check-in"
                    onPress={handleSaveCheckIn}
                    loading={saving}
                    style={{ flex: 1 }}
                  />
                  {existingToday ? (
                    <TertiaryButton label="Cancel" onPress={() => setEditing(false)} />
                  ) : null}
                </View>
              </View>
            )}
          </SectionCard>

          <SectionCard>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>7-day sleep trend</Text>
              <TertiaryButton label="Full timeline" onPress={() => setTab("reports")} />
            </View>
            <TrendLineChart
              values={sleep7Series}
              labels={last7Dates.map((d) => d.slice(5))}
              maxValue={12}
              height={130}
            />
          </SectionCard>
        </View>

        {/* Right Column: Next Routine, Pattern Observation, Quick-Access Intelligence, History */}
        <View style={isWide ? styles.colSecondary : undefined}>
          {nextRoutine ? (
            <SectionCard>
              <View style={styles.rowIconTitle}>
                <CheckCircle2 size={18} color={C.emerald} />
                <Text style={styles.cardTitle}>Next routine step</Text>
              </View>
              <Text style={styles.routineTitle}>{nextRoutine.title}</Text>
              <Text style={styles.routineMeta}>
                {nextRoutine.schedule} · {nextRoutine.duration} · {nextRoutine.reason}
              </Text>
              {nextRoutine.steps.map((s, i) => (
                <Text key={i} style={styles.stepText}>
                  • {s}
                </Text>
              ))}
              <Text style={styles.safetyHint}>{nextRoutine.safetyNote}</Text>
              {routineStatusToday ? (
                <View style={{ marginBottom: 10 }}>
                  <StatusBadge
                    label={
                      routineStatusToday === "done"
                        ? "Completed today"
                        : "Skipped today — no penalty"
                    }
                    tone={routineStatusToday === "done" ? "green" : "neutral"}
                  />
                </View>
              ) : null}
              <View style={styles.btnRow}>
                <PrimaryButton
                  label="Mark done"
                  onPress={() => handleRoutineAction("done")}
                  style={{ flex: 1 }}
                />
                <SecondaryButton
                  label="Skip"
                  onPress={() => handleRoutineAction("skipped")}
                />
              </View>
            </SectionCard>
          ) : null}

          <SectionCard tone={pattern.qualified ? "teal" : "default"}>
            <View style={styles.rowIconTitle}>
              <Sparkles size={18} color={C.emerald} />
              <Text style={styles.cardTitle}>Pattern intelligence</Text>
            </View>
            <Text style={styles.copy}>{pattern.message}</Text>
            <TertiaryButton label="Inspect rule & reports" onPress={() => setTab("reports")} />
          </SectionCard>

          <SectionCard>
            <Text style={styles.cardTitle}>Intelligence modules</Text>
            <View style={[styles.quickGrid, isDesktop ? styles.quickGridDesktop : null]}>
              {[
                { key: "skin" as const, title: "Skin Intelligence", Icon: Sparkles },
                { key: "hair" as const, title: "Hair Intelligence", Icon: Droplets },
                { key: "gaps" as const, title: "Gap Analyzer", Icon: Layers },
                { key: "assistant" as const, title: "AI Assistant", Icon: MessageSquare },
                { key: "lab" as const, title: "Blood Reports", Icon: FlaskConical },
              ].map(({ key, title, Icon }) => (
                <Pressable
                  key={key}
                  onPress={() => openSec(key)}
                  style={styles.quickItem}
                  accessibilityRole="button"
                >
                  <View style={styles.quickIconBox}>
                    <Icon size={16} color={C.emerald} />
                  </View>
                  <Text style={styles.quickTitle}>{title}</Text>
                  <ArrowRight size={15} color={C.muted} />
                </Pressable>
              ))}
            </View>
          </SectionCard>

          <SectionCard>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Recent check-in history</Text>
              <TertiaryButton label="View all" onPress={() => setTab("reports")} />
            </View>
            {recentRealCheckIns.length === 0 ? (
              <Text style={styles.copy}>No dated check-ins saved yet. Save today's entry to begin.</Text>
            ) : (
              recentRealCheckIns.map((c) => (
                <View key={c.localDate} style={styles.historyRow}>
                  <Text style={styles.historyDate}>{c.localDate}</Text>
                  <Text style={styles.historyVals}>
                    Sleep {c.sleepHours !== null ? `${c.sleepHours}h` : "—"} · Symptom{" "}
                    {c.symptomRating !== null ? `${c.symptomRating}/3` : "—"}
                  </Text>
                </View>
              ))
            )}
          </SectionCard>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Space.sm,
    paddingBottom: Space.lg,
  },
  heroHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: Space.sm,
  },
  dateKicker: {
    fontSize: 12,
    fontWeight: "700",
    color: C.emerald,
    letterSpacing: 0.4,
    marginBottom: 2,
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
  },
  headerActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
  },
  summaryStrip: {
    gap: 12,
    marginBottom: Space.sm,
  },
  summaryStripWide: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  summaryTile: {
    marginBottom: 0,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 140,
  },
  summaryTileCard: {
    backgroundColor: C.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    justifyContent: "space-between",
  },
  tileTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  tileLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: C.muted,
  },
  tileValue: {
    fontSize: 18,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
    marginBottom: 4,
  },
  tileMeta: {
    fontSize: 12,
    color: C.muted,
    lineHeight: 16,
  },
  twoCol: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Space.sm,
  },
  colPrimary: {
    flex: 1.05,
  },
  colSecondary: {
    flex: 0.95,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  rowIconTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
  },
  cardTitleSmall: {
    fontSize: 14,
    fontWeight: "700",
    color: C.emerald,
  },
  copy: {
    fontSize: 14,
    color: C.body,
    lineHeight: 20,
    marginBottom: 6,
  },
  helperText: {
    fontSize: 13,
    color: C.muted,
    lineHeight: 19,
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: "row",
    gap: 12,
  },
  groupLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  btnRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 12,
  },
  metricBox: {
    minWidth: "46%",
    flex: 1,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
  },
  metricLabel: {
    fontSize: 12,
    color: C.muted,
    marginBottom: 2,
  },
  metricVal: {
    fontSize: 17,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
  },
  notesText: {
    fontSize: 13,
    color: C.body,
    marginBottom: 12,
  },
  routineTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
    marginBottom: 4,
  },
  routineMeta: {
    fontSize: 12,
    fontWeight: "600",
    color: C.emerald,
    marginBottom: 8,
  },
  stepText: {
    fontSize: 13,
    color: C.body,
    lineHeight: 19,
    marginBottom: 4,
  },
  safetyHint: {
    fontSize: 12,
    color: C.muted,
    marginTop: 4,
    marginBottom: 10,
  },
  quickGrid: {
    gap: 8,
    marginTop: 8,
  },
  quickGridDesktop: {
    gap: 8,
  },
  quickItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    minHeight: 44,
  },
  quickIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: C.mintSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  quickTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: C.dark,
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  historyDate: {
    fontSize: 13,
    fontWeight: "700",
    color: C.dark,
  },
  historyVals: {
    fontSize: 13,
    color: C.muted,
  },
});
