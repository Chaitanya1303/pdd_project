import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image as RNImage,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Droplets,
  Zap,
  Salad,
  ChevronRight,
} from "lucide-react-native";
import logoGlow from "../../assets/images/logo-glow.png";

const { width: RAW_W } = Dimensions.get("window");
const W = Platform.OS === "web" ? Math.min(RAW_W, 520) : RAW_W;

const SLIDES = [
  {
    id: "skin",
    title: "AI Skin Diagnostics",
    description: "Get precision analysis of hydration, acne, skin age, and barrier metrics with modern dermal scanning.",
    Icon: Droplets,
    color: "#1A9E8F", // C.teal
  },
  {
    id: "hair",
    title: "Scalp & Hair Strength",
    description: "Analyze scalp moisture levels, sebum status, follicle strength, and get customized daily routines.",
    Icon: Zap,
    color: "#D4860B", // C.amber
  },
  {
    id: "nutrition",
    title: "AI Nutrition Coach",
    description: "Track key micro-nutrient status, meal macro balances, and discover clinically-proven foods.",
    Icon: Salad,
    color: "#2BAD6A", // C.green
  },
] as const;

interface Props {
  onComplete: () => void;
}

export function OnboardingScreen({ onComplete }: Props) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);

  // Slide content fade+scale animation
  const slideOpacity = useRef(new Animated.Value(1)).current;
  const slideScale = useRef(new Animated.Value(1)).current;

  // Ambient blob pulse animations
  const blobScale1 = useRef(new Animated.Value(1)).current;
  const blobOpacity1 = useRef(new Animated.Value(0.5)).current;
  const blobScale2 = useRef(new Animated.Value(1)).current;
  const blobOpacity2 = useRef(new Animated.Value(0.5)).current;

  // Logo entrance animation
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoTranslateY = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    // Logo entrance
    Animated.parallel([
      Animated.timing(logoOpacity, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.timing(logoTranslateY, { toValue: 0, duration: 800, useNativeDriver: true }),
    ]).start();

    // Blob 1 pulse (8s loop)
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(blobScale1, { toValue: 1.25, duration: 4000, useNativeDriver: true }),
          Animated.timing(blobOpacity1, { toValue: 0.7, duration: 4000, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(blobScale1, { toValue: 1, duration: 4000, useNativeDriver: true }),
          Animated.timing(blobOpacity1, { toValue: 0.4, duration: 4000, useNativeDriver: true }),
        ]),
      ])
    ).start();

    // Blob 2 pulse (10s loop, offset)
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(blobScale2, { toValue: 1.4, duration: 5000, useNativeDriver: true }),
          Animated.timing(blobOpacity2, { toValue: 0.65, duration: 5000, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(blobScale2, { toValue: 1, duration: 5000, useNativeDriver: true }),
          Animated.timing(blobOpacity2, { toValue: 0.4, duration: 5000, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, []);

  function goTo(nextStep: number) {
    // exit
    Animated.parallel([
      Animated.timing(slideOpacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(slideScale, { toValue: 0.96, duration: 180, useNativeDriver: true }),
    ]).start(() => {
      setStep(nextStep);
      // enter
      slideScale.setValue(1.04);
      Animated.parallel([
        Animated.timing(slideOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.timing(slideScale, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    });
  }

  function handleNext() {
    if (step < SLIDES.length - 1) {
      goTo(step + 1);
    } else {
      onComplete();
    }
  }

  const slide = SLIDES[step];
  const ActiveIcon = slide.Icon;

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      {/* Ambient blob — top right */}
      <Animated.View
        style={[
          styles.blob1,
          {
            backgroundColor: slide.color + "0E", // ~8% opacity
            opacity: blobOpacity1,
            transform: [{ scale: blobScale1 }],
          },
        ]}
      />
      {/* Ambient blob — bottom left */}
      <Animated.View
        style={[
          styles.blob2,
          {
            backgroundColor: slide.color + "0E",
            opacity: blobOpacity2,
            transform: [{ scale: blobScale2 }],
          },
        ]}
      />

      {/* Logo */}
      <Animated.View
        style={[
          styles.logoRow,
          {
            opacity: logoOpacity,
            transform: [{ translateY: logoTranslateY }],
          },
        ]}
      >
        <RNImage
          source={logoGlow}
          style={{ width: 32, height: 32, resizeMode: "contain" }}
        />
        <Text style={styles.logoText}>
          Glow<Text style={{ color: slide.color }}>Tics</Text>
        </Text>
      </Animated.View>


      {/* Slide content */}
      <View style={styles.slideArea}>
        <Animated.View
          style={[
            styles.slideContent,
            { opacity: slideOpacity, transform: [{ scale: slideScale }] },
          ]}
        >
          {/* Icon circle */}
          <View style={[styles.iconCircle, { backgroundColor: slide.color + "16" }]}>
            <ActiveIcon size={56} color={slide.color} strokeWidth={1.8} />
          </View>

          <Text style={styles.slideTitle}>{slide.title}</Text>
          <Text style={styles.slideDesc}>{slide.description}</Text>
        </Animated.View>
      </View>

      {/* Bottom controls */}
      <View style={styles.controls}>
        {/* Dot indicators */}
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                i === step
                  ? { width: 22, backgroundColor: slide.color }
                  : { width: 6, backgroundColor: "rgba(28, 27, 25, 0.12)" },
              ]}
            />
          ))}
        </View>

        {/* Continue / Get Started button */}
        <TouchableOpacity
          onPress={handleNext}
          style={[styles.primaryBtn, { backgroundColor: slide.color }]}
          activeOpacity={0.88}
        >
          <Text style={styles.primaryBtnText}>
            {step === SLIDES.length - 1 ? "Get Started" : "Continue"}
          </Text>
          {step !== SLIDES.length - 1 && (
            <ChevronRight size={18} color="#FFFFFF" strokeWidth={2.5} />
          )}
        </TouchableOpacity>

        {/* Skip Intro */}
        {step < SLIDES.length - 1 && (
          <TouchableOpacity onPress={onComplete} style={styles.skipBtn} activeOpacity={0.7}>
            <Text style={styles.skipText}>Skip Intro</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const BLOB_SIZE = W * 1.25;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#F8F8F6",
    overflow: "hidden",
  },
  blob1: {
    position: "absolute",
    top: -(BLOB_SIZE / 2),
    right: -(BLOB_SIZE / 2),
    width: BLOB_SIZE,
    height: BLOB_SIZE,
    borderRadius: BLOB_SIZE / 2,
  },
  blob2: {
    position: "absolute",
    bottom: -(BLOB_SIZE / 2),
    left: -(BLOB_SIZE / 2),
    width: BLOB_SIZE,
    height: BLOB_SIZE,
    borderRadius: BLOB_SIZE / 2,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 20,
    zIndex: 10,
  },
  logoText: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.5,
    color: "#1C1B19",
  },
  slideArea: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 36,
    paddingTop: 16,
    zIndex: 10,
  },
  slideContent: {
    alignItems: "center",
    width: "100%",
    maxWidth: 320,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 36,
  },
  slideTitle: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: "#1C1B19",
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 32,
  },
  slideDesc: {
    fontSize: 15,
    color: "#8A8882",
    textAlign: "center",
    lineHeight: 23,
    maxWidth: 290,
  },
  controls: {
    width: "100%",
    paddingHorizontal: 32,
    paddingBottom: 16,
    alignItems: "center",
    zIndex: 10,
  },
  dots: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 32,
    alignItems: "center",
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  primaryBtn: {
    width: "100%",
    height: 52,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  skipBtn: {
    marginTop: 16,
    height: 40,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  skipText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#8A8882",
  },
});
