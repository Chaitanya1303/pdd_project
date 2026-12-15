import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react-native";
import { useTheme, useThemedStyles } from "../../context/ThemeContext";
import { Fonts, Radius, SIGNATURE_GRADIENT, Space, type ThemePalette } from "../../theme/tokens";

export function SectionCard({
  children,
  style,
  tone = "default",
  delayMs = 0,
  tilt = false,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: "default" | "teal" | "amber" | "coral";
  delayMs?: number;
  tilt?: boolean;
}) {
  const { palette: C, isLight } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [hovered, setHovered] = useState(false);
  const [tiltDeg, setTiltDeg] = useState({ rx: 0, ry: 0 });

  const toneStyle =
    tone === "teal"
      ? {
          backgroundColor: isLight ? "rgba(220, 241, 234, 0.92)" : "rgba(16, 61, 53, 0.55)",
          borderColor: C.borderMint,
        }
      : tone === "amber"
      ? { backgroundColor: C.amberTint, borderColor: "rgba(245, 158, 11, 0.35)" }
      : tone === "coral"
      ? { backgroundColor: C.coralTint, borderColor: "rgba(239, 68, 68, 0.35)" }
      : {};

  const handleMouseMove =
    Platform.OS === "web" && tilt
      ? (e: any) => {
          const rect = e.currentTarget?.getBoundingClientRect?.();
          if (!rect) return;
          const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
          const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
          setTiltDeg({
            rx: Math.round(-ny * 4 * 10) / 10,
            ry: Math.round(nx * 4 * 10) / 10,
          });
        }
      : undefined;

  return (
    <View
      // @ts-ignore web pointer & animation helpers
      className={Platform.OS === "web" ? "glow-fade-up" : undefined}
      onMouseEnter={Platform.OS === "web" ? () => setHovered(true) : undefined}
      onMouseLeave={
        Platform.OS === "web"
          ? () => {
              setHovered(false);
              setTiltDeg({ rx: 0, ry: 0 });
            }
          : undefined
      }
      onMouseMove={handleMouseMove}
      style={[
        styles.card,
        toneStyle,
        Platform.OS === "web" && delayMs > 0 ? ({ animationDelay: `${delayMs}ms` } as any) : null,
        hovered && Platform.OS === "web"
          ? ({
              borderColor: C.borderMint,
              transform: tilt
                ? `perspective(900px) rotateX(${tiltDeg.rx}deg) rotateY(${tiltDeg.ry}deg) translateY(-2px)`
                : "translateY(-2px)",
            } as any)
          : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  danger = false,
  accessibilityLabel,
  style,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  danger?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.primaryBtn,
        danger
          ? { backgroundColor: C.coral }
          : Platform.OS === "web"
          ? ({ backgroundImage: SIGNATURE_GRADIENT } as any)
          : { backgroundColor: C.mint },
        hovered && !disabled ? { opacity: 0.92 } : null,
        pressed && !disabled ? { opacity: 0.85 } : null,
        disabled || loading ? { opacity: 0.5 } : null,
        focused ? styles.focusRing : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#071B19" />
      ) : (
        <Text style={[styles.primaryBtnText, danger ? { color: "#FFFFFF" } : null]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
  accessibilityLabel,
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.secondaryBtn,
        (hovered || pressed) && !disabled ? styles.secondaryBtnHover : null,
        disabled ? { opacity: 0.45 } : null,
        focused ? styles.focusRing : null,
        style,
      ]}
    >
      <Text style={styles.secondaryBtnText}>{label}</Text>
    </Pressable>
  );
}

export function TertiaryButton({
  label,
  onPress,
  danger = false,
  accessibilityLabel,
  style,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.tertiaryBtn,
        pressed ? { opacity: 0.7 } : null,
        focused ? styles.focusRing : null,
        style,
      ]}
    >
      <Text style={[styles.tertiaryBtnText, danger ? { color: C.coral } : null]}>{label}</Text>
    </Pressable>
  );
}

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "teal" | "amber" | "coral" | "green";
}) {
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const cfg =
    tone === "teal" || tone === "green"
      ? { bg: C.tealTint, fg: C.mint, Icon: CheckCircle2 }
      : tone === "amber"
      ? { bg: C.amberTint, fg: C.amber, Icon: AlertTriangle }
      : tone === "coral"
      ? { bg: C.coralTint, fg: C.coral, Icon: AlertCircle }
      : { bg: C.tint, fg: C.body, Icon: Info };

  const IconComp = cfg.Icon;
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg, borderColor: C.border }]}>
      <IconComp size={14} color={cfg.fg} />
      <Text style={[styles.badgeText, { color: cfg.fg }]}>{label}</Text>
    </View>
  );
}

