import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  BarChart2,
  Droplets,
  FlaskConical,
  Home as HomeIcon,
  Layers,
  Leaf,
  MessageSquare,
  Moon,
  Search,
  Sparkles,
  Sun,
  UserCircle,
  X,
} from "lucide-react-native";
import { useApp } from "../../context/AppContext";
import { useTheme, useThemedStyles } from "../../context/ThemeContext";
import { Fonts, Radius, type ThemePalette } from "../../theme/tokens";
import type { AnalyzeSection } from "../tabs/AnalyzeTab";

type PaletteItem = {
  id: string;
  group: "Modules" | "Quick Actions" | "Your Data";
  title: string;
  subtitle: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  onSelect: () => void;
};

export function CommandPalette({
  visible,
  onClose,
  onNavigate,
  onToggleTheme,
  isLightMode = false,
}: {
  visible: boolean;
  onClose: () => void;
  onNavigate: (tab: string, section?: AnalyzeSection) => void;
  onToggleTheme?: () => void;
  isLightMode?: boolean;
}) {
  const { data } = useApp();
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!visible) {
      setQuery("");
      return;
    }
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible, onClose]);

  const items = useMemo<PaletteItem[]>(() => {
    const base: PaletteItem[] = [
      {
        id: "mod-home",
        group: "Modules",
        title: "Dashboard",
        subtitle: "Bio-intelligence overview, daily check-in & timeline",
        Icon: HomeIcon,
        onSelect: () => onNavigate("home"),
      },
      {
        id: "mod-skin",
        group: "Modules",
        title: "Skin Intelligence",
        subtitle: "Private skin photo review & barrier indicators",
        Icon: Sparkles,
        onSelect: () => onNavigate("analyze", "skin"),
      },
      {
        id: "mod-hair",
        group: "Modules",
        title: "Hair Intelligence",
        subtitle: "Scalp & density observation review",
        Icon: Droplets,
        onSelect: () => onNavigate("analyze", "hair"),
      },
      {
        id: "mod-lab",
        group: "Modules",
        title: "Blood Report Intelligence",
        subtitle: "Extract & review real lab biomarkers",
        Icon: FlaskConical,
        onSelect: () => onNavigate("analyze", "lab"),
      },
      {
        id: "mod-nutrition",
        group: "Modules",
        title: "Nutrition Intelligence",
        subtitle: "Meal suggestions, macros & nutrient insights",
        Icon: Leaf,
        onSelect: () => onNavigate("nutrition"),
      },
      {
        id: "mod-ai",
        group: "Modules",
        title: "GLOWTICS AI Assistant",
        subtitle: "Context-aware Q&A across your logged records",
        Icon: MessageSquare,
        onSelect: () => onNavigate("analyze", "assistant"),
      },
      {
        id: "mod-gaps",
        group: "Modules",
        title: "Gap Analyzer",
        subtitle: "Product compatibility & missing data audit",
        Icon: Layers,
        onSelect: () => onNavigate("analyze", "gaps"),
      },
      {
        id: "mod-reports",
        group: "Modules",
        title: "History & Reports",
        subtitle: "7-day trends, 28-day calendar & sleep correlations",
        Icon: BarChart2,
        onSelect: () => onNavigate("reports"),
      },
      {
        id: "mod-profile",
        group: "Modules",
        title: "Profile & Privacy",
        subtitle: "Consent controls, export & account settings",
        Icon: UserCircle,
        onSelect: () => onNavigate("profile"),
      },
    ];

    if (onToggleTheme) {
      base.push({
        id: "act-theme",
        group: "Quick Actions",
        title: isLightMode ? "Switch to Deep Emerald Theme" : "Switch to Soft Mint Light Theme",
        subtitle: "Toggle visual surface contrast",
        Icon: isLightMode ? Moon : Sun,
        onSelect: onToggleTheme,
      });
    }

    const products = (data.products ?? []).slice(0, 6).map((p) => ({
      id: `prod-${p.id}`,
      group: "Your Data" as const,
      title: p.name,
      subtitle: `Product (${p.source || "manual"}) — open in Gap Analyzer`,
      Icon: Layers,
      onSelect: () => onNavigate("analyze", "gaps"),
    }));

    const labs = (data.labDocuments ?? []).slice(0, 5).map((l) => ({
      id: `lab-${l.id}`,
      group: "Your Data" as const,
      title: `${l.analyte}: ${l.value} ${l.unit}`,
      subtitle: `Lab entry${l.reportDate ? ` on ${l.reportDate}` : ""} — open Blood Report`,
      Icon: FlaskConical,
      onSelect: () => onNavigate("analyze", "lab"),
    }));

    const checkIns = (data.checkIns ?? [])
      .filter((c) => !c.isExample)
      .slice(0, 4)
      .map((c) => ({
        id: `ci-${c.localDate}`,
        group: "Your Data" as const,
        title: `Check-in: ${c.localDate}`,
        subtitle: `Sleep ${c.sleepHours ?? "—"}h · Stress ${c.stressLevel ?? "—"}/5 · Symptoms ${c.symptomRating ?? "—"}/3`,
        Icon: BarChart2,
        onSelect: () => onNavigate("reports"),
      }));

    return [...base, ...products, ...labs, ...checkIns];
  }, [data.products, data.labDocuments, data.checkIns, onNavigate, onToggleTheme, isLightMode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.panel} onPress={(e) => e.stopPropagation()}>
          <View style={styles.searchRow}>
            <Search size={16} color={C.mint} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search modules, products, labs, check-ins, or actions..."
              placeholderTextColor={C.muted}
              autoFocus
              style={styles.input}
            />
            {Platform.OS === "web" ? (
              <View style={styles.kbd}>
                <Text style={styles.kbdText}>ESC</Text>
              </View>
            ) : null}
            <Pressable onPress={onClose} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel="Close command palette">
              <X size={16} color={C.muted} />
            </Pressable>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {filtered.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>No matching modules or records found.</Text>
              </View>
            ) : (
              filtered.map((item) => {
                const { Icon } = item;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      item.onSelect();
                      onClose();
                    }}
                    style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                    accessibilityRole="button"
                  >
                    <View style={styles.rowIcon}>
                      <Icon size={15} color={C.mint} />
                    </View>
                    <View style={styles.rowBody}>
                      <Text style={styles.rowTitle}>{item.title}</Text>
                      <Text style={styles.rowSub} numberOfLines={1}>
                        {item.subtitle}
                      </Text>
                    </View>
                    <View style={styles.groupPill}>
                      <Text style={styles.groupText}>{item.group}</Text>
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createStyles = (C: ThemePalette, isLight: boolean) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: isLight ? "rgba(11, 38, 34, 0.35)" : "rgba(3, 14, 12, 0.72)",
      justifyContent: "flex-start",
      alignItems: "center",
      paddingTop: Platform.OS === "web" ? 84 : 56,
      paddingHorizontal: 16,
    },
    panel: {
      width: "100%",
      maxWidth: 620,
      maxHeight: 480,
      backgroundColor: isLight ? "#FFFFFF" : "#0A231F",
      borderRadius: Radius.xl,
      borderWidth: 1,
      borderColor: C.borderMint,
      overflow: "hidden",
      ...(Platform.OS === "web"
        ? ({
            backdropFilter: "blur(28px)",
            boxShadow: isLight
              ? "0 24px 64px rgba(11, 38, 34, 0.18)"
              : "0 24px 64px rgba(0,0,0,0.6)",
          } as object)
        : {}),
    },
    searchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    input: {
      flex: 1,
      color: C.dark,
      fontFamily: Fonts.body,
      fontSize: 14,
      ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : {}),
    },
    kbd: {
      paddingHorizontal: 6,
      paddingVertical: 3,
      borderRadius: 6,
      backgroundColor: C.tint,
      borderWidth: 1,
      borderColor: C.border,
    },
    kbdText: {
      color: C.muted,
      fontFamily: Fonts.body,
      fontWeight: "700",
      fontSize: 10,
      letterSpacing: 0.6,
    },
    closeBtn: {
      padding: 4,
    },
    list: {
      padding: 10,
    },
    empty: {
      paddingVertical: 32,
      alignItems: "center",
    },
    emptyText: {
      color: C.muted,
      fontFamily: Fonts.body,
      fontSize: 13,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: Radius.md,
    },
    rowPressed: {
      backgroundColor: C.tealTint,
    },
    rowIcon: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor: C.tealTint,
      borderWidth: 1,
      borderColor: C.borderMint,
      alignItems: "center",
      justifyContent: "center",
    },
    rowBody: {
      flex: 1,
    },
    rowTitle: {
      color: C.dark,
      fontFamily: Fonts.body,
      fontWeight: "600",
      fontSize: 13,
    },
    rowSub: {
      color: C.muted,
      fontFamily: Fonts.body,
      fontSize: 11,
      marginTop: 2,
    },
    groupPill: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: Radius.pill,
      backgroundColor: C.tint,
    },
    groupText: {
      color: C.muted,
      fontFamily: Fonts.body,
      fontWeight: "500",
      fontSize: 10,
    },
  });
