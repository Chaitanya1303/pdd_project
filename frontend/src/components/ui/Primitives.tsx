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
import { C, Fonts, Radius, Space } from "../../theme/tokens";

export function SectionCard({
  children,
  style,
  tone = "default",
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: "default" | "teal" | "amber" | "coral";
}) {
  const toneStyle =
    tone === "teal"
      ? { backgroundColor: C.mintSoft, borderColor: "rgba(6, 95, 70, 0.18)" }
      : tone === "amber"
      ? { backgroundColor: C.amberTint, borderColor: "rgba(180, 83, 9, 0.22)" }
      : tone === "coral"
      ? { backgroundColor: C.coralTint, borderColor: "rgba(185, 28, 28, 0.22)" }
      : {};

  return <View style={[styles.card, toneStyle, style]}>{children}</View>;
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
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const bg = danger ? C.coral : hovered ? C.emeraldHover : C.emerald;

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
        { backgroundColor: bg },
        pressed && !disabled ? { opacity: 0.9 } : null,
        disabled || loading ? { opacity: 0.55 } : null,
        focused ? styles.focusRing : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#FFFFFF" />
      ) : (
        <Text style={styles.primaryBtnText}>{label}</Text>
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
        (hovered || pressed) && !disabled ? { backgroundColor: C.mintSoft } : null,
        disabled ? { opacity: 0.5 } : null,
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
  const cfg =
    tone === "teal"
      ? { bg: C.mintSoft, fg: C.emerald, Icon: CheckCircle2 }
      : tone === "amber"
      ? { bg: C.amberTint, fg: C.amber, Icon: AlertTriangle }
      : tone === "coral"
      ? { bg: C.coralTint, fg: C.coral, Icon: AlertCircle }
      : tone === "green"
      ? { bg: C.greenTint, fg: C.green, Icon: CheckCircle2 }
      : { bg: C.tint, fg: C.body, Icon: Info };

  const IconComp = cfg.Icon;
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: C.border,
    padding: Space.sm + 2,
    marginBottom: Space.sm,
    ...(Platform.OS === "web"
      ? { boxShadow: "0 1px 3px rgba(17, 24, 39, 0.04), 0 6px 20px rgba(17, 24, 39, 0.03)" }
      : {
          shadowColor: "#111827",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.04,
          shadowRadius: 8,
          elevation: 1,
        }),
  },
  primaryBtn: {
    minHeight: 44,
    paddingHorizontal: Space.sm + 2,
    paddingVertical: 11,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    fontFamily: Fonts.body,
  },
  secondaryBtn: {
    minHeight: 44,
    paddingHorizontal: Space.sm,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: C.emerald,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    color: C.emerald,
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
    color: C.emerald,
    fontSize: 14,
    fontWeight: "600",
    fontFamily: Fonts.body,
  },
  focusRing: {
    borderWidth: 2,
    borderColor: C.dark,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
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
    backgroundColor: C.surface,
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
    borderColor: C.emerald,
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
    borderColor: C.borderStrong,
    backgroundColor: C.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  chipSelected: {
    backgroundColor: C.mintSoft,
    borderColor: C.emerald,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "500",
    color: C.body,
    fontFamily: Fonts.body,
  },
  chipTextSelected: {
    color: C.emerald,
    fontWeight: "700",
  },
});