export function FieldInput({
  label,
  error,
  hint,
  style,
  ...rest
}: TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
}) {
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
      <TextInput
        placeholderTextColor={C.muted}
        accessibilityLabel={label}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          focused ? styles.inputFocused : null,
          error ? styles.inputError : null,
          style,
        ]}
        {...rest}
      />
      {error ? (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <AlertCircle size={14} color={C.coral} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        styles.chip,
        selected ? styles.chipSelected : null,
        focused ? styles.focusRing : null,
      ]}
    >
      <Text style={[styles.chipText, selected ? styles.chipTextSelected : null]}>{label}</Text>
    </Pressable>
  );
}

const createStyles = (C: ThemePalette, isLight: boolean) =>
  StyleSheet.create({
    card: {
      backgroundColor: Platform.OS === "web" ? C.surface : C.bgSecondary,
      borderRadius: Radius.lg,
      borderWidth: 1,
      borderColor: C.border,
      padding: Space.sm + 4,
      marginBottom: Space.sm,
      ...(Platform.OS === "web"
        ? ({
            backdropFilter: "blur(26px)",
            WebkitBackdropFilter: "blur(26px)",
            boxShadow: isLight
              ? "0 10px 28px rgba(11, 38, 34, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.8)"
              : "0 12px 32px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
            transition: "transform 180ms ease, border-color 180ms ease, background-color 180ms ease",
          } as any)
        : {
            shadowColor: "#000000",
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: isLight ? 0.08 : 0.25,
            shadowRadius: 12,
            elevation: 4,
          }),
    },
    cardHover: {
      borderColor: C.borderMint,
      ...(Platform.OS === "web" ? ({ transform: [{ translateY: -2 }] } as any) : null),
    },
    primaryBtn: {
      minHeight: 44,
      paddingHorizontal: Space.sm + 4,
      paddingVertical: 11,
      borderRadius: Radius.md,
      alignItems: "center",
      justifyContent: "center",
      ...(Platform.OS === "web"
        ? ({ boxShadow: "0 6px 20px rgba(84, 220, 192, 0.22)" } as any)
        : null),
    },
    primaryBtnText: {
      color: "#071B19",
      fontSize: 14,
      fontWeight: "700",
      fontFamily: Fonts.body,
    },
    secondaryBtn: {
      minHeight: 44,
      paddingHorizontal: Space.sm,
      paddingVertical: 10,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: C.borderStrong,
      backgroundColor: C.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    secondaryBtnHover: {
      backgroundColor: C.tealTint,
      borderColor: C.borderMint,
    },
    secondaryBtnText: {
      color: C.mint,
      fontSize: 14,
      fontWeight: "600",
      fontFamily: Fonts.body,
    },
    tertiaryBtn: {
      minHeight: 44,
      minWidth: 44,
      paddingHorizontal: 10,
      paddingVertical: 10,
      borderRadius: Radius.md,
      alignItems: "center",
      justifyContent: "center",
    },
    tertiaryBtnText: {
      color: C.teal,
      fontSize: 14,
      fontWeight: "600",
      fontFamily: Fonts.body,
    },
    focusRing: {
      borderWidth: 2,
      borderColor: C.lime,
    },
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: Radius.pill,
      borderWidth: 1,
      alignSelf: "flex-start",
    },
    badgeText: {
      fontSize: 12,
      fontWeight: "600",
      fontFamily: Fonts.body,
    },
    fieldWrap: {
      marginBottom: 14,
    },
    fieldLabel: {
      fontSize: 13,
      fontWeight: "600",
      color: C.dark,
      marginBottom: 4,
      fontFamily: Fonts.body,
    },
    fieldHint: {
      fontSize: 12,
      color: C.muted,
      marginBottom: 6,
    },
    input: {
      minHeight: 44,
      backgroundColor: isLight ? "#FFFFFF" : "rgba(7, 27, 25, 0.65)",
      borderWidth: 1,
      borderColor: C.borderStrong,
      borderRadius: Radius.md,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      color: C.dark,
      fontFamily: Fonts.body,
    },
    inputFocused: {
      borderColor: C.mint,
      borderWidth: 1.5,
    },
    inputError: {
      borderColor: C.coral,
      borderWidth: 1.5,
    },
    errorRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 6,
    },
    errorText: {
      fontSize: 13,
      color: C.coral,
      flex: 1,
    },
    chip: {
      minHeight: 40,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: Radius.pill,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.tint,
      justifyContent: "center",
      alignItems: "center",
    },
    chipSelected: {
      backgroundColor: C.tealTint,
      borderColor: C.mint,
    },
    chipText: {
      fontSize: 13,
      fontWeight: "500",
      color: C.muted,
      fontFamily: Fonts.body,
    },
    chipTextSelected: {
      color: C.mint,
      fontWeight: "700",
    },
  });
