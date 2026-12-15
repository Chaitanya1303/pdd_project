import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Image as RNImage,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Mail, Lock, User, ArrowRight, AlertCircle } from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { loginUser, registerUser } from "../services/api";
import logoGlow from "../../assets/images/logo-glow.png";

const { width: RAW_W } = Dimensions.get("window");
const W = Platform.OS === "web" ? Math.min(RAW_W, 520) : RAW_W;

const C = {
  bg: "#F8F8F6",
  surface: "#FFFFFF",
  teal: "#1A9E8F",
  muted: "#8A8882",
  dark: "#1C1B19",
  border: "rgba(28,27,25,0.08)",
  tealTint: "#E6F5F3",
  coral: "#D95F5F",
  coralTint: "#FBE7E7",
};

export function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { setAuthToken, setIsAuthenticated, setUserProfile, setData } = useApp();

  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Inline Validation States
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [nameError, setNameError] = useState("");
  const [generalError, setGeneralError] = useState("");

  // Animated fields for signup name field
  const nameFieldHeight = useRef(new Animated.Value(0)).current;
  const nameFieldOpacity = useRef(new Animated.Value(0)).current;

  // Ambient background orbs opacity
  const bgOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(bgOpacity, { toValue: 0.06, duration: 600, useNativeDriver: true }).start();
  }, []);

  useEffect(() => {
    // Reset all validation errors on toggle
    setEmailError("");
    setPasswordError("");
    setNameError("");
    setGeneralError("");
  }, [isLogin]);

  useEffect(() => {
    if (!isLogin) {
      const targetHeight = nameError ? 76 : 54;
      // Expand name field
      Animated.parallel([
        Animated.timing(nameFieldHeight, { toValue: targetHeight, duration: 250, useNativeDriver: false }),
        Animated.timing(nameFieldOpacity, { toValue: 1, duration: 250, useNativeDriver: false }),
      ]).start();
    } else {
      // Collapse name field
      Animated.parallel([
        Animated.timing(nameFieldHeight, { toValue: 0, duration: 200, useNativeDriver: false }),
        Animated.timing(nameFieldOpacity, { toValue: 0, duration: 200, useNativeDriver: false }),
      ]).start();
    }
  }, [isLogin, nameError]);

  async function handleSubmit() {
    const trimmedEmail = email.trim();

    // Reset validations
    setEmailError("");
    setPasswordError("");
    setNameError("");
    setGeneralError("");

    let hasError = false;

    if (!trimmedEmail) {
      setEmailError("Email address is required.");
      hasError = true;
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        setEmailError("Please enter a valid email address.");
        hasError = true;
      }
    }

    if (!password) {
      setPasswordError("Password is required.");
      hasError = true;
    } else if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      hasError = true;
    }

    if (!isLogin && !name.trim()) {
      setNameError("Full name is required.");
      hasError = true;
    }

    if (hasError) return;

    setIsLoading(true);
    try {
      if (isLogin) {
        const response = await loginUser(trimmedEmail, password);
        setAuthToken(response.token);
        setUserProfile(response.userProfile);
        
        // Hydrate fully synced appData from database
        if (response.appData) {
          setData(response.appData);
        }
        setIsAuthenticated(true);
      } else {
        const response = await registerUser({
          name: name.trim(),
          email: trimmedEmail,
          password,
        });
        setAuthToken(response.token);
        setUserProfile(response.userProfile);

        // Hydrate default state with user settings
        if (response.appData) {
          setData(response.appData);
        }
        setIsAuthenticated(true);
      }
    } catch (err: any) {
      setGeneralError(err.message || "An authentication error occurred.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Ambient background glowing layers - positioned absolutely and statically */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Animated.View
          style={[styles.radialGlowTopRight, { backgroundColor: C.teal, opacity: bgOpacity }]}
          pointerEvents="none"
        />
        <Animated.View
          style={[styles.radialGlowBottomLeft, { backgroundColor: C.teal, opacity: bgOpacity }]}
          pointerEvents="none"
        />
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: "transparent" }}
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: Math.max(insets.top + 24, 48),
            paddingBottom: Math.max(insets.bottom + 24, 32),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          {/* Header branding */}
          <View style={styles.header}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <RNImage
                source={logoGlow}
                style={{ width: 44, height: 44, resizeMode: "contain" }}
              />
              <Text style={{ fontSize: 28, fontWeight: "800", color: C.dark, letterSpacing: -0.5 }}>
                Glow<Text style={{ color: C.teal }}>Tics</Text>
              </Text>
            </View>
            <Text style={styles.title}>{isLogin ? "Welcome back" : "Create account"}</Text>
            <Text style={styles.subtitle}>
              {isLogin
                ? "Sign in to access your dashboard, diagnostic scans, and advice logs."
                : "Register today to start analyzing your skin, hair, and nutrition plan."}
            </Text>
          </View>

          {/* Form wrapper */}
          <View style={styles.form}>
            {/* General Error Alert */}
            {generalError ? (
              <View style={styles.generalErrorCard}>
                <AlertCircle size={16} color={C.coral} />
                <Text style={styles.generalErrorText}>{generalError}</Text>
              </View>
            ) : null}

            {/* Name Input (Only on Sign Up, Animated Height/Opacity) */}
            <Animated.View
              style={{
                height: nameFieldHeight,
                opacity: nameFieldOpacity,
                overflow: "hidden",
              }}
            >
              <View style={{ gap: 4 }}>
                <View style={styles.inputWrapper}>
                  <View style={styles.inputIcon}>
                    <User size={18} color={C.muted} />
                  </View>
                  <TextInput
                    style={[styles.input, nameError ? { borderColor: C.coral } : null]}
                    placeholder="Full Name"
                    placeholderTextColor={C.muted}
                    value={name}
                    onChangeText={(val) => {
                      setName(val);
                      setNameError("");
                    }}
                    autoCorrect={false}
                    returnKeyType="next"
                  />
                </View>
                {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
              </View>
            </Animated.View>

            {/* Email Address */}
            <View style={{ gap: 4 }}>
              <View style={styles.inputWrapper}>
                <View style={styles.inputIcon}>
                  <Mail size={18} color={C.muted} />
                </View>
                <TextInput
                  style={[styles.input, emailError ? { borderColor: C.coral } : null]}
                  placeholder="Email Address"
                  placeholderTextColor={C.muted}
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    setEmailError("");
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                />
              </View>
              {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
            </View>

            {/* Password */}
            <View style={{ gap: 4 }}>
              <View style={styles.inputWrapper}>
                <View style={styles.inputIcon}>
                  <Lock size={18} color={C.muted} />
                </View>
                <TextInput
                  style={[styles.input, passwordError ? { borderColor: C.coral } : null]}
                  placeholder="Password"
                  placeholderTextColor={C.muted}
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    setPasswordError("");
                  }}
                  secureTextEntry
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                />
              </View>
              {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}
            </View>

            {/* Action button */}
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isLoading}
              style={[styles.submitBtn, isLoading && { opacity: 0.75 }]}
              activeOpacity={0.88}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.submitText}>{isLogin ? "Sign In" : "Sign Up"}</Text>
                  <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.5} />
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Form Switcher */}
          <View style={styles.footer}>
            <TouchableOpacity onPress={() => setIsLogin(!isLogin)} activeOpacity={0.7}>
              <Text style={styles.switchText}>
                {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#F8F8F6",
  },
  container: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  radialGlowTopRight: {
    position: "absolute",
    top: -W * 0.55,
    right: -W * 0.55,
    width: W * 1.1,
    height: W * 1.1,
    borderRadius: W * 0.55,
  },
  radialGlowBottomLeft: {
    position: "absolute",
    bottom: -W * 0.45,
    left: -W * 0.45,
    width: W * 0.9,
    height: W * 0.9,
    borderRadius: W * 0.45,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    zIndex: 10,
  },
  header: {
    alignItems: "center",
    marginBottom: 28,
  },
  logoBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: C.tealTint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: C.dark,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13.5,
    color: C.muted,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 19.5,
    paddingHorizontal: 6,
  },
  form: {
    gap: 16,
  },
  inputWrapper: {
    position: "relative",
    justifyContent: "center",
  },
  inputIcon: {
    position: "absolute",
    left: 14,
    zIndex: 1,
  },
  input: {
    height: 52,
    paddingLeft: 44,
    paddingRight: 16,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    color: C.dark,
    fontSize: 14.5,
    fontWeight: "500",
  },
  submitBtn: {
    height: 52,
    borderRadius: 12,
    backgroundColor: C.teal,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  submitText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  footer: {
    marginTop: 24,
    alignItems: "center",
  },
  switchText: {
    fontSize: 14,
    fontWeight: "600",
    color: C.teal,
  },
  errorText: {
    color: C.coral,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
    fontWeight: "500",
  },
  generalErrorCard: {
    borderWidth: 1,
    borderColor: "rgba(217, 95, 95, 0.25)",
    backgroundColor: C.coralTint,
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  generalErrorText: {
    fontSize: 13,
    fontWeight: "500",
    color: C.coral,
    flex: 1,
    lineHeight: 17,
  },
});
