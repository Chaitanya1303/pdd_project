import React, { useEffect, useMemo, useRef, useState } from "react";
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
  ArrowUpRight,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Droplets,
  FlaskConical,
  Layers,
  Salad,
  Sparkles,
} from "lucide-react-native";
import { useApp } from "../../context/AppContext";
import { useTheme, useThemedStyles } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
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
import { Fonts, Radius, Space, type ThemePalette } from "../../theme/tokens";
import { showAlert } from "../../utils/mediaPicker";
import { AnimatedNumber, MetricRing, TrendLineChart } from "../ui/Charts";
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

function getTimeGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function HomeTab({
  onOpenIntelligence,
  scrollToTopSignal,
}: {
  onOpenIntelligence?: (section: AnalyzeSection) => void;
  scrollToTopSignal?: number;
}) {
  const { data, saveCheckIn, update, setTab, userProfile } = useApp();
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { showToast } = useToast();
  const { width } = useWindowDimensions();
  const isWide = width >= 780;
  const scrollRef = useRef<ScrollView>(null);
  const [now, setNow] = useState(() => new Date());
  const [insightExpanded, setInsightExpanded] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (scrollToTopSignal && scrollToTopSignal > 0) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }
  }, [scrollToTopSignal]);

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

  const skinPhotos = data.photoJournal.filter(
    (p) => p.category === "skin" && p.deletionStatus !== "deleted"
  );
  const hairPhotos = data.photoJournal.filter(
    (p) => p.category === "hair" && p.deletionStatus !== "deleted"
  );
  const mealsTodayCount = existingToday?.meals.length || 0;
  const confirmedLabs = data.labDocuments.length;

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
      showToast("Today's check-in saved", "success");
    } catch (err: any) {
      setErrors({ form: err?.message || "Could not save check-in. Try again." });
      showToast("Could not save check-in", "error");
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
            showToast("Today's check-in removed", "info");
          } catch (err: any) {
            showAlert("Error", err?.message || "Could not delete check-in.");
            showToast("Could not delete check-in", "error");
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
    showToast(status === "done" ? "Routine marked done" : "Routine skipped — no penalty", "success");
  };

  const openSec = (sec: AnalyzeSection) => {
    if (onOpenIntelligence) onOpenIntelligence(sec);
    else setTab("analyze");
  };

  const displayName = data.profile.name || userProfile?.name || "";
  const recentRealCheckIns = data.checkIns.filter((c) => !c.isExample).slice(0, 4);

  return (
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Spatial Dashboard Header */}
      <View style={styles.heroHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.dateKicker}>
            {now.toLocaleDateString("en-US", {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}{" "}
            ·{" "}
            {now.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
          <Text style={styles.title}>
            {getTimeGreeting()}
            {displayName ? `, ${displayName}` : ""}
          </Text>
          <Text style={styles.subtitle}>Your personal bio-intelligence overview.</Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={() => setTab("reports")}
            style={styles.iconCircle}
            accessibilityLabel="Check-in notifications and insights"
          >
            <Bell size={18} color={C.mint} />
          </Pressable>
          <SecondaryButton label="Ask GLOWTICS AI" onPress={() => openSec("assistant")} />
          <Pressable
            onPress={() => setTab("profile")}
            style={styles.avatarCircle}
            accessibilityLabel="Open profile"
          >
            <Text style={styles.avatarText}>
              {(displayName || "G").slice(0, 1).toUpperCase()}
            </Text>
          </Pressable>
        </View>
      </View>

      {exampleCheckIn ? (
        <SectionCard tone="teal">
          <View style={styles.rowIconTitle}>
            <Sparkles size={16} color={C.lime} />
            <Text style={styles.cardTitleSmall}>Starter Example (replace with your own check-in)</Text>
          </View>
          <Text style={styles.copy}>
            Sample record: {exampleCheckIn.sleepHours}h sleep · {exampleCheckIn.waterGlasses} glasses
            water · symptom {exampleCheckIn.symptomRating}/3. Saving today's check-in clears this
            example automatically.
          </Text>
        </SectionCard>
      ) : null}

      {/* 4 Main Overview Intelligence Cards */}
      <View style={[styles.fourGrid, isWide ? styles.fourGridWide : null]}>
        {/* 1. Skin Intelligence */}
        <Pressable
          onPress={() => openSec("skin")}
          style={[styles.intelCard, isWide ? styles.intelCardWide : null]}
          accessibilityRole="button"
        >
          <View style={styles.intelTop}>
            <View style={styles.intelIconBox}>
              <Sparkles size={18} color={C.mint} />
            </View>
            <ArrowUpRight size={16} color={C.muted} />
          </View>
          <Text style={styles.intelTitle}>Skin Intelligence</Text>
          <Text style={styles.intelStat}>
            {skinPhotos.length > 0 ? `${skinPhotos.length} private entry` : "Ready for check-in"}
          </Text>
          <Text style={styles.intelDesc}>
            {skinPhotos[0]?.aiObservation
              ? skinPhotos[0].aiObservation
              : "Log products, symptoms, or optional private skin photos."}
          </Text>
          <Text style={styles.intelLink}>View analysis →</Text>
        </Pressable>

        {/* 2. Hair Intelligence */}
        <Pressable
          onPress={() => openSec("hair")}
          style={[styles.intelCard, isWide ? styles.intelCardWide : null]}
          accessibilityRole="button"
        >
          <View style={styles.intelTop}>
            <View style={styles.intelIconBox}>
              <Droplets size={18} color={C.teal} />
            </View>
            <ArrowUpRight size={16} color={C.muted} />
          </View>
          <Text style={styles.intelTitle}>Hair Intelligence</Text>
          <Text style={styles.intelStat}>
            {hairPhotos.length > 0 ? `${hairPhotos.length} scalp entry` : "Scalp & routine tracking"}
          </Text>
          <Text style={styles.intelDesc}>
            {data.profile.concerns.some((c) => c.includes("scalp") || c.includes("hair"))
              ? "Active scalp/hair focus configured."
              : "Track scalp comfort, shedding, and gentle care habits."}
          </Text>
          <Text style={styles.intelLink}>Open Hair Intelligence →</Text>
        </Pressable>

        {/* 3. Nutrition Intelligence */}
        <Pressable
          onPress={() => setTab("nutrition")}
          style={[styles.intelCard, isWide ? styles.intelCardWide : null]}
          accessibilityRole="button"
        >
          <View style={styles.intelTop}>
            <View style={styles.intelIconBox}>
              <Salad size={18} color={C.lime} />
            </View>
            <ArrowUpRight size={16} color={C.muted} />
          </View>
          <Text style={styles.intelTitle}>Nutrition Intelligence</Text>
          <Text style={styles.intelStat}>
            <AnimatedNumber value={mealsTodayCount} /> meals logged today
          </Text>
          <Text style={styles.intelDesc}>
            {data.profile.dietPreferences.length > 0
              ? `Filtered: ${data.profile.dietPreferences.map((d) => d.replace(/_/g, " ")).join(", ")}`
              : "Whole-food ideas & meal logging without a scan."}
          </Text>
          <Text style={styles.intelLink}>Explore meals →</Text>
        </Pressable>

        {/* 4. Blood Report Intelligence */}
        <Pressable
          onPress={() => openSec("lab")}
          style={[styles.intelCard, isWide ? styles.intelCardWide : null]}
          accessibilityRole="button"
        >
          <View style={styles.intelTop}>
            <View style={styles.intelIconBox}>
              <FlaskConical size={18} color={C.mint} />
            </View>
            <ArrowUpRight size={16} color={C.muted} />
          </View>
          <Text style={styles.intelTitle}>Blood Report</Text>
          <Text style={styles.intelStat}>
            {confirmedLabs > 0 ? `${confirmedLabs} confirmed biomarker(s)` : "Prototype opt-in"}
          </Text>
          <Text style={styles.intelDesc}>
            {confirmedLabs > 0
              ? "Review extracted values & lab reference ranges."
              : "Upload & verify printed lab values without clinical claims."}
          </Text>
          <Text style={styles.intelLink}>Open Biomarkers →</Text>
        </Pressable>
      </View>

      {/* Main 2-Column Bio-Intelligence Grid */}
      <View style={isWide ? styles.twoCol : undefined}>
        {/* Left: Daily Check-In + 7-Day Sleep Trend */}
        <View style={isWide ? styles.colPrimary : undefined}>
          <SectionCard tilt delayMs={60}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.rowIconTitle}>
                <Calendar size={18} color={C.mint} />
                <Text style={styles.cardTitle}>Daily Bio Check-In ({today})</Text>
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
                  Leave unrecorded fields blank (stored as null, never zero).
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

          <SectionCard tilt delayMs={120}>
            <View style={styles.cardHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>7-Day Sleep Trajectory</Text>
                <Text style={styles.helperText}>Uninterpolated daily measurements</Text>
              </View>
              <MetricRing
                value={coverage.loggedThisWeek}
                max={7}
                size={60}
                strokeWidth={6}
                label={`${coverage.loggedThisWeek}/7`}
              />
            </View>
            <TrendLineChart
              values={sleep7Series}
              labels={last7Dates.map((d) => d.slice(5))}
              maxValue={12}
              height={140}
            />
          </SectionCard>
        </View>

        {/* Right: Insights, Next Routine, Quick Actions & Timeline */}
        <View style={isWide ? styles.colSecondary : undefined}>
          <SectionCard tilt delayMs={100} tone={pattern.qualified ? "teal" : "default"}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.rowIconTitle}>
                <Sparkles size={18} color={C.lime} />
                <Text style={styles.cardTitle}>Latest Bio-Intelligence Insight</Text>
              </View>
              <Pressable
                onPress={() => setInsightExpanded((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={insightExpanded ? "Collapse insight details" : "Expand insight details"}
              >
                {insightExpanded ? (
                  <ChevronUp size={16} color={C.mint} />
                ) : (
                  <ChevronDown size={16} color={C.mint} />
                )}
              </Pressable>
            </View>
            <Text style={styles.copy}>{pattern.message}</Text>
            {insightExpanded ? (
              <View style={{ marginBottom: 10, paddingTop: 6, borderTopWidth: 1, borderTopColor: C.border }}>
                <Text style={styles.safetyHint}>
                  Rule: {pattern.ruleVersion} · Qualified pairs: {pattern.totalPairs} ·{" "}
                  {pattern.limitations}
                </Text>
              </View>
            ) : null}
            <TertiaryButton label="Inspect rule & full timeline" onPress={() => setTab("reports")} />
          </SectionCard>

          {nextRoutine ? (
            <SectionCard tilt delayMs={160}>
              <View style={styles.rowIconTitle}>
                <CheckCircle2 size={18} color={C.mint} />
                <Text style={styles.cardTitle}>Personalized Next Step</Text>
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
                <SecondaryButton label="Skip" onPress={() => handleRoutineAction("skipped")} />
              </View>
            </SectionCard>
          ) : null}

          <SectionCard>
            <Text style={styles.cardTitle}>Quick Actions</Text>
            <View style={styles.quickActionsRow}>
              <SecondaryButton
                label="Gap Analyzer"
                onPress={() => openSec("gaps")}
                style={{ flex: 1 }}
              />
              <SecondaryButton
                label="GLOWTICS AI"
                onPress={() => openSec("assistant")}
                style={{ flex: 1 }}
              />
            </View>
            <View style={[styles.quickActionsRow, { marginTop: 8 }]}>
              <Layers size={14} color={C.muted} />
              <Text style={styles.safetyHint}>
                28-day coverage: {coverage.loggedInWindow}/28 days · Products logged:{" "}
                {data.products.length}
              </Text>
            </View>
          </SectionCard>

          <SectionCard tilt delayMs={220}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Bio-Intelligence Timeline</Text>
              <TertiaryButton label="View all" onPress={() => setTab("reports")} />
            </View>
            {recentRealCheckIns.length === 0 ? (
              <Text style={styles.copy}>
                No dated records yet. Save today's check-in to start your timeline.
              </Text>
            ) : (
              recentRealCheckIns.map((c, idx) => (
                <View key={c.localDate} style={[styles.historyRow, { gap: 10 }]}>
                  <View style={{ alignItems: "center", width: 14 }}>
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: idx === 0 ? C.lime : C.mint,
                      }}
                    />
                  </View>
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

const createStyles = (C: ThemePalette, isLight: boolean) =>
  StyleSheet.create({
  container: {
    padding: Space.sm,
    paddingBottom: Space.lg,
  },
  heroHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: Space.md,
  },
  dateKicker: {
    fontSize: 12,
    fontWeight: "700",
    color: C.mint,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: "700",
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
    alignItems: "center",
    gap: 10,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#071B19",
  },
  fourGrid: {
    gap: 12,
    marginBottom: Space.sm,
  },
  fourGridWide: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  intelCard: {
    backgroundColor: Platform.OS === "web" ? C.surface : C.bgSecondary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    ...(Platform.OS === "web"
      ? ({
          backdropFilter: "blur(26px)",
          WebkitBackdropFilter: "blur(26px)",
          boxShadow: isLight
            ? "0 10px 28px rgba(11,38,34,0.08), inset 0 1px 0 rgba(255,255,255,0.8)"
            : "0 10px 28px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.08)",
        } as any)
      : null),
  },
  intelCardWide: {
    flex: 1,
    minWidth: 220,
  },
  intelTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  intelIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(165, 243, 209, 0.12)",
    borderWidth: 1,
    borderColor: C.borderMint,
    alignItems: "center",
    justifyContent: "center",
  },
  intelTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
    marginBottom: 4,
  },
  intelStat: {
    fontSize: 13,
    fontWeight: "700",
    color: C.mint,
    marginBottom: 4,
  },
  intelDesc: {
    fontSize: 12,
    color: C.muted,
    lineHeight: 17,
    marginBottom: 10,
  },
  intelLink: {
    fontSize: 12,
    fontWeight: "700",
    color: C.lime,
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
    color: C.mint,
  },
  copy: {
    fontSize: 14,
    color: C.body,
    lineHeight: 20,
    marginBottom: 6,
  },
  helperText: {
    fontSize: 12,
    color: C.muted,
    lineHeight: 18,
    marginBottom: 10,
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
    backgroundColor: "rgba(255,255,255,0.05)",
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
    color: C.mint,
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
  quickActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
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
