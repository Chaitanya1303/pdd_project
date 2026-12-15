import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { BarChart2, Calendar, Info, Sparkles } from "lucide-react-native";
import { useApp } from "../../context/AppContext";
import { useTheme, useThemedStyles } from "../../context/ThemeContext";
import {
  addCalendarDays,
  analyzeSleepSymptomPattern,
  computeCoverageStats,
  computeRollingMean7Day,
  formatLocalDate,
} from "../../domain/rulesEngine";
import { deleteRemoteCheckIn, saveRemoteInsightDismissal } from "../../services/api";
import { Fonts, Radius, Space, type ThemePalette } from "../../theme/tokens";
import { showAlert } from "../../utils/mediaPicker";
import { TermTooltip } from "../ui/BioLoaders";
import { MetricRing, TrendLineChart } from "../ui/Charts";
import {
  Chip,
  PrimaryButton,
  SectionCard,
  StatusBadge,
  TertiaryButton,
} from "../ui/Primitives";

export function ReportsTab() {
  const { data, update, setTab } = useApp();
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { width } = useWindowDimensions();
  const isWide = width >= 780;

  const [rangeDays, setRangeDays] = useState<7 | 28>(28);
  const [filterMetric, setFilterMetric] = useState<"all" | "sleep" | "symptoms">("all");
  const [chartMetric, setChartMetric] = useState<"sleepHours" | "symptomRating">("sleepHours");
  const [showRollingMean, setShowRollingMean] = useState(false);
  const [expandedRules, setExpandedRules] = useState(false);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);

  const today = formatLocalDate();
  const realCheckIns = useMemo(
    () =>
      data.checkIns
        .filter((c) => !c.isExample)
        .sort((a, b) => b.localDate.localeCompare(a.localDate)),
    [data.checkIns]
  );

  const cutoffDate = addCalendarDays(today, -(rangeDays - 1));
  const visibleCheckIns = useMemo(
    () =>
      realCheckIns.filter((c) => {
        if (c.localDate < cutoffDate || c.localDate > today) return false;
        if (filterMetric === "sleep") return c.sleepHours !== null;
        if (filterMetric === "symptoms") return c.symptomRating !== null;
        return true;
      }),
    [realCheckIns, cutoffDate, today, filterMetric]
  );

  const windowDates = useMemo(
    () => Array.from({ length: rangeDays }, (_, i) => addCalendarDays(cutoffDate, i)),
    [cutoffDate, rangeDays]
  );

  const rawSeries = useMemo(() => {
    const map = new Map(realCheckIns.map((c) => [c.localDate, c[chartMetric]]));
    return windowDates.map((d) => map.get(d) ?? null);
  }, [realCheckIns, windowDates, chartMetric]);

  const rollingSeries = useMemo(
    () => computeRollingMean7Day(realCheckIns, chartMetric, windowDates),
    [realCheckIns, chartMetric, windowDates]
  );

  const coverage = useMemo(
    () => computeCoverageStats(data.checkIns, rangeDays, today),
    [data.checkIns, rangeDays, today]
  );

  const pattern = useMemo(
    () => analyzeSleepSymptomPattern(data.checkIns, today),
    [data.checkIns, today]
  );
  const isDismissed = Boolean(data.dismissedInsights[pattern.insightKey]);

  const handleDismissInsight = async () => {
    update((d) => {
      d.dismissedInsights[pattern.insightKey] = new Date().toISOString();
    });
    await saveRemoteInsightDismissal(pattern.ruleVersion, pattern.insightKey).catch(() => {});
  };

  const handleDeleteEntry = (localDate: string) => {
    showAlert("Delete check-in?", `Remove the entry for ${localDate}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteRemoteCheckIn(localDate).catch(() => {});
          update((d) => {
            d.checkIns = d.checkIns.filter((c) => c.localDate !== localDate);
          });
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>History &amp; Reports</Text>
          <Text style={styles.subtitle}>
            Dated check-ins, data coverage, and explainable pattern rules without requiring any
            photo upload.
          </Text>
        </View>
        <StatusBadge
          label={`${coverage.loggedInWindow} of ${rangeDays} days logged`}
          tone={coverage.loggedInWindow > 0 ? "teal" : "neutral"}
        />
      </View>

      <View style={styles.filterRow}>
        <Chip label="Last 7 days" selected={rangeDays === 7} onPress={() => setRangeDays(7)} />
        <Chip label="Last 28 days" selected={rangeDays === 28} onPress={() => setRangeDays(28)} />
        <Chip label="All entries" selected={filterMetric === "all"} onPress={() => setFilterMetric("all")} />
        <Chip label="Has sleep" selected={filterMetric === "sleep"} onPress={() => setFilterMetric("sleep")} />
        <Chip
          label="Has symptom"
          selected={filterMetric === "symptoms"}
          onPress={() => setFilterMetric("symptoms")}
        />
      </View>

      <View style={isWide ? styles.twoCol : undefined}>
        <View style={isWide ? styles.col : undefined}>
          {/* 28-Day Interactive Check-In Calendar */}
          <SectionCard tilt delayMs={60}>
            <View style={styles.cardTitleRow}>
              <Calendar size={18} color={C.mint} />
              <Text style={styles.cardTitle}>28-Day Bio-Log Calendar</Text>
            </View>
            <Text style={styles.chartMeta}>
              Tap any day to inspect recorded check-in values (unlogged days remain blank).
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
              {Array.from({ length: 28 }, (_, i) => addCalendarDays(today, i - 27)).map((d) => {
                const entry = realCheckIns.find((c) => c.localDate === d);
                const selected = selectedCalendarDate === d;
                return (
                  <Pressable
                    key={d}
                    onPress={() => setSelectedCalendarDate(selected ? null : d)}
                    accessibilityRole="button"
                    accessibilityLabel={`Inspect ${d}`}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: entry
                        ? "rgba(165, 243, 209, 0.16)"
                        : "rgba(255, 255, 255, 0.04)",
                      borderWidth: 1,
                      borderColor: selected
                        ? C.lime
                        : entry
                        ? "rgba(165, 243, 209, 0.35)"
                        : C.border,
                    }}
                  >
                    <Text
                      style={{
                        color: entry ? C.mint : C.muted,
                        fontFamily: Fonts.body,
                        fontWeight: "600",
                        fontSize: 11,
                      }}
                    >
                      {d.slice(8)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {selectedCalendarDate ? (
              <View style={[styles.ruleBox, { marginTop: 10 }]}>
                {(() => {
                  const found = realCheckIns.find((c) => c.localDate === selectedCalendarDate);
                  if (!found) {
                    return (
                      <Text style={styles.ruleText}>
                        {selectedCalendarDate}: No check-in logged.
                      </Text>
                    );
                  }
                  return (
                    <Text style={styles.ruleText}>
                      {found.localDate} · Sleep {found.sleepHours ?? "—"}h · Water{" "}
                      {found.waterGlasses ?? "—"} · Stress {found.stressLevel ?? "—"}/5 · Symptom{" "}
                      {found.symptomRating ?? "—"}/3
                      {found.notes ? ` · "${found.notes}"` : ""}
                    </Text>
                  );
                })()}
              </View>
            ) : null}
          </SectionCard>

          {/* Visual Trend Chart */}
          <SectionCard tilt delayMs={120}>
            <View style={styles.chartHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>
                  {chartMetric === "sleepHours" ? "Sleep hours" : "Symptom rating (0-3)"}
                </Text>
                <Text style={styles.chartMeta}>
                  {showRollingMean
                    ? "7-day rolling mean (shown only when >= 4 days logged)"
                    : "Raw daily recorded values (gaps left uninterpolated)"}
                </Text>
              </View>
              <MetricRing
                value={coverage.loggedInWindow}
                max={rangeDays}
                size={60}
                strokeWidth={6}
                label={`${coverage.loggedInWindow}`}
              />
            </View>

            <View style={styles.filterRow}>
              <Chip
                label="Sleep"
                selected={chartMetric === "sleepHours"}
                onPress={() => setChartMetric("sleepHours")}
              />
              <Chip
                label="Symptoms"
                selected={chartMetric === "symptomRating"}
                onPress={() => setChartMetric("symptomRating")}
              />
              <Chip
                label={showRollingMean ? "7d rolling mean" : "Daily values"}
                selected={showRollingMean}
                onPress={() => setShowRollingMean((v) => !v)}
              />
            </View>
            <View style={{ marginBottom: 10 }}>
              <TermTooltip
                term="Rolling mean & Non-causal observation"
                explanation="7-day rolling mean requires at least 4 recorded days in a window so sparse logs aren't distorted. Pattern rules describe co-occurring records, not medical cause and effect."
              />
            </View>

            <TrendLineChart
              values={showRollingMean ? rollingSeries : rawSeries}
              labels={windowDates.map((d) => d.slice(5))}
              maxValue={chartMetric === "sleepHours" ? 12 : 3}
              height={150}
            />
          </SectionCard>

          {/* Explainable Pattern Card */}
          <SectionCard tone={pattern.qualified && !isDismissed ? "teal" : "default"}>
            <View style={styles.cardTitleRow}>
              <Sparkles size={18} color={C.emerald} />
              <Text style={styles.cardTitle}>{pattern.title}</Text>
            </View>

            {isDismissed ? (
              <View>
                <Text style={styles.copy}>You dismissed this observation.</Text>
                <TertiaryButton
                  label="Show observation again"
                  onPress={() =>
                    update((d) => {
                      delete d.dismissedInsights[pattern.insightKey];
                    })
                  }
                />
              </View>
            ) : (
              <View>
                <StatusBadge
                  label={
                    pattern.qualified
                      ? `Observation (${pattern.totalPairs} paired days)`
                      : "Not enough data"
                  }
                  tone={pattern.qualified ? "teal" : "neutral"}
                />
                <Text style={[styles.copy, { marginTop: 10 }]}>{pattern.message}</Text>

                <View style={styles.btnRow}>
                  <TertiaryButton
                    label={expandedRules ? "Hide rule & counts" : "Inspect rule & counts"}
                    onPress={() => setExpandedRules((v) => !v)}
                  />
                  {pattern.qualified ? (
                    <TertiaryButton label="Dismiss" onPress={handleDismissInsight} />
                  ) : null}
                </View>

                {expandedRules ? (
                  <View style={styles.ruleBox}>
                    <Text style={styles.ruleText}>
                      Rule v{pattern.ruleVersion}: {pattern.reason}
                    </Text>
                    <Text style={styles.ruleText}>{pattern.limitations}</Text>
                  </View>
                ) : null}
              </View>
            )}
          </SectionCard>

          <SectionCard>
            <View style={styles.cardTitleRow}>
              <Info size={18} color={C.emerald} />
              <Text style={styles.cardTitle}>What this can and cannot tell you</Text>
            </View>
            <Text style={styles.copy}>
              • Can show: dated changes in your logs, missing days, and whether next-day symptoms
              differed alongside recorded sleep.
            </Text>
            <Text style={styles.copy}>
              • Cannot prove: cause and effect, medical diagnoses, nutrient deficiencies, or
              treatment outcomes. Missing fields stay blank (never zero).
            </Text>
          </SectionCard>
        </View>

        {/* Dated Timeline */}
        <View style={isWide ? styles.col : undefined}>
          <SectionCard>
            <View style={styles.cardTitleRow}>
              <BarChart2 size={18} color={C.emerald} />
              <Text style={styles.cardTitle}>Check-in timeline</Text>
            </View>

            {visibleCheckIns.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>
                  Your trends will appear as you log check-ins. Start with today.
                </Text>
                <Text style={styles.copy}>
                  Even 1-2 recorded fields per day build an accurate timeline without needing photos.
                </Text>
                <PrimaryButton label="Log today" onPress={() => setTab("home")} />
              </View>
            ) : (
              visibleCheckIns.map((entry) => (
                <View key={entry.localDate} style={styles.timelineRow}>
                  <View style={styles.timelineHead}>
                    <Text style={styles.dateText}>{entry.localDate}</Text>
                    <TertiaryButton
                      label="Delete"
                      danger
                      onPress={() => handleDeleteEntry(entry.localDate)}
                    />
                  </View>
                  <Text style={styles.metricsLine}>
                    Sleep: {entry.sleepHours !== null ? `${entry.sleepHours}h` : "—"} · Water:{" "}
                    {entry.waterGlasses !== null ? `${entry.waterGlasses}` : "—"} · Stress:{" "}
                    {entry.stressLevel !== null ? `${entry.stressLevel}/5` : "—"} · Symptom:{" "}
                    {entry.symptomRating !== null ? `${entry.symptomRating}/3` : "—"}
                  </Text>
                  {entry.notes ? <Text style={styles.notesLine}>{entry.notes}</Text> : null}
                </View>
              ))
            )}
          </SectionCard>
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
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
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
  filterRow: {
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
  chartHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  chartMeta: {
    fontSize: 12,
    color: C.muted,
    marginTop: 2,
  },
  cardTitleRow: {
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
  copy: {
    fontSize: 14,
    color: C.body,
    lineHeight: 20,
    marginBottom: 8,
  },
  btnRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ruleBox: {
    marginTop: 8,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: C.border,
    gap: 6,
  },
  ruleText: {
    fontSize: 13,
    color: C.muted,
    lineHeight: 18,
  },
  emptyBox: {
    paddingVertical: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: C.dark,
    marginBottom: 6,
  },
  timelineRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  timelineHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateText: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
  },
  metricsLine: {
    fontSize: 13,
    color: C.body,
    marginTop: 2,
  },
  notesLine: {
    fontSize: 12,
    color: C.muted,
    marginTop: 4,
  },
  });
