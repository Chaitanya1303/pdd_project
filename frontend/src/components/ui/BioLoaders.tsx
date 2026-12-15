import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { HelpCircle } from "lucide-react-native";
import { useTheme, useThemedStyles } from "../../context/ThemeContext";
import { Fonts, Radius, type ThemePalette } from "../../theme/tokens";

/**
 * DNA-inspired SVG double-helix loader for bio-intelligence processing.
 */
export function DnaHelixLoader({ label = "Processing bio-intelligence..." }: { label?: string }) {
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.loaderWrap} accessibilityLiveRegion="polite">
      <View style={Platform.OS === "web" ? ({ className: "glow-spin-slow" } as any) : undefined}>
        <Svg width={44} height={44} viewBox="0 0 44 44">
          <Path
            d="M12 6 C28 14, 16 30, 32 38"
            stroke={C.mint}
            strokeWidth={2.4}
            fill="none"
            strokeLinecap="round"
          />
          <Path
            d="M32 6 C16 14, 28 30, 12 38"
            stroke={C.lime}
            strokeWidth={2.4}
            fill="none"
            strokeLinecap="round"
          />
          <Line x1={15} y1={13} x2={29} y2={13} stroke={C.teal} strokeWidth={1.6} />
          <Line x1={16} y1={22} x2={28} y2={22} stroke={C.teal} strokeWidth={1.6} />
          <Line x1={15} y1={31} x2={29} y2={31} stroke={C.teal} strokeWidth={1.6} />
          <Circle cx={12} cy={6} r={2.5} fill={C.mint} />
          <Circle cx={32} cy={38} r={2.5} fill={C.lime} />
        </Svg>
      </View>
      <Text style={styles.loaderLabel}>{label}</Text>
    </View>
  );
}

/**
 * Rotating molecular node loader for Skin, Hair, Blood, and Nutrition analysis states.
 */
export function MolecularLoader({ label = "Analyzing..." }: { label?: string }) {
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.loaderWrap} accessibilityLiveRegion="polite">
      <View style={Platform.OS === "web" ? ({ className: "glow-spin-slow" } as any) : undefined}>
        <Svg width={42} height={42} viewBox="0 0 42 42">
          <Circle cx={21} cy={21} r={14} stroke="rgba(165,243,209,0.28)" strokeWidth={1.5} fill="none" />
          <Line x1={21} y1={7} x2={33} y2={28} stroke={C.teal} strokeWidth={1.5} />
          <Line x1={33} y1={28} x2={9} y2={28} stroke={C.teal} strokeWidth={1.5} />
          <Line x1={9} y1={28} x2={21} y2={7} stroke={C.teal} strokeWidth={1.5} />
          <Circle cx={21} cy={7} r={3.2} fill={C.lime} />
          <Circle cx={33} cy={28} r={3.2} fill={C.mint} />
          <Circle cx={9} cy={28} r={3.2} fill={C.teal} />
          <Circle cx={21} cy={21} r={4} fill={C.mint} />
        </Svg>
      </View>
      <Text style={styles.loaderLabel}>{label}</Text>
    </View>
  );
}

/**
 * Sweeping mint scanning overlay shown over an image only while active analysis runs.
 */
export function ScanningOverlay({ label = "Reviewing image..." }: { label?: string }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.scanOverlay} pointerEvents="none">
      <View
        style={[
          styles.scanLine,
          Platform.OS === "web" ? ({ className: "glow-scan-line" } as any) : null,
        ]}
      />
      <View style={styles.scanBadge}>
        <Text style={styles.scanBadgeText}>{label}</Text>
      </View>
    </View>
  );
}

/**
 * Three-dot AI thinking indicator.
 */
export function AiThinkingDots() {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.dotsRow}>
      <View style={[styles.dot, Platform.OS === "web" ? ({ className: "glow-dot-1" } as any) : null]} />
      <View style={[styles.dot, Platform.OS === "web" ? ({ className: "glow-dot-2" } as any) : null]} />
      <View style={[styles.dot, Platform.OS === "web" ? ({ className: "glow-dot-3" } as any) : null]} />
    </View>
  );
}

/**
 * Interactive tooltip for scientific terms.
 */
export function TermTooltip({
  term,
  explanation,
}: {
  term: string;
  explanation: string;
}) {
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.tooltipWrap}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={styles.tooltipTrigger}
        accessibilityRole="button"
        accessibilityLabel={`Explain ${term}`}
      >
        <HelpCircle size={13} color={C.mint} />
        <Text style={styles.tooltipTerm}>{term}</Text>
      </Pressable>
      {open ? (
        <View style={styles.tooltipPop}>
          <Text style={styles.tooltipText}>{explanation}</Text>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (C: ThemePalette, isLight: boolean) =>
  StyleSheet.create({
    loaderWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 12,
      borderRadius: Radius.md,
      backgroundColor: isLight ? "rgba(220, 241, 234, 0.85)" : "rgba(16, 61, 53, 0.55)",
      borderWidth: 1,
      borderColor: C.borderMint,
    },
  loaderLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: C.mint,
    fontFamily: Fonts.body,
    flex: 1,
  },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(7, 27, 25, 0.45)",
    justifyContent: "flex-end",
    alignItems: "center",
    padding: 12,
    borderRadius: Radius.md,
    overflow: "hidden",
  },
  scanLine: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "45%",
    height: 2,
    backgroundColor: C.mint,
    ...(Platform.OS === "web"
      ? ({ boxShadow: "0 0 16px 3px rgba(165, 243, 209, 0.8)" } as any)
      : null),
  },
  scanBadge: {
    backgroundColor: "rgba(7, 27, 25, 0.85)",
    borderWidth: 1,
    borderColor: C.borderMint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  scanBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: C.mint,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: C.mint,
  },
  tooltipWrap: {
    alignSelf: "flex-start",
    marginVertical: 4,
  },
  tooltipTrigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: "rgba(165, 243, 209, 0.10)",
    borderWidth: 1,
    borderColor: C.border,
  },
  tooltipTerm: {
    fontSize: 12,
    fontWeight: "600",
    color: C.mint,
  },
  tooltipPop: {
    marginTop: 6,
    padding: 10,
    borderRadius: Radius.md,
    backgroundColor: C.bgSecondary,
    borderWidth: 1,
    borderColor: C.borderMint,
    maxWidth: 320,
  },
    tooltipText: {
      fontSize: 12,
      color: C.body,
      lineHeight: 17,
    },
  });
