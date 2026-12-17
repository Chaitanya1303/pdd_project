import React, { useEffect, useState } from "react";
import {
  Image as RNImage,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertCircle, Eye, EyeOff, ShieldCheck } from "lucide-react-native";
import logoGlow from "../../assets/images/logo-glow.png";
import { useApp } from "../context/AppContext";
import { loginUser, registerUser } from "../services/api";
import { supabase } from "../services/supabase";
import { C, Fonts, Radius, Space } from "../theme/tokens";
import { FieldInput, PrimaryButton, SectionCard } from "./ui/Primitives";

export function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWebDesktop = Platform.OS === "web" && width >= 900;
  const { setAuthToken, setIsAuthenticated, setUserProfile, setData } = useApp();

  const [isLogin, setIsLogin] = useState(true);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [nameError, setNameError] = useState("");
  const [generalError, setGeneralError] = useState("");
  const [resetNotice, setResetNotice] = useState("");

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsRecoveryMode(true);
        setGeneralError("");
        setResetNotice("Enter your new password below to update your account.");
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const switchMode = (loginMode: boolean) => {
    setIsLogin(loginMode);
    setEmailError("");
    setPasswordError("");
    setNameError("");
    setGeneralError("");
    setResetNotice("");
  };

  const handleForgotPassword = async () => {
    setGeneralError("");
    setResetNotice("");
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailError("Enter your account email first to receive a reset link.");
      return;
    }
    setIsLoading(true);
    try {
      const redirectTo =
        Platform.OS === "web" && typeof window !== "undefined"
          ? `${window.location.origin}${window.location.pathname}`
          : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        redirectTo ? { redirectTo } : undefined,
      );
      if (error) throw error;
      setResetNotice(`Password reset email sent to ${cleanEmail}. Check your inbox.`);
    } catch (err: any) {
      setGeneralError(err?.message || "Could not send password reset email.");
    } finally {
      setIsLoading(false);
    }
  };

  async function handleSubmit() {
    const trimmedEmail = email.trim();
    setEmailError("");
    setPasswordError("");
    setNameError("");
    setGeneralError("");

    let hasError = false;
    if (!trimmedEmail) {
      setEmailError("Email address is required.");
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError("Please enter a valid email address.");
      hasError = true;
    }

    if (!password) {
      setPasswordError("Password is required.");
      hasError = true;
    } else if (password.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      hasError = true;
    }

    if (!isLogin && name.trim().length < 2) {
      setNameError("Enter a name (at least 2 characters).");
      hasError = true;
    }

    if (hasError) return;

    setIsLoading(true);
    try {
      if (isRecoveryMode) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setIsRecoveryMode(false);
        setResetNotice("Password updated! Sign in with your new password.");
        setPassword("");
        return;
      }

      const response = isLogin
        ? await loginUser(trimmedEmail, password)
        : await registerUser({ name: name.trim(), email: trimmedEmail, password });

      setAuthToken(response.token);
      setUserProfile(response.userProfile);
      if (response.appData) {
        setData(response.appData);
      }
      setIsAuthenticated(true);
    } catch (err: any) {
      setGeneralError(err?.message || "Authentication failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          isWebDesktop ? styles.contentDesktop : null,
          {
            paddingTop: isWebDesktop ? 40 : Math.max(insets.top + 24, 40),
            paddingBottom: Math.max(insets.bottom + 24, 32),
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.shell, isWebDesktop ? styles.shellDesktop : null]}>
          {isWebDesktop ? (
            <View style={styles.infoPanel}>
              <View style={styles.brandRow}>
                <View style={styles.logoHalo}>
                  <RNImage source={logoGlow} style={styles.logo} />
                </View>
                <Text style={styles.brandTextLarge}>GLOWTICS</Text>
              </View>
              <Text style={styles.infoTitle}>
                Your spatial bio-intelligence console for skin, hair &amp; nutrition.
              </Text>
              <Text style={styles.infoCopy}>
                Sign in to access your daily check-ins, 28-day trend visualizations, ingredient
                compatibility analyzer, and private photo vault.
              </Text>
              <View style={styles.trustPill}>
                <ShieldCheck size={18} color={C.mint} />
                <Text style={styles.trustText}>
                  Protected by Supabase Auth &amp; per-user Row Level Security
                </Text>
              </View>
            </View>
          ) : null}

          <SectionCard style={isWebDesktop ? [styles.card, styles.cardWeb] : styles.card}>
            {!isWebDesktop ? (
              <View style={styles.brandRow}>
                <View style={styles.logoHalo}>
                  <RNImage source={logoGlow} style={styles.logo} />
                </View>
                <Text style={styles.brandText}>GLOWTICS</Text>
              </View>
            ) : null}

            <Text style={styles.title}>
              {isRecoveryMode ? "Set new password" : isLogin ? "Welcome back" : "Create account"}
            </Text>
            <Text style={styles.subtitle}>
              {isRecoveryMode
                ? "Choose a new password (at least 8 characters) for your account."
                : isLogin
                ? "Sign in to open your bio-intelligence workspace."
                : "Create an account to sync check-ins, routines, and privacy preferences."}
            </Text>

            {generalError ? (
              <View style={styles.alertBox} accessibilityLiveRegion="polite">
                <AlertCircle size={18} color={C.coral} />
                <Text style={styles.alertText}>{generalError}</Text>
              </View>
            ) : null}

            {!isLogin ? (
              <FieldInput
                label="Full name"
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                error={nameError}
                autoCapitalize="words"
              />
            ) : null}

            <FieldInput
              label="Email address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              error={emailError}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />

            <View style={{ position: "relative" }}>
              <FieldInput
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="At least 8 characters"
                error={passwordError}
                secureTextEntry={!showPassword}
                autoComplete={isLogin ? "current-password" : "new-password"}
                style={{ paddingRight: 44 }}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                style={{ position: "absolute", right: 12, top: 34, padding: 6 }}
              >
                {showPassword ? (
                  <EyeOff size={17} color={C.muted} />
                ) : (
                  <Eye size={17} color={C.mint} />
                )}
              </Pressable>
            </View>

            {resetNotice ? (
              <View style={[styles.alertBox, { backgroundColor: C.tealTint, borderColor: C.borderMint }]}>
                <Text style={[styles.alertText, { color: C.mint }]}>{resetNotice}</Text>
              </View>
            ) : null}

            {isLogin ? (
              <Pressable
                onPress={handleForgotPassword}
                accessibilityRole="button"
                style={{ alignSelf: "flex-end", marginBottom: 10 }}
              >
                <Text style={styles.switchLink}>Forgot password?</Text>
              </Pressable>
            ) : null}

            <PrimaryButton
              label={
                isRecoveryMode ? "Update password" : isLogin ? "Sign in" : "Create account"
              }
              onPress={handleSubmit}
              loading={isLoading}
              style={{ marginTop: 4 }}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchHint}>
                {isLogin ? "New to GLOWTICS?" : "Already have an account?"}
              </Text>
              <Pressable
                onPress={() => switchMode(!isLogin)}
                accessibilityRole="button"
                style={styles.switchBtn}
              >
                <Text style={styles.switchLink}>
                  {isLogin ? "Create an account" : "Sign in"}
                </Text>
              </Pressable>
            </View>
          </SectionCard>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "transparent",
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: Space.sm,
  },
  contentDesktop: {
    paddingHorizontal: 36,
  },
  shell: {
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
  },
  shellDesktop: {
    maxWidth: 1080,
    flexDirection: "row",
    alignItems: "center",
    gap: 56,
  },
  infoPanel: {
    flex: 1,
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
  infoTitle: {
    fontSize: 36,
    fontWeight: "700",
    color: C.dark,
    lineHeight: 44,
    letterSpacing: -0.5,
    fontFamily: Fonts.display,
    marginBottom: 14,
  },
  infoCopy: {
    fontSize: 16,
    color: C.muted,
    lineHeight: 24,
    marginBottom: 22,
  },
  trustPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.borderMint,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: Radius.md,
  },
  trustText: {
    fontSize: 13,
    fontWeight: "600",
    color: C.mint,
    flex: 1,
  },
  card: {
    padding: Space.md,
  },
  cardWeb: {
    width: 440,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: Space.sm,
  },
  logo: {
    width: 24,
    height: 24,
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
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: C.muted,
    lineHeight: 20,
    marginBottom: Space.sm,
  },
  alertBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: C.coralTint,
    borderWidth: 1,
    borderColor: "rgba(252, 165, 165, 0.30)",
    marginBottom: 14,
  },
  alertText: {
    fontSize: 13,
    color: C.coral,
    flex: 1,
    lineHeight: 19,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: Space.sm,
  },
  switchHint: {
    fontSize: 14,
    color: C.muted,
  },
  switchBtn: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  switchLink: {
    fontSize: 14,
    fontWeight: "700",
    color: C.mint,
  },
});
