import React, { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image as RNImage,
  Alert,
  ActivityIndicator,
  Platform,
  Dimensions,
  Animated,
  Modal,
  Easing,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import {
  Home as HomeIcon,
  ScanLine,
  BarChart2,
  Leaf as LeafIcon,
  UserCircle,
  Bell,
  Camera,
  Scan,
  Droplets,
  Zap,
  Moon,
  Wind,
  Thermometer,
  AlertCircle,
  Apple,
  Activity,
  CheckCircle,
  XCircle,
  Lightbulb,
  AlertTriangle,
  Salad,
  Plus,
  X,
  Package,
  Flame,
  Clock,
  Shield,
  HelpCircle,
  LogOut,
  ChevronRight,
  Star,
  GlassWater,
  Minus,
  FileText,
} from "lucide-react-native";
import Svg, {
  Circle,
  Text as SvgText,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
  Polygon,
  Path,
} from "react-native-svg";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { useApp, AppProvider, emptyData, AnalysisResult } from "../context/AppContext";
import { LineChartGlow } from "./LineChartGlow";
import { OnboardingScreen } from "./OnboardingScreen";
import { AuthScreen } from "./AuthScreen";

// Configurable API URL for local server
const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || "http://192.168.0.102:3000";


// Color Palette
const C = {
  bg: "#FFFFFF",
  surface: "#FFFFFF",
  tint: "#EFECE6",
  teal: "#1A9E8F",
  amber: "#D4860B",
  coral: "#D95F5F",
  green: "#2BAD6A",
  muted: "#8A8882",
  body: "#2D2B28",
  dark: "#1C1B19",
  border: "rgba(28,27,25,0.08)",
  tealTint: "#E6F5F3",
  amberTint: "#FBF2E0",
  coralTint: "#FBE7E7",
  greenTint: "#E3F5EB",
};

const PRODUCT_IMAGES: Record<string, string> = {
  facewash:     "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400&auto=format&fit=crop&q=80",
  serum:        "https://images.unsplash.com/photo-1627811015433-368c148f6c3c?q=80&w=735&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  moisturizer:  "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=400&auto=format&fit=crop&q=80",
  sunscreen:    "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=400&auto=format&fit=crop&q=80",
  toner:        "https://images.unsplash.com/photo-1616750819511-37d402127263?w=400&auto=format&fit=crop&q=80",
  shampoo:      "https://images.unsplash.com/photo-1701992678972-d5a053ad0fb0?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8c2hhbXBvb3xlbnwwfHwwfHx8MA%3D%3D",
  conditioner:  "https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=400&auto=format&fit=crop&q=80",
  hair_oil:     "https://images.unsplash.com/photo-1582598398842-0b6b963fe9cf?w=400&auto=format&fit=crop&q=80",
  supplement:   "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&auto=format&fit=crop&q=80",
  default:      "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400&auto=format&fit=crop&q=80",
};

// Map string icon names to Lucide icon components
const iconMap: Record<string, any> = {
  droplets: Droplets,
  zap: Zap,
  moon: Moon,
  wind: Wind,
  thermometer: Thermometer,
};

const dotColor: Record<string, string> = {
  teal: C.teal,
  amber: C.amber,
  coral: C.coral,
  green: C.green,
};

// Formatting helpers
const fmtTime = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 60000;
  if (diff < 1) return "just now";
  if (diff < 60) return `${Math.floor(diff)}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return `${Math.floor(diff / 1440)}d ago`;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// ---------- GlowRing SVG Component ----------
function GlowRing({ score = 0, dark = false }: { score: number; dark?: boolean }) {
  const r = 70;
  const c = 2 * Math.PI * r;

  const animValue = useRef(new Animated.Value(0)).current;
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    animValue.setValue(0);
    const listenerId = animValue.addListener(({ value }) => {
      setDisplayScore(Math.round(value));
    });

    Animated.timing(animValue, {
      toValue: score,
      duration: 1500,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();

    return () => {
      animValue.removeListener(listenerId);
    };
  }, [score]);

  const dash = animValue.interpolate({
    inputRange: [0, 100],
    outputRange: [c, 0],
  });

  return (
    <View style={{ alignItems: "center", justifyContent: "center", height: 180, width: 180 }}>
      <Svg width={180} height={180} viewBox="0 0 180 180">
        <Defs>
          <SvgLinearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={C.teal} />
            <Stop offset="50%" stopColor={C.amber} />
            <Stop offset="100%" stopColor={C.green} />
          </SvgLinearGradient>
        </Defs>
        <Circle cx="90" cy="90" r={r} fill="none" stroke={dark ? "rgba(255, 255, 255, 0.1)" : C.tint} strokeWidth="10" />
        <AnimatedCircle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${c}`}
          strokeDashoffset={dash}
          transform="rotate(-90 90 90)"
        />
        <SvgText x="90" y="94" textAnchor="middle" fontSize="36" fontWeight="700" fill={dark ? "#FFFFFF" : C.dark}>
          {displayScore}
        </SvgText>
        <SvgText
          x="90" y="116"
          textAnchor="middle"
          fontSize="9"
          fill={dark ? "rgba(255, 255, 255, 0.5)" : C.muted}
          fontWeight="600"
          letterSpacing={1}
        >
          GLOW SCORE
        </SvgText>
      </Svg>
    </View>
  );
}


// ---------- SuggestedProductsList ----------
function SuggestedProductsList({ products }: { products: any[] }) {
  if (!products || !Array.isArray(products) || products.length === 0) return null;

  // STRICTLY use predefined images only — never use AI-provided URLs
  const getProductImage = (p: any) => {
    const cat = (p.category || "").toLowerCase().replace(/_/g, "");
    if (cat === "facewash" || cat.includes("cleanser")) return PRODUCT_IMAGES.facewash;
    if (cat === "serum") return PRODUCT_IMAGES.serum;
    if (cat === "moisturizer" || cat.includes("cream")) return PRODUCT_IMAGES.moisturizer;
    if (cat === "sunscreen" || cat.includes("spf")) return PRODUCT_IMAGES.sunscreen;
    if (cat === "toner") return PRODUCT_IMAGES.toner;
    if (cat === "shampoo") return PRODUCT_IMAGES.shampoo;
    if (cat === "conditioner") return PRODUCT_IMAGES.conditioner;
    if (cat === "hairoil" || cat.includes("oil")) return PRODUCT_IMAGES.hair_oil;
    if (cat === "supplement" || cat.includes("vitamin") || cat.includes("biotin")) return PRODUCT_IMAGES.supplement;
    return PRODUCT_IMAGES.default;
  };

  const handleBuyNow = (store: string, name: string, brand?: string) => {
    const searchQuery = brand ? `${brand} ${name}` : name;
    const encodedQuery = encodeURIComponent(searchQuery.trim());
    
    let targetUrl = "";
    if (store?.toLowerCase() === "flipkart") {
      targetUrl = `https://www.flipkart.com/search?q=${encodedQuery}`;
    } else {
      targetUrl = `https://www.amazon.in/s?k=${encodedQuery}`;
    }

    Linking.openURL(targetUrl).catch((err) => {
      console.error("An error occurred opening the search URL: ", err);
    });
  };

  return (
    <View style={{ marginTop: 24, marginBottom: 12 }}>
      <View style={styles.sectionHeader}>
        <Package size={14} color={C.teal} />
        <Text style={styles.sectionTitle}>Personalized Recommendations</Text>
      </View>
      {products.map((p, idx) => {
        const img = getProductImage(p);
        const isAmazon = p.store?.toLowerCase() === "amazon";
        const storeColor = isAmazon ? "#FF9900" : "#2874F0";
        const storeBg = isAmazon ? "rgba(255, 153, 0, 0.08)" : "rgba(40, 116, 240, 0.08)";

        return (
          <View key={idx} style={[styles.card, styles.productCard]}>
            {/* Image */}
            <View style={styles.productImgContainer}>
              <RNImage source={{ uri: img }} style={styles.productImg} />
            </View>

            {/* Info */}
            <View style={styles.productInfo}>
              <View style={styles.productMetaRow}>
                <Text style={styles.productCategory}>{p.category?.replace("_", " ").toUpperCase()}</Text>
                <View style={[styles.storeBadge, { backgroundColor: storeBg, borderColor: storeColor + "22" }]}>
                  <Text style={{ fontSize: 9, fontWeight: "600", color: storeColor }}>{p.store}</Text>
                </View>
              </View>
              <Text style={styles.productName}>{p.name}</Text>
              <Text style={styles.productWhy}>{p.whyItHelps}</Text>
              <View style={styles.productPriceRow}>
                <Text style={styles.productPrice}>{p.price || "—"}</Text>
                <TouchableOpacity 
                  style={[styles.buyBtn, { backgroundColor: storeColor }]}
                  onPress={() => handleBuyNow(p.store, p.name, p.brand)}
                >
                  <Text style={styles.buyBtnText}>Buy Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

// ---------- RadarChart SVG Component ----------
function RadarChart({ values }: { values: any }) {
  const keys = ["vitaminC", "zinc", "omega3", "iron", "biotin"];
  const labels = ["Vit C", "Zinc", "Omega-3", "Iron", "Biotin"];
  const cx = 130, cy = 120, R = 75;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / 5;
  const pt = (i: number, r: number) => [cx + Math.cos(angle(i)) * r, cy + Math.sin(angle(i)) * r];

  const outer = keys.map((_, i) => pt(i, R).join(",")).join(" ");
  const inner = keys.map((k, i) => pt(i, R * ((values?.[k] ?? 50) / 100)).join(",")).join(" ");

  return (
    <View style={{ alignItems: "center", height: 240, marginVertical: 12 }}>
      <Svg width={260} height={240} viewBox="0 0 260 240">
        {[0.25, 0.5, 0.75, 1].map((s) => (
          <Polygon
            key={s}
            points={keys.map((_, i) => pt(i, R * s).join(",")).join(" ")}
            fill="none"
            stroke={C.border}
            strokeWidth="1"
          />
        ))}
        <Polygon points={outer} fill="none" stroke={C.teal} strokeWidth="1.5" strokeDasharray="4 3" />
        <Polygon points={inner} fill={C.amber} fillOpacity={0.35} stroke={C.amber} strokeWidth="2" />
        {labels.map((l, i) => {
          const [x, y] = pt(i, R + 18);
          return (
            <SvgText
              key={l}
              x={x}
              y={y + 4}
              textAnchor="middle"
              fontSize="10"
              fill={C.body}
              fontWeight="500"
            >
              {l}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}

// ---------- Sparkline SVG Component ----------
function Sparkline({ data }: { data: Array<number | null> }) {
  const pts = data.filter((x): x is number => x !== null);
  if (pts.length < 2) {
    return <Text style={{ fontSize: 10, color: C.muted }}>Not enough data</Text>;
  }
  const W = 80, H = 24;
  const min = Math.min(...pts), max = Math.max(...pts);
  const range = max - min || 1;
  const xs = pts.map((_, i) => (i * W) / (pts.length - 1));
  const ys = pts.map((p) => H - ((p - min) / range) * H);
  const d = xs.map((x, i) => `${i ? "L" : "M"} ${x} ${ys[i]}`).join(" ");

  return (
    <View style={{ width: W, height: H }}>
      <Svg width={W} height={H}>
        <Path d={d} stroke={C.teal} strokeWidth="1.5" fill="none" />
      </Svg>
    </View>
  );
}

// ---------- ReportDetailView Component ----------
interface ReportDetailViewProps {
  result: any;
  onSave?: () => void;
  isAlreadySaved?: boolean;
  hideSaveButton?: boolean;
  onClose?: () => void;
}

function ReportDetailView({
  result,
  onSave,
  isAlreadySaved,
  hideSaveButton = false,
  onClose,
}: ReportDetailViewProps) {
  if (!result) return null;

  // Score color helper
  const scoreColor = (s: number) => s >= 75 ? C.green : s >= 50 ? C.amber : C.coral;

  // Nutrient data
  const nutrientKeys = ["vitaminC", "zinc", "omega3", "iron", "biotin"] as const;
  const nutrientLabels: Record<string, string> = {
    vitaminC: "Vitamin C",
    zinc: "Zinc",
    omega3: "Omega-3",
    iron: "Iron",
    biotin: "Biotin",
  };

  // Advice sections
  const adviceSections = [
    { icon: Droplets, key: "skinAdvice", accent: C.teal, bg: C.tealTint, label: "Skin & Hair" },
    { icon: Apple, key: "nutritionAdvice", accent: C.green, bg: C.greenTint, label: "Nutrition" },
    { icon: Activity, key: "lifestyleAdvice", accent: C.amber, bg: C.amberTint, label: "Lifestyle" },
  ];

  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      {/* Header */}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <Text style={styles.screenTitle}>Your Results</Text>
        {onClose && (
          <TouchableOpacity style={styles.clearBtn} onPress={onClose}>
            <Text style={styles.clearBtnText}>Close</Text>
          </TouchableOpacity>
        )}
      </View>
      <Text style={[styles.screenSubtitle, { marginBottom: 20 }]}>{result.dailySummary}</Text>

      {/* ── Glow Score Ring ── */}
      <View style={styles.resultScoreSection}>
        <GlowRing score={result.glowScore} />
        <View style={styles.resultScoreSideStats}>
          {[
            { label: "Skin", val: result.skinScore },
            { label: "Hair", val: result.hairScore },
            { label: "Nutrition", val: result.nutritionScore },
          ].map((s) => (
            <View key={s.label} style={styles.sideStatItem}>
              <View style={styles.sideStatBarBg}>
                <View style={[styles.sideStatBarFill, { width: `${s.val}%` as any, backgroundColor: scoreColor(s.val) }]} />
              </View>
              <View style={styles.sideStatLabelRow}>
                <Text style={styles.sideStatLabel}>{s.label}</Text>
                <Text style={[styles.sideStatValue, { color: scoreColor(s.val) }]}>{s.val > 0 ? s.val : '--'}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* ── Root Cause Banner ── */}
      <View style={styles.rootCauseBanner}>
        <AlertCircle size={18} color={C.amber} style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.rootCauseLabel}>ROOT CAUSE</Text>
          <Text style={styles.rootCauseText}>{result.rootCause}</Text>
        </View>
      </View>

      {/* ── Personalized Advice — Timeline Style ── */}
      <Text style={styles.resultSectionHeading}>Personalized Advice</Text>
      <View style={styles.adviceTimeline}>
        {adviceSections.map((x, i) => {
          const Ic = x.icon;
          const v = (result as any)[x.key];
          if (!v) return null;
          return (
            <View key={x.key} style={styles.adviceTimelineItem}>
              {/* Left accent bar */}
              <View style={[styles.adviceTimelineAccent, { backgroundColor: x.accent }]} />
              <View style={styles.adviceTimelineContent}>
                <View style={styles.adviceTimelineHeader}>
                  <View style={[styles.adviceTimelineIconBox, { backgroundColor: x.bg }]}>
                    <Ic size={14} color={x.accent} />
                  </View>
                  <Text style={[styles.adviceTimelineTag, { color: x.accent }]}>{x.label.toUpperCase()}</Text>
                </View>
                <Text style={styles.adviceTimelineHeadline}>{v.headline}</Text>
                <Text style={styles.adviceTimelineBody}>{v.explanation}</Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* ── Triggers ── */}
      {result.triggers && result.triggers.length > 0 && (
        <>
          <Text style={styles.resultSectionHeading}>Key Triggers</Text>
          <View style={styles.triggersSection}>
            {result.triggers.slice(0, 4).map((t: any, i: number) => {
              const pct = t.percentage ?? t.pct ?? 50;
              const col = pct > 70 ? C.coral : pct > 40 ? C.amber : C.teal;
              return (
                <View key={i} style={styles.triggerRow}>
                  <View style={styles.triggerLabelRow}>
                    <Text style={styles.triggerLabel}>{t.label}</Text>
                    <Text style={[styles.triggerPct, { color: col }]}>{pct}%</Text>
                  </View>
                  <View style={styles.triggerBarBg}>
                    <View style={[styles.triggerBarFill, { width: `${pct}%` as any, backgroundColor: col }]} />
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}

      {/* ── Ingredients ── */}
      <Text style={styles.resultSectionHeading}>Ingredients Guide</Text>
      <View style={styles.ingredientsBlock}>
        <View style={styles.ingredientBlockSection}>
          <View style={styles.ingredientBlockHeader}>
            <CheckCircle size={13} color={C.green} />
            <Text style={[styles.ingredientBlockTitle, { color: C.green }]}>Recommended</Text>
          </View>
          <View style={styles.ingredientsRow}>
            {result.topIngredients?.map((t: string, i: number) => (
              <View key={i} style={styles.ingredientPillTeal}>
                <Text style={styles.ingredientTextTeal}>{t}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={[styles.ingredientBlockSection, { marginTop: 12 }]}>
          <View style={styles.ingredientBlockHeader}>
            <XCircle size={13} color={C.coral} />
            <Text style={[styles.ingredientBlockTitle, { color: C.coral }]}>Avoid</Text>
          </View>
          <View style={styles.ingredientsRow}>
            {result.avoidIngredients?.map((t: string, i: number) => (
              <View key={i} style={styles.ingredientPillCoral}>
                <Text style={styles.ingredientTextCoral}>{t}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* ── Nutrient Deficiencies ── */}
      {result.nutrientDeficiencies && (
        <>
          <Text style={styles.resultSectionHeading}>Nutrient Status</Text>
          <View style={styles.nutrientSection}>
            {nutrientKeys.map((k) => {
              const val = result.nutrientDeficiencies?.[k] ?? 50;
              const col = scoreColor(val);
              return (
                <View key={k} style={styles.nutrientRow}>
                  <Text style={styles.nutrientLabel}>{nutrientLabels[k]}</Text>
                  <View style={styles.nutrientBarBg}>
                    <View style={[styles.nutrientBarFill, { width: `${val}%` as any, backgroundColor: col }]} />
                  </View>
                  <Text style={[styles.nutrientVal, { color: col }]}>{val}%</Text>
                </View>
              );
            })}
          </View>
        </>
      )}

      {/* ── Recommended Foods ── */}
      {result.recommendedFoods && result.recommendedFoods.length > 0 && (
        <>
          <Text style={styles.resultSectionHeading}>Foods to Add</Text>
          <View style={styles.foodsGrid}>
            {result.recommendedFoods.slice(0, 6).map((f: any, i: number) => (
              <View key={i} style={styles.foodItem}>
                <View style={styles.foodIconCircle}>
                  <Salad size={16} color={C.green} />
                </View>
                <Text style={styles.foodName}>{f.name}</Text>
                <Text style={styles.foodBenefit}>{f.benefit}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      {/* ── Product Recommendations ── */}
      <SuggestedProductsList products={result.suggestedProducts} />

      {/* ── Routine Reminder ── */}
      {result.routineReminder && (
        <View style={styles.routineReminderCard}>
          <Clock size={16} color={C.teal} style={{ marginTop: 1 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.routineReminderLabel}>ROUTINE REMINDER</Text>
            <Text style={styles.routineReminderText}>{result.routineReminder}</Text>
          </View>
        </View>
      )}

      {/* ── Daily Tip ── */}
      <View style={styles.dailyTipCard}>
        <Lightbulb size={18} color={C.teal} style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.dailyTipLabel}>DAILY TIP</Text>
          <Text style={styles.dailyTipText}>{result.dailyTip}</Text>
        </View>
      </View>

      {!hideSaveButton && onSave && (
        <TouchableOpacity
          style={[styles.btnPrimary, isAlreadySaved && { backgroundColor: C.green }, { marginBottom: 20 }]}
          disabled={isAlreadySaved}
          onPress={onSave}
        >
          <Text style={styles.btnPrimaryText}>{isAlreadySaved ? "Saved ✓" : "Save Report"}</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

// ---------- TAB 1: HOME ----------
function HomeTab() {
  const { data, setTab } = useApp();
  const sa = data.analysisResults.skinAnalysis || data.analysisResults.hairAnalysis;
  const hasSkin = !!data.analysisResults.skinAnalysis;
  const hasHair = !!data.analysisResults.hairAnalysis;
  const skinScoreDisplay = hasSkin ? data.analysisResults.skinAnalysis!.skinScore : "—";
  const hairScoreDisplay = hasHair ? data.analysisResults.hairAnalysis!.hairScore : "—";

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  })();

  // Moving background orbs animations
  const orb1X = useRef(new Animated.Value(-20)).current;
  const orb1Y = useRef(new Animated.Value(-20)).current;
  const orb2X = useRef(new Animated.Value(20)).current;
  const orb2Y = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.loop(
        Animated.sequence([
          Animated.timing(orb1X, { toValue: 20, duration: 12000, useNativeDriver: true }),
          Animated.timing(orb1X, { toValue: -20, duration: 12000, useNativeDriver: true }),
        ])
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(orb1Y, { toValue: 20, duration: 15000, useNativeDriver: true }),
          Animated.timing(orb1Y, { toValue: -20, duration: 15000, useNativeDriver: true }),
        ])
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(orb2X, { toValue: -20, duration: 14000, useNativeDriver: true }),
          Animated.timing(orb2X, { toValue: 20, duration: 14000, useNativeDriver: true }),
        ])
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(orb2Y, { toValue: -20, duration: 13000, useNativeDriver: true }),
          Animated.timing(orb2Y, { toValue: 20, duration: 13000, useNativeDriver: true }),
        ])
      ),
    ]).start();
  }, []);

  // Construct 2x2 grid insights (always 4 items)
  const displayInsights = (() => {
    if (sa && Array.isArray(sa.insights)) {
      const list = [...sa.insights];
      if (list.length === 3) {
        list.push({
          icon: "wind",
          title: "Skin Barrier",
          value: "Optimal",
          colorDot: "green",
        });
      }
      return list;
    }
    return [
      { icon: "droplets", title: "Hydration", value: "—", colorDot: "teal" },
      { icon: "moon", title: "Sleep Quality", value: "—", colorDot: "amber" },
      { icon: "zap", title: "Stress Level", value: "—", colorDot: "coral" },
      { icon: "thermometer", title: "Skin Barrier", value: "—", colorDot: "green" },
    ];
  })();

  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      {/* App Branding Title */}
      <View style={styles.brandingRow}>
        <RNImage
          source={require("../../assets/images/logo-glow.png")}
          style={{ width: 24, height: 24, resizeMode: "contain" }}
        />
        <Text style={styles.brandingText}>
          Glow<Text style={{ color: C.teal }}>Tics</Text>
        </Text>
      </View>

      {/* Top Banner (Notification & Profile Icons Removed) */}
      <View style={styles.topHeader}>
        <View>
          <Text style={styles.greetingText}>
            {greeting}, <Text style={styles.userNameTextInline}>{data.user.name}</Text>
          </Text>
        </View>
      </View>


      {/* Premium Hero Scan Card with Subtle Moving Orbs */}
      {sa ? (
        <View style={styles.premiumHeroCard}>
          {/* Big Background Orb in Top Left (confined to top-left corner, bleeds out of border) */}
          <Animated.View
            style={[
              styles.premiumHeroOrbBig,
              {
                backgroundColor: "rgba(26, 158, 143, 0.10)", // Soft Glowing Sage/Teal Tint
                transform: [{ translateX: orb1X }, { translateY: orb1Y }],
                top: -110,
                left: -110,
              },
            ]}
          />
          {/* Small Background Orb in Bottom Right (confined to bottom-right corner, bleeds out of border) */}
          <Animated.View
            style={[
              styles.premiumHeroOrbSmall,
              {
                backgroundColor: "rgba(212, 134, 11, 0.16)", // Glowing Amber/Gold Tint
                transform: [{ translateX: orb2X }, { translateY: orb2Y }],
                bottom: -80,
                right: -80,
              },
            ]}
          />

          <GlowRing score={sa.glowScore} dark={false} />

          <View style={styles.ringValuesRow}>
            {[
              ["Skin", skinScoreDisplay, C.teal],
              ["Hair", hairScoreDisplay, C.amber],
              ["Nutrition", sa.nutritionScore, C.green],
            ].map(([n, v, col]) => (
              <View key={n as string} style={styles.premiumRingValuePill}>
                <View style={[styles.colorDot, { backgroundColor: col as string }]} />
                <Text style={styles.premiumRingValueText}>
                  {n} {v}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.premiumHeroCard}>
          {/* Big Background Orb in Top Left */}
          <Animated.View
            style={[
              styles.premiumHeroOrbBig,
              {
                backgroundColor: "rgba(26, 158, 143, 0.10)", // Soft Glowing Sage/Teal Tint
                transform: [{ translateX: orb1X }, { translateY: orb1Y }],
                top: -110,
                left: -110,
              },
            ]}
          />
          {/* Small Background Orb in Bottom Right */}
          <Animated.View
            style={[
              styles.premiumHeroOrbSmall,
              {
                backgroundColor: "rgba(217, 95, 95, 0.14)", // Glowing Coral Tint
                transform: [{ translateX: orb2X }, { translateY: orb2Y }],
                bottom: -80,
                right: -80,
              },
            ]}
          />

          <View style={styles.premiumEmptyIconBg}>
            <ScanLine size={28} color={C.teal} />
          </View>
          <Text style={styles.premiumEmptyTitle}>Unleash Your Glow</Text>
          <Text style={styles.premiumEmptySub}>
            Run your first AI diagnostic scan to unlock your personalized Glow Score and routine.
          </Text>
          <TouchableOpacity style={styles.premiumEmptyBtn} onPress={() => setTab("analyze")}>
            <Text style={styles.premiumEmptyBtnText}>Start AI Scan</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Insights 2x2 Grid Layout */}
      <Text style={styles.sectionLabel}>Today's Insights</Text>
      <View style={styles.insightsGrid}>
        {displayInsights.map((ins, i) => {
          const Ic = iconMap[ins.icon] || Droplets;
          return (
            <View key={i} style={[styles.card, styles.insightGridCard]}>
              <View style={styles.insightTop}>
                <Ic size={18} color={C.body} />
                <View style={[styles.colorDotSmall, { backgroundColor: dotColor[ins.colorDot] || C.teal }]} />
              </View>
              <Text style={styles.insightVal}>{ins.value}</Text>
              <Text style={styles.insightTitle}>{ins.title}</Text>
            </View>
          );
        })}
      </View>

      {/* Key Findings */}
      <View style={styles.routineBanner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.routineTitle}>Key Findings</Text>
          <Text style={styles.routineText}>
            {sa ? sa.dailySummary : "Complete your first scan to get started"}
          </Text>
        </View>
        <TouchableOpacity style={styles.routineBtn} onPress={() => setTab("analyze")}>
          <Text style={styles.routineBtnText}>Analyze →</Text>
        </TouchableOpacity>
      </View>


      {/* Activity logs */}
      <Text style={styles.sectionLabel}>Recent Activity</Text>
      <View style={[styles.card, { padding: 4 }]}>
        {data.activity.slice(0, 3).length === 0 ? (
          <Text style={styles.emptyLogsText}>No activity logged yet</Text>
        ) : (
          data.activity.slice(0, 3).map((a, i) => {
            const Ic = iconMap[a.icon] || Activity;
            return (
              <View key={i} style={[styles.logRow, { borderBottomWidth: i < 2 ? 1 : 0 }]}>
                <View style={styles.logIcon}>
                  <Ic size={16} color={C.teal} />
                </View>
                <Text style={styles.logText}>{a.text}</Text>
                <Text style={styles.logTime}>{fmtTime(a.time)}</Text>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const skinQs = [
  { q: "How does your skin feel by midday?", a: ["Oily", "Dry", "Combination", "Normal", "Sensitive"] },
  { q: "How often do you experience breakouts?", a: ["Rarely", "Sometimes", "Often", "Always"] },
  { q: "Do you notice redness or irritation?", a: ["Never", "Occasionally", "Frequently"] },
  { q: "How would you describe your skin texture?", a: ["Smooth", "Rough", "Uneven", "Bumpy"] },
  { q: "What is your primary skin concern? (Select one or more)", a: ["Acne", "Open Pores", "Pigmentation", "Dark Circles", "Blackheads", "Whiteheads", "Papules"], multiSelect: true },
];
const hairQs = [
  { q: "How does your scalp feel?", a: ["Oily", "Dry", "Balanced", "Itchy"] },
  { q: "How often does hair fall noticeably?", a: ["Rarely", "Sometimes", "Often", "Daily"] },
  { q: "What is your hair texture?", a: ["Fine", "Medium", "Thick", "Coarse"] },
  { q: "How frequently do you wash your hair?", a: ["Daily", "Every 2–3 days", "Weekly", "Less often"] },
  { q: "What is your primary hair concern?", a: ["Hair fall", "Dandruff", "Dryness", "Oiliness", "Frizz"] },
];

function UploadZone({
  icon: Icon,
  title,
  image,
  onPick,
  onClear,
  showCamera = true,
  pickType = "image",
}: {
  icon: any;
  title: string;
  image: string | null;
  onPick: (b64: string) => void;
  onClear: () => void;
  showCamera?: boolean;
  pickType?: "image" | "pdf";
}) {
  const [fileName, setFileName] = React.useState<string | null>(null);
  const handleSelectImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Denied", "Gallery access is required to upload files.");
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!res.canceled && res.assets?.[0]?.base64) {
        onPick(`data:image/jpeg;base64,${res.assets[0].base64}`);
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Failed to select photo.");
    }
  };

  const handleSelectDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        const fileUri = asset.uri;
        setFileName(asset.name || "report.pdf");
        const base64Content = await FileSystem.readAsStringAsync(fileUri, {
          encoding: "base64",
        });
        onPick(`data:application/pdf;base64,${base64Content}`);
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Failed to select PDF document.");
    }
  };

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Denied", "Camera permission is required to capture photos.");
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!res.canceled && res.assets?.[0]?.base64) {
        onPick(`data:image/jpeg;base64,${res.assets[0].base64}`);
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Failed to capture photo.");
    }
  };

  const handlePickFile = pickType === "pdf" ? handleSelectDocument : handleSelectImage;

  return (
    <View style={{ marginBottom: 16 }}>
      <View style={styles.uploadHeader}>
        <Text style={styles.uploadLabel}>{title}</Text>
        {image ? (
          <TouchableOpacity style={styles.clearBtn} activeOpacity={0.7} onPress={() => { setFileName(null); onClear(); }}>
            <Text style={styles.clearBtnText}>Clear</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.requiredBadge}>
            <Text style={styles.requiredText}>Required</Text>
          </View>
        )}
      </View>

      <View style={{ gap: 8 }}>
        <TouchableOpacity
          style={[
            styles.uploadBox,
            image
              ? (pickType === "pdf" ? styles.uploadBoxPdfActive : styles.uploadBoxActive)
              : styles.uploadBoxEmpty,
          ]}
          onPress={handlePickFile}
        >
          {image ? (
            pickType === "pdf" ? (
              <View style={{ alignItems: "center", gap: 10, paddingVertical: 16, paddingHorizontal: 16 }}>
                <View style={{
                  width: 56, height: 56, borderRadius: 14,
                  backgroundColor: "rgba(43, 173, 106, 0.12)",
                  alignItems: "center", justifyContent: "center"
                }}>
                  <FileText size={28} color={C.green} />
                </View>
                <Text style={[
                  styles.uploadBoxText,
                  { color: C.green, fontWeight: "700", fontSize: 14, textAlign: "center" }
                ]}>
                  {fileName || "document.pdf"}
                </Text>
                <Text style={{ fontSize: 11, color: C.muted }}>Tap to replace</Text>
              </View>
            ) : (
              <RNImage source={{ uri: image }} style={styles.uploadBoxImg} />
            )
          ) : (
            <View style={{ alignItems: "center", gap: 6 }}>
              <Icon size={24} color={C.teal} />
              <Text style={styles.uploadBoxText}>Tap to upload file</Text>
            </View>
          )}
        </TouchableOpacity>

        {!image && showCamera && (
          <TouchableOpacity style={styles.cameraBtn} onPress={handleTakePhoto}>
            <Camera size={14} color={C.teal} />
            <Text style={styles.cameraBtnText}>Open Live Camera</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const skinImages: Record<string, string> = {
  "Oily": "https://thedermaco.com/cdn/shop/files/Oily_skin.png?v=1758697787&width=200",
  "Dry": "https://thedermaco.com/cdn/shop/files/daffssg.png?v=1758745450&width=200",
  "Combination": "https://thedermaco.com/cdn/shop/files/dsgs.png?v=1758745466&width=200",
  "Normal": "https://thedermaco.com/cdn/shop/files/normhgal_skin_1_1.png?v=1758747075&width=200",
  "Sensitive": "https://thedermaco.com/cdn/shop/files/agess.png?v=1758747145&width=200",
  "Rarely": "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=80&h=80&fit=crop",
  "Sometimes": "https://images.unsplash.com/photo-1552693673-1bf958298935?w=80&h=80&fit=crop",
  "Often": "https://images.unsplash.com/photo-1614267157481-ca2b81ac6fcc?w=80&h=80&fit=crop",
  "Always": "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=80&h=80&fit=crop",
  "Never": "https://images.unsplash.com/photo-1545071271-a0e0e5dd8b44?w=80&h=80&fit=crop",
  "Occasionally": "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?w=80&h=80&fit=crop",
  "Frequently": "https://images.unsplash.com/photo-1607631568010-a87245c0daf8?w=80&h=80&fit=crop",
  "Smooth": "https://images.unsplash.com/photo-1596755389378-c31d21fd1273?w=80&h=80&fit=crop",
  "Rough": "https://images.unsplash.com/photo-1559181567-c3190ca9be94?w=80&h=80&fit=crop",
  "Uneven": "https://images.unsplash.com/photo-1518310383802-640c2de311b2?w=80&h=80&fit=crop",
  "Bumpy": "https://images.unsplash.com/photo-1573461160327-f45d01cfed74?w=80&h=80&fit=crop",
  "Acne": "https://thedermaco.com/cdn/shop/files/Concern-Images_Acne.jpg?v=1758747204&width=200",
  "Open Pores": "https://thedermaco.com/cdn/shop/files/Concern-Images_Open-Pores.jpg?v=1758747216&width=200",
  "Pigmentation": "https://thedermaco.com/cdn/shop/files/Concern-Images_Pigmentation.jpg?v=1758747215&width=200",
  "Dark Circles": "https://thedermaco.com/cdn/shop/files/Concern-Images_Dark-Circles.jpg?v=1758747150&width=200",
  "Blackheads": "https://thedermaco.com/cdn/shop/files/blackhead.png?v=1758747531&width=200",
  "Whiteheads": "https://thedermaco.com/cdn/shop/files/whitehead_1.png?v=1758747503&width=200",
  "Papules": "https://thedermaco.com/cdn/shop/files/whitehead_1.png?v=1758747503&width=200"
};

const hairImages: Record<string, string> = {
  "Oily": "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=80&h=80&fit=crop",
  "Dry": "https://images.unsplash.com/photo-1520872024865-3ff2805d8bb3?w=80&h=80&fit=crop",
  "Balanced": "https://images.unsplash.com/photo-1492106087820-71f1a00d2b11?w=80&h=80&fit=crop",
  "Itchy": "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=80&h=80&fit=crop",
  "Rarely": "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=80&h=80&fit=crop",
  "Sometimes": "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=80&h=80&fit=crop",
  "Often": "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=80&h=80&fit=crop",
  "Daily": "https://images.unsplash.com/photo-1567894340315-735d7c361db0?w=80&h=80&fit=crop",
  "Fine": "https://images.unsplash.com/photo-1522337660859-02fbefca4702?w=80&h=80&fit=crop",
  "Medium": "https://images.unsplash.com/photo-1560869713-7d0a29430803?w=80&h=80&fit=crop",
  "Thick": "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=80&h=80&fit=crop",
  "Coarse": "https://images.unsplash.com/photo-1492106087820-71f1a00d2b11?w=80&h=80&fit=crop",
  "Every 2-3 days": "https://images.unsplash.com/photo-1562322140-8baeececf3df?w=80&h=80&fit=crop",
  "Every 2–3 days": "https://images.unsplash.com/photo-1562322140-8baeececf3df?w=80&h=80&fit=crop",
  "Weekly": "https://images.unsplash.com/photo-1522337660859-02fbefca4702?w=80&h=80&fit=crop",
  "Less often": "https://images.unsplash.com/photo-1526045612212-70caf35c14df?w=80&h=80&fit=crop",
  "Hair fall": "https://images.unsplash.com/photo-1567894340315-735d7c361db0?w=80&h=80&fit=crop",
  "Dandruff": "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=80&h=80&fit=crop",
  "Dryness": "https://images.unsplash.com/photo-1520872024865-3ff2805d8bb3?w=80&h=80&fit=crop",
  "Oiliness": "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=80&h=80&fit=crop",
  "Frizz": "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=80&h=80&fit=crop"
};

function QuestionBlock({
  type,
  qs,
  answers,
  setAnswers,
  step,
  subStep = 1,
  onAutoNavigate,
}: {
  type: "skin" | "hair";
  qs: any[];
  answers: any[];
  setAnswers: (a: any[]) => void;
  step: number;
  subStep?: number;
  onAutoNavigate?: (nextSubStep: number, nextStep?: number) => void;
}) {
  const getOptionImage = (question: string, option: string) => {
    const qLower = question.toLowerCase();
    if (type === "skin") {
      return skinImages[option] || "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=80&h=80&fit=crop";
    } else {
      if (qLower.includes("wash") && option === "Daily") {
        return "https://images.unsplash.com/photo-1631729371254-42c2892f0e6e?w=80&h=80&fit=crop"; // frequent wash
      }
      if (qLower.includes("scalp") && option === "Dry") {
        return "https://images.unsplash.com/photo-1520872024865-3ff2805d8bb3?w=80&h=80&fit=crop"; // dry scalp
      }
      if (qLower.includes("scalp") && option === "Oily") {
        return "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=80&h=80&fit=crop"; // oily scalp
      }
      if (qLower.includes("concern") && option === "Dryness") {
        return "https://images.unsplash.com/photo-1520872024865-3ff2805d8bb3?w=80&h=80&fit=crop"; // dry hair concern
      }
      if (qLower.includes("concern") && option === "Oiliness") {
        return "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=80&h=80&fit=crop"; // oily hair concern
      }
      return hairImages[option] || "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=80&h=80&fit=crop";
    }
  };

  // Filter questions based on step and subStep
  let visibleQs: Array<{ qq: any; origIdx: number }> = [];

  if (type === "skin") {
    if (step === 1) {
      if (subStep === 1) {
        visibleQs = [{
          qq: { q: "How does your skin feel by midday?", a: ["Oily", "Dry", "Combination"] },
          origIdx: 0
        }];
      } else {
        visibleQs = [{
          qq: { q: "Is your skin sensitive?", a: ["Normal", "Sensitive"] },
          origIdx: 1
        }];
      }
    } else if (step === 2) {
      visibleQs = [{
        qq: qs[4],
        origIdx: 4
      }];
    }
  } else {
    // Hair questions
    if (step === 1) {
      visibleQs = [{ qq: qs[0], origIdx: 0 }];
    } else if (step === 2) {
      visibleQs = [
        { qq: qs[1], origIdx: 1 },
        { qq: qs[2], origIdx: 2 },
        { qq: qs[3], origIdx: 3 },
        { qq: qs[4], origIdx: 4 }
      ];
    }
  }

  return (
    <View style={{ gap: 10, marginTop: 14 }}>
      {visibleQs.map(({ qq, origIdx }) => {
        const isAns = answers[origIdx] !== null && (!Array.isArray(answers[origIdx]) || answers[origIdx].length > 0);

        return (
          <View key={origIdx} style={styles.qBlockCard}>
            <View style={styles.qBlockHeader}>
              <Text style={styles.qBlockQuestion}>{qq.q}</Text>
            </View>
            {!isAns && (
              <Text style={styles.qRequiredSubtitle}>Answer required</Text>
            )}
            
            <View style={styles.qBlockOptions}>
              {qq.a.map((opt: string, optIdx: number) => {
                const isMulti = qq.multiSelect;
                const curr = answers[origIdx];
                const sel = isMulti
                  ? Array.isArray(curr) && curr.includes(opt)
                  : curr === opt;

                const handlePress = () => {
                  const next = [...answers];
                  if (isMulti) {
                    const arr = Array.isArray(curr) ? [...curr] : [];
                    if (arr.includes(opt)) {
                      const filtered = arr.filter((x) => x !== opt);
                      next[origIdx] = filtered.length > 0 ? filtered : null;
                    } else {
                      arr.push(opt);
                      next[origIdx] = arr;
                    }
                  } else {
                    next[origIdx] = opt;
                  }
                  setAnswers(next);

                  // Auto navigation for single-select questions
                  if (!isMulti && onAutoNavigate) {
                    if (type === "skin" && step === 1) {
                      if (subStep === 1) {
                        setTimeout(() => onAutoNavigate(2, 1), 200);
                      } else {
                        setTimeout(() => onAutoNavigate(1, 2), 200);
                      }
                    } else if (type === "hair" && step === 1) {
                      setTimeout(() => onAutoNavigate(1, 2), 200);
                    }
                  }
                };

                const imgUri = getOptionImage(qq.q, opt);
                const isLast = optIdx === qq.a.length - 1;

                return (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.qOptionRow, isLast && { borderBottomWidth: 0 }]}
                    onPress={handlePress}
                  >
                    <RNImage source={{ uri: imgUri }} style={styles.qOptionPhoto} />
                    <Text style={styles.qOptionLabel}>{opt}</Text>
                    <View style={[styles.qRadioOuter, sel && styles.qRadioOuterActive]}>
                      {sel && <View style={styles.qRadioInnerDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function AnalyzeTab() {
  const { data, update, pushActivity, setTab } = useApp();
  const [analysisType, setAnalysisType] = useState<"skin" | "hair" | "blood">("skin");
  const [bloodTarget, setBloodTarget] = useState<"skin" | "hair">("skin");
  const [skinImg, setSkinImg] = useState<string | null>(null);
  const [hairImg, setHairImg] = useState<string | null>(null);
  const [bloodReportFile, setBloodReportFile] = useState<string | null>(null);
  const [skinAns, setSkinAns] = useState<any[]>(Array(5).fill(null));
  const [hairAns, setHairAns] = useState<any[]>(Array(5).fill(null));
  const [sleep, setSleep] = useState<number>(data.dailyLog.sleep);
  const [stress, setStress] = useState<number>(data.dailyLog.stress);
  const [water, setWater] = useState<number>(data.dailyLog.water);
  const [skincareProducts, setSkincareProducts] = useState({
    facewash: { used: null as boolean | null, brand: "" },
    serum: { used: null as boolean | null, brand: "" },
    moisturizer: { used: null as boolean | null, brand: "" },
  });
  const [hairProducts, setHairProducts] = useState({
    shampoo: { used: null as boolean | null, brand: "" },
    conditioner: { used: null as boolean | null, brand: "" },
    oil: { used: null as boolean | null, brand: "" },
  });

  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [subStep, setSubStep] = useState(1);

  const modalScrollRef = useRef<ScrollView>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const [loading, setLoading] = useState(false);
  const [scanStep, setScanStep] = useState(1);
  const [apiResult, setApiResult] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const navigateToStep = (nextStep: number, nextSubStep: number = 1) => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 180,
      easing: Easing.bezier(0.4, 0, 1, 1), // Accelerate curve for clean fade-out
      useNativeDriver: true,
    }).start(() => {
      setCurrentStep(nextStep);
      setSubStep(nextSubStep);
    });
  };

  useEffect(() => {
    if (showQuestionModal) {
      modalScrollRef.current?.scrollTo({ y: 0, animated: false });
      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.bezier(0.0, 0, 0.2, 1), // Decelerate curve for smooth fade-in
        useNativeDriver: true,
      }).start();
    }
  }, [currentStep, subStep, showQuestionModal]);

  // Stepper scanner timer effect
  useEffect(() => {
    let timer1: any, timer2: any, timer3: any;
    if (loading) {
      setScanStep(1);
      
      timer1 = setTimeout(() => {
        setScanStep(2);
      }, 1000);

      timer2 = setTimeout(() => {
        setScanStep(3);
      }, 2200);

      timer3 = setTimeout(() => {
        setScanStep(4);
      }, 3400);
    }
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [loading]);

  // Transition to final step when scanner reaches step 4 and apiResult is ready
  useEffect(() => {
    if (scanStep === 4 && apiResult) {
      setScanStep(5);
    }
  }, [scanStep, apiResult]);

  // Handle final execution once step 5 is reached and apiResult is ready
  useEffect(() => {
    let timeoutId: any;
    if (scanStep === 5 && apiResult) {
      timeoutId = setTimeout(() => {
        const { json, activeProducts } = apiResult;
        const now = new Date().toISOString();
        update((d) => {
          if (analysisType === "skin" || analysisType === "hair") {
            if (analysisType === "skin") {
              d.analysisResults.skinAnalysis = json;
              d.analysisResults.skinAnswers = skinAns;
            } else {
              d.analysisResults.hairAnalysis = json;
              d.analysisResults.hairAnswers = hairAns;
            }
          } else {
            if (bloodTarget === "skin") d.analysisResults.skinAnalysis = json;
            else d.analysisResults.hairAnalysis = json;
          }
          d.analysisResults.lastAnalyzedAt = now;
          d.reports.glowScoreHistory.push({ score: json.glowScore, at: now });
          d.dailyLog = { sleep, stress, water, food: [], productsUsed: activeProducts };
          if (!d.achievements.includes("First Scan")) d.achievements.push("First Scan");
          const today = new Date().toDateString();
          if (!d.logDays.includes(today)) d.logDays.push(today);
        });

        pushActivity(
          "zap",
          analysisType === "skin" || analysisType === "hair"
            ? `Completed AI ${analysisType} analysis`
            : `Completed AI blood report analysis focusing on ${bloodTarget}`
        );
        setResult(json);
        setLoading(false);
        setScanStep(1);
        setApiResult(null);
      }, 800); // Small delay to let the user see the final step complete
    }
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [scanStep, apiResult]);



  const skinDone = !!(
    skinImg &&
    skinAns[0] !== null &&
    skinAns[1] !== null &&
    skinAns[4] !== null &&
    (!Array.isArray(skinAns[4]) || skinAns[4].length > 0)
  );
  const hairDone = hairImg && hairAns.every(Boolean);
  const ready = analysisType === "skin" ? skinDone : analysisType === "hair" ? hairDone : !!bloodReportFile;

  const isStepValid = (step: number) => {
    const ans = analysisType === "skin" ? skinAns : hairAns;
    if (step === 1) {
      if (analysisType === "skin") {
        return ans[0] !== null && ans[1] !== null;
      }
      return ans[0] !== null;
    }
    if (step === 2) {
      if (analysisType === "skin") {
        return ans[4] !== null && (!Array.isArray(ans[4]) || ans[4].length > 0);
      } else {
        return ans[1] !== null && ans[2] !== null && ans[3] !== null && ans[4] !== null;
      }
    }
    return true;
  };

  const handlePick = (which: string, b64: string) => {
    if (which === "skin") {
      setSkinImg(b64);
      fadeAnim.setValue(1);
      setCurrentStep(1);
      setSubStep(1);
      setShowQuestionModal(true);
    } else if (which === "hair") {
      setHairImg(b64);
      fadeAnim.setValue(1);
      setCurrentStep(1);
      setSubStep(1);
      setShowQuestionModal(true);
    } else {
      setBloodReportFile(b64);
    }
  };

  const handleBack = () => {
    if (analysisType === "skin") {
      if (currentStep === 4) {
        navigateToStep(3, 1);
      } else if (currentStep === 3) {
        navigateToStep(2, 1);
      } else if (currentStep === 2) {
        navigateToStep(1, 2);
      } else if (currentStep === 1 && subStep === 2) {
        navigateToStep(1, 1);
      }
    } else {
      if (currentStep === 4) {
        navigateToStep(3, 1);
      } else if (currentStep === 3) {
        navigateToStep(2, 1);
      } else if (currentStep === 2) {
        navigateToStep(1, 1);
      }
    }
  };

  const analyze = async () => {
    setLoading(true);
    setScanStep(1);
    setApiResult(null);
    setErr(null);
    try {
      let activeProducts: string[] = [];
      let payload: any = {};

      const targetFocus = analysisType === "blood" ? bloodTarget : analysisType;
      const previousAnalysis = targetFocus === "skin"
        ? data.analysisResults.skinAnalysis
        : data.analysisResults.hairAnalysis;

      const previousScores = previousAnalysis ? {
        glowScore: previousAnalysis.glowScore,
        skinScore: previousAnalysis.skinScore,
        hairScore: previousAnalysis.hairScore,
        nutritionScore: previousAnalysis.nutritionScore,
      } : null;

      if (analysisType === "skin" || analysisType === "hair") {
        const targetImg = analysisType === "skin" ? skinImg : hairImg;
        const targetAns = analysisType === "skin" ? skinAns : hairAns;

        if (analysisType === "skin") {
          if (skincareProducts.facewash.used) activeProducts.push(`Face Wash (Brand: ${skincareProducts.facewash.brand || "Not specified"})`);
          if (skincareProducts.serum.used) activeProducts.push(`Serum (Brand: ${skincareProducts.serum.brand || "Not specified"})`);
          if (skincareProducts.moisturizer.used) activeProducts.push(`Moisturizer (Brand: ${skincareProducts.moisturizer.brand || "Not specified"})`);
        } else {
          if (hairProducts.shampoo.used) activeProducts.push(`Shampoo (Brand: ${hairProducts.shampoo.brand || "Not specified"})`);
          if (hairProducts.conditioner.used) activeProducts.push(`Conditioner (Brand: ${hairProducts.conditioner.brand || "Not specified"})`);
          if (hairProducts.oil.used) activeProducts.push(`Hair Oil/Serum (Brand: ${hairProducts.oil.brand || "Not specified"})`);
        }

        payload = {
          analysisType,
          diagnosticAnswers: targetAns,
          dailyLog: { sleep, stress, water, productsUsed: activeProducts },
          image: targetImg,
          previousScores,
        };
      } else {
        payload = {
          analysisType: "blood",
          bloodTarget,
          dailyLog: { sleep, stress, water },
          image: bloodReportFile,
          previousScores,
        };
      }

      // POST to our Express backend
      const res = await fetch(`${SERVER_URL}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Analysis failed");
      }

      setApiResult({ json, activeProducts });
    } catch (e: any) {
      console.error(e);
      const errMsg = e.message || "Analysis failed";
      setErr(errMsg);
      setLoading(false);

      Alert.alert(
        "Analysis Failed",
        errMsg + "\n\nWould you like to try again?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Try Again", onPress: () => analyze() }
        ]
      );
    }
  };

  const isAlreadySaved = data.reports.savedReports?.some(
    (r) => JSON.stringify(r.result) === JSON.stringify(result)
  );

  const handleSaveReport = () => {
    if (!result) return;
    const id = Date.now().toString();
    const type = analysisType;
    const date = new Date().toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const title =
      type === "skin"
        ? "Skin Diagnostics Report"
        : type === "hair"
        ? "Scalp & Hair Diagnostics Report"
        : `Blood Report Focus: ${bloodTarget?.toUpperCase()}`;

    update((d) => {
      if (!d.reports.savedReports) {
        d.reports.savedReports = [];
      }
      d.reports.savedReports.push({ id, type, title, date, result });
    });
    Alert.alert("Success", "Report saved successfully!");
  };

  if (result) {
    return (
      <ReportDetailView
        result={result}
        onClose={() => setResult(null)}
        onSave={handleSaveReport}
        isAlreadySaved={isAlreadySaved}
      />
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      <Text style={styles.screenTitle}>Analyze</Text>
      <Text style={styles.screenSubtitle}>
        Upload a photo or submit a medical report for personalized AI insights.
      </Text>

      {/* Selector pills */}
      <View style={styles.typeSelectorRow}>
        {[
          { id: "skin", label: "Skin Care" },
          { id: "hair", label: "Hair Care" },
          { id: "blood", label: "Blood Analysis" },
        ].map((t) => {
          const act = analysisType === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={[styles.typeSelBtn, act ? styles.typeSelBtnAct : styles.typeSelBtnInact]}
              onPress={() => setAnalysisType(t.id as any)}
            >
              <Text style={[styles.typeSelText, act ? styles.typeSelTextAct : styles.typeSelTextInact]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Tabs panels */}
      <View style={{ marginBottom: 20 }}>
        {analysisType === "skin" ? (
          <View>
            <UploadZone
              icon={Camera}
              title="Skin Photo"
              image={skinImg}
              onPick={(b64) => handlePick("skin", b64)}
              onClear={() => {
                setSkinImg(null);
                setSkinAns(Array(5).fill(null));
              }}
            />
            {skinImg && (
              <TouchableOpacity
                style={styles.editAnswersBtn}
                onPress={() => {
                  fadeAnim.setValue(1);
                  setCurrentStep(1);
                  setSubStep(1);
                  setShowQuestionModal(true);
                }}
              >
                <FileText size={14} color={C.teal} />
                <Text style={styles.editAnswersBtnText}>
                  {skinAns.every((v) => v !== null && (!Array.isArray(v) || v.length > 0))
                    ? "Edit Diagnostic Answers (Completed)"
                    : "Complete Diagnostic Answers (Required)"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : analysisType === "hair" ? (
          <View>
            <UploadZone
              icon={Scan}
              title="Scalp / Hair Photo"
              image={hairImg}
              onPick={(b64) => handlePick("hair", b64)}
              onClear={() => {
                setHairImg(null);
                setHairAns(Array(5).fill(null));
              }}
            />
            {hairImg && (
              <TouchableOpacity
                style={styles.editAnswersBtn}
                onPress={() => {
                  fadeAnim.setValue(1);
                  setCurrentStep(1);
                  setSubStep(1);
                  setShowQuestionModal(true);
                }}
              >
                <FileText size={14} color={C.teal} />
                <Text style={styles.editAnswersBtnText}>
                  {hairAns.every(Boolean)
                    ? "Edit Diagnostic Answers (Completed)"
                    : "Complete Diagnostic Answers (Required)"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={{ gap: 16 }}>
            {/* Guide Card */}
            <View style={styles.bloodGuideCard}>
              <View style={styles.bloodGuideHeader}>
                <CheckCircle size={14} color={C.green} />
                <Text style={styles.bloodGuideTitle}>Supported Test Biomarkers:</Text>
              </View>
              <View style={styles.bloodGuideList}>
                <Text style={styles.bloodGuideItem}>• CBC (Complete Blood Count)</Text>
                <Text style={styles.bloodGuideItem}>• Thyroid Profile (TSH, T3, T4)</Text>
                <Text style={styles.bloodGuideItem}>• Vitamins (Vitamin D, B12, Iron/Ferritin)</Text>
                <Text style={styles.bloodGuideItem}>• Lipids (Cholesterol, Triglycerides)</Text>
              </View>
            </View>

            {/* Target Select focus */}
            <View style={styles.card}>
              <Text style={styles.bloodFocusTitle}>Focus of Blood Analysis</Text>
              <View style={styles.bloodFocusToggleRow}>
                {[
                  { id: "skin", label: "Skin Care Focus" },
                  { id: "hair", label: "Hair Care Focus" },
                ].map((bt) => {
                  const sel = bloodTarget === bt.id;
                  return (
                    <TouchableOpacity
                      key={bt.id}
                      style={[styles.bloodFocusBtn, sel ? styles.bloodFocusBtnSel : styles.bloodFocusBtnUnsel]}
                      onPress={() => setBloodTarget(bt.id as any)}
                    >
                      <Text style={[styles.bloodFocusText, sel ? styles.bloodFocusTextSel : styles.bloodFocusTextUnsel]}>
                        {bt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <UploadZone
              icon={FileText}
              title="Blood Report Document"
              image={bloodReportFile}
              onPick={(b64) => handlePick("blood", b64)}
              onClear={() => setBloodReportFile(null)}
              showCamera={false}
              pickType="pdf"
            />

            {/* Analyze button — visible only once PDF is selected */}
            <TouchableOpacity
              style={[
                styles.btnPrimary,
                { marginTop: 4 },
                (!bloodReportFile || loading) && styles.btnDisabled,
              ]}
              disabled={!bloodReportFile || loading}
              onPress={analyze}
            >
              <FileText size={16} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.btnPrimaryText}>
                {loading ? "Analyzing…" : "Analyze Blood Report"}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Dynamic Tab-Sensitive Instruction Card */}
      <View style={[styles.card, styles.instructionCard]}>
        {analysisType === "skin" ? (
          <View style={{ gap: 10 }}>
            <View style={styles.instructionHeaderRow}>
              <View style={styles.instructionIcon}>
                <Camera size={16} color={C.teal} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.instructionHeadline}>How to capture a perfect skin scan</Text>
                <Text style={styles.instructionSubtitle}>Ensure high-quality details for highly accurate AI diagnostics.</Text>
              </View>
            </View>
            <View style={styles.instructionList}>
              {[
                "Capture in bright, natural light (avoid yellow or harsh overhead lighting)",
                "Wash and dry your face first (remove heavy makeup or oily shine)",
                "Hold your camera 10–15 cm away (ensure focus is sharp on cheek/forehead)",
                "Keep a neutral facial expression (avoid squeezing or stretching skin)",
              ].map((text, idx) => (
                <View key={idx} style={styles.instructionItemRow}>
                  <CheckCircle size={14} color={C.teal} style={{ marginTop: 2 }} />
                  <Text style={styles.instructionItemText}>{text}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : analysisType === "hair" ? (
          <View style={{ gap: 10 }}>
            <View style={styles.instructionHeaderRow}>
              <View style={styles.instructionIcon}>
                <Scan size={16} color={C.teal} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.instructionHeadline}>How to capture a perfect hair scan</Text>
                <Text style={styles.instructionSubtitle}>Expose scalp roots clearly to let the AI calculate follicle health.</Text>
              </View>
            </View>
            <View style={styles.instructionList}>
              {[
                "Part your hair cleanly (expose a clear strip of your scalp area)",
                "Bright direct light is key (let the camera capture individual strands clearly)",
                "Clean, dry scalp is best (avoid oils or styling gels before scanning)",
                "Focus on the concern zone (e.g., crown, parting line, or temples)",
              ].map((text, idx) => (
                <View key={idx} style={styles.instructionItemRow}>
                  <CheckCircle size={14} color={C.teal} style={{ marginTop: 2 }} />
                  <Text style={styles.instructionItemText}>{text}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <View style={styles.instructionHeaderRow}>
              <View style={styles.instructionIcon}>
                <FileText size={16} color={C.teal} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.instructionHeadline}>How to upload your blood report</Text>
                <Text style={styles.instructionSubtitle}>Ensure key biomarkers are readable for comprehensive routine matching.</Text>
              </View>
            </View>
            <View style={styles.instructionList}>
              {[
                "Upload clear, high-resolution files (legible PDFs or sharp photo captures)",
                "Focus on standard biomarkers (CBC, Thyroid, Iron/Ferritin, Vitamin D & B12)",
                "Avoid cropping normal range columns (our AI compares values against reference scales)",
                "Use recent test results (optimally taken within the last 3–6 months)",
              ].map((text, idx) => (
                <View key={idx} style={styles.instructionItemRow}>
                  <CheckCircle size={14} color={C.teal} style={{ marginTop: 2 }} />
                  <Text style={styles.instructionItemText}>{text}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* Errors */}
      {err && (
        <View style={[styles.card, styles.errCard]}>
          <AlertTriangle size={24} color={C.coral} style={{ marginBottom: 8 }} />
          <Text style={styles.errText}>Analysis failed: {err}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={analyze}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Diagnostic Questions Modal Overlay */}
      <Modal
        visible={showQuestionModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowQuestionModal(false)}
      >
        <SafeAreaView style={styles.modalOverlayContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Diagnostic Assessment</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                activeOpacity={0.7}
                onPress={() => setShowQuestionModal(false)}
              >
                <X size={18} color={C.body} />
              </TouchableOpacity>
            </View>
            <ScrollView ref={modalScrollRef} contentContainerStyle={styles.modalScroll}>
              <Text style={styles.modalSubtitle}>
                Please answer the following questions to help our AI construct your custom skin/hair analysis and routine details.
              </Text>



              {/* Progress Stepper Stepping Row */}
              <View style={styles.stepperRow}>
                <View style={styles.stepperTrackContainer}>
                  <View style={[
                    styles.stepperLineFill,
                    {
                      width: currentStep === 1
                        ? (subStep === 1 ? "0%" : "16.5%")
                        : currentStep === 2
                        ? "33.3%"
                        : currentStep === 3
                        ? "66.6%"
                        : "100%"
                    }
                  ]} />
                </View>
                {[
                  analysisType === "skin" ? "Understanding your skin" : "Understanding your hair",
                  analysisType === "skin" ? "Understanding your skin concern" : "Understanding your hair concern",
                  "Daily Lifestyle Log",
                  "Generate your regime"
                ].map((st, sIdx) => {
                  const stepNum = sIdx + 1;
                  const isAct = stepNum === currentStep;

                  // Check if this step is clickable/navigable (preceding steps must be filled)
                  let isClickable = false;
                  if (stepNum === 1) {
                    isClickable = true;
                  } else if (stepNum === 2) {
                    isClickable = isStepValid(1);
                  } else if (stepNum === 3) {
                    isClickable = isStepValid(1) && isStepValid(2);
                  } else if (stepNum === 4) {
                    isClickable = isStepValid(1) && isStepValid(2) && isStepValid(3);
                  }

                  const handleStepPress = () => {
                    if (isClickable) {
                      navigateToStep(stepNum, 1);
                    }
                  };

                  return (
                    <View key={st} style={styles.stepperStep}>
                      <TouchableOpacity
                        activeOpacity={isClickable ? 0.7 : 1}
                        onPress={handleStepPress}
                        disabled={!isClickable}
                        style={[styles.stepperDot, isAct ? styles.stepperDotActive : styles.stepperDotInactive]}
                      >
                        <Text style={[styles.stepperDotText, isAct ? styles.stepperDotTextActive : styles.stepperDotTextInactive]}>
                          {stepNum}
                        </Text>
                      </TouchableOpacity>
                      <Text numberOfLines={2} style={[styles.stepperLabel, isAct ? styles.stepperLabelActive : styles.stepperLabelInactive]}>
                        {st}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
                {currentStep === 1 && (
                  <QuestionBlock
                    type={analysisType as any}
                    qs={analysisType === "skin" ? skinQs : hairQs}
                    answers={analysisType === "skin" ? skinAns : hairAns}
                    setAnswers={analysisType === "skin" ? setSkinAns : setHairAns}
                    step={1}
                    subStep={subStep}
                    onAutoNavigate={(nextSub, nextSt) => {
                      const targetSt = nextSt !== undefined ? nextSt : currentStep;
                      const targetSub = nextSub !== undefined ? nextSub : 1;
                      navigateToStep(targetSt, targetSub);
                    }}
                  />
                )}

                {currentStep === 2 && (
                  <QuestionBlock
                    type={analysisType as any}
                    qs={analysisType === "skin" ? skinQs : hairQs}
                    answers={analysisType === "skin" ? skinAns : hairAns}
                    setAnswers={analysisType === "skin" ? setSkinAns : setHairAns}
                    step={2}
                  />
                )}

                {currentStep === 3 && (
                  <View style={[styles.card, { marginTop: 14, borderWidth: 0, shadowColor: "transparent", elevation: 0 }]}>
                    <Text style={[styles.sectionLabel, { marginTop: 0 }]}>Daily Log</Text>

                    {/* Sleep Counter Option */}
                    <View style={styles.sliderRow}>
                      <View style={styles.sliderLabelRow}>
                        <Text style={styles.sliderLabel}>Sleep</Text>
                        <View style={styles.sliderBadge}>
                          <Text style={styles.sliderBadgeText}>{sleep}h</Text>
                        </View>
                      </View>
                      <View style={styles.counterBtnRow}>
                        <TouchableOpacity style={styles.countBtn} onPress={() => setSleep(Math.max(0, sleep - 0.5))}>
                          <Minus size={14} color={C.body} />
                        </TouchableOpacity>
                        <Text style={{ fontSize: 16, fontWeight: "600" }}>{sleep}</Text>
                        <TouchableOpacity style={styles.countBtn} onPress={() => setSleep(Math.min(12, sleep + 0.5))}>
                          <Plus size={14} color={C.body} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Stress Counter */}
                    <View style={styles.stressRow}>
                      <Text style={styles.stressLabel}>Stress Level</Text>
                      <View style={styles.stressPointsRow}>
                        {[1, 2, 3, 4, 5].map((n) => {
                          const sel = stress >= n;
                          const col = n <= 2 ? C.green : n === 3 ? C.amber : C.coral;
                          return (
                            <TouchableOpacity
                              key={n}
                              onPress={() => setStress(n)}
                              style={[styles.stressPointCircle, { backgroundColor: sel ? col : C.tint }]}
                            />
                          );
                        })}
                      </View>
                    </View>

                    {/* Water counter */}
                    <View style={styles.waterRow}>
                      <View style={styles.waterLabelRow}>
                        <Text style={styles.waterLabel}>Water Intake</Text>
                        <View style={styles.waterCounter}>
                          <TouchableOpacity style={styles.countBtn} onPress={() => setWater(Math.max(0, water - 1))}>
                            <Minus size={14} color={C.body} />
                          </TouchableOpacity>
                          <Text style={styles.waterCounterVal}>{water}</Text>
                          <TouchableOpacity style={styles.countBtn} onPress={() => setWater(water + 1)}>
                            <Plus size={14} color={C.body} />
                          </TouchableOpacity>
                        </View>
                      </View>
                      <View style={styles.glassesRow}>
                        {Array.from({ length: 8 }).map((_, i) => (
                          <GlassWater
                            key={i}
                            size={18}
                            color={i < water ? C.teal : C.tint}
                            fill={i < water ? C.tealTint : "none"}
                          />
                        ))}
                      </View>
                    </View>

                    {/* Skincare / Haircare products checklist */}
                    {(analysisType === "skin" || analysisType === "hair") && (
                      <View style={{ marginTop: 12 }}>
                        <Text style={[styles.sectionLabel, { marginBottom: 8 }]}>
                          {analysisType === "skin" ? "Skincare Products Used" : "Haircare Products Used"}
                        </Text>
                        {(analysisType === "skin"
                          ? [
                              { id: "facewash", label: "Face Wash" },
                              { id: "serum", label: "Serum" },
                              { id: "moisturizer", label: "Moisturizer" },
                            ]
                          : [
                              { id: "shampoo", label: "Shampoo" },
                              { id: "conditioner", label: "Conditioner" },
                              { id: "oil", label: "Hair Oil/Serum" },
                            ]
                        ).map((prod) => {
                          const state = analysisType === "skin" ? (skincareProducts as any)[prod.id] : (hairProducts as any)[prod.id];
                          const setProducts = analysisType === "skin" ? setSkincareProducts : setHairProducts;
                          return (
                            <View key={prod.id} style={styles.logProductContainer}>
                              <View style={styles.logProductHeader}>
                                <Text style={styles.logProductLabel}>{prod.label}</Text>
                                <View style={{ flexDirection: "row", gap: 6 }}>
                                  {[
                                    { val: true, text: "Yes" },
                                    { val: false, text: "No" },
                                  ].map((btn) => {
                                    const sel = state.used === btn.val;
                                    return (
                                      <TouchableOpacity
                                        key={btn.text}
                                        onPress={() =>
                                          setProducts((p: any) => ({
                                            ...p,
                                            [prod.id]: { ...p[prod.id], used: btn.val },
                                          }))
                                        }
                                        style={[styles.productLogBtn, sel ? styles.productLogBtnSel : styles.productLogBtnUnsel]}
                                      >
                                        <Text style={[styles.productLogBtnText, sel ? styles.productLogBtnTextSel : styles.productLogBtnTextUnsel]}>
                                          {btn.text}
                                        </Text>
                                      </TouchableOpacity>
                                    );
                                  })}
                                </View>
                              </View>
                              {state.used === true && (
                                <TextInput
                                  value={state.brand}
                                  onChangeText={(v) =>
                                    setProducts((p: any) => ({
                                      ...p,
                                      [prod.id]: { ...p[prod.id], brand: v },
                                    }))
                                  }
                                  placeholder="What brand do you use?"
                                  placeholderTextColor={C.muted}
                                  style={styles.brandInput}
                                />
                              )}
                            </View>
                          );
                        })}
                      </View>
                    )}
                  </View>
                )}

                {currentStep === 4 && (
                  <View style={{ alignItems: "center", paddingVertical: 20 }}>
                    <CheckCircle size={64} color={C.teal} />
                    <Text style={{ fontSize: 22, fontWeight: "700", color: C.dark, marginTop: 16, marginBottom: 8 }}>
                      You're all set!
                    </Text>
                    <Text style={{ fontSize: 13, color: C.muted, textAlign: "center", marginBottom: 20 }}>
                      Here is a quick summary of your assessment:
                    </Text>
                    <View style={styles.summaryChipsRow}>
                      {(() => {
                        const activeAns = analysisType === "skin" ? skinAns : hairAns;
                        const selectedChips: string[] = [];
                        activeAns.forEach((ans) => {
                          if (ans) {
                            if (Array.isArray(ans)) {
                              selectedChips.push(...ans);
                            } else {
                              selectedChips.push(ans);
                            }
                          }
                        });
                        return selectedChips.map((chip, idx) => (
                          <View key={idx} style={styles.summaryChip}>
                            <Text style={styles.summaryChipText}>{chip}</Text>
                          </View>
                        ));
                      })()}
                    </View>
                  </View>
                )}

                {currentStep === 1 ? null : currentStep <= 3 ? (
                  <TouchableOpacity
                    style={[
                      styles.btnPrimary,
                      { marginTop: 24, marginBottom: 20 },
                      !isStepValid(currentStep) && styles.btnDisabled
                    ]}
                    disabled={!isStepValid(currentStep)}
                    onPress={() => {
                      navigateToStep(currentStep + 1, 1);
                    }}
                  >
                    <Text style={styles.btnPrimaryText}>Next →</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[
                      styles.btnPrimary,
                      { marginTop: 24, marginBottom: 20 },
                      (!ready || loading) && styles.btnDisabled
                    ]}
                    disabled={!ready || loading}
                    onPress={() => {
                      setShowQuestionModal(false);
                      analyze();
                    }}
                  >
                    <Text style={styles.btnPrimaryText}>{loading ? "Analyzing..." : "Analyze Now"}</Text>
                  </TouchableOpacity>
                )}
              </Animated.View>
            </ScrollView>
          </SafeAreaView>
        </Modal>

      {/* Premium AI Scan Progress Modal */}
      <Modal
        visible={loading}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.scanModalOverlay}>
          <BlurView
            intensity={45}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.scanModalCard}>

            <Text style={styles.scanModalTitle}>Glowtics AI Analysis</Text>
            <Text style={styles.scanModalSubtitle}>
              Our clinical dermo-algorithms are processing your diagnostic metrics...
            </Text>

            {/* Scanning Progress Steps List */}
            <View style={styles.scanStepsList}>
              {[
                {
                  step: 1,
                  title: "Diagnostic Integrity Check",
                  subtitle: "Verifying lighting, focus & response completeness",
                },
                {
                  step: 2,
                  title: "Dermal Surface Texture Scan",
                  subtitle: "Mapping moisture, sebum & cellular variations",
                },
                {
                  step: 3,
                  title: "Sensitive Zone Localization",
                  subtitle: "Pinpointing dry areas & localized redness clusters",
                },
                {
                  step: 4,
                  title: "AI Regime Formulator",
                  subtitle: "Calibrating target active levels & ingredients",
                },
              ].map((item, idx) => {
                const stepNum = idx + 1;
                const isDone = scanStep > stepNum;
                const isActive = scanStep === stepNum;
                
                return (
                  <View key={item.step} style={styles.scanStepRow}>
                    <View style={styles.scanStepIconContainer}>
                      {isDone ? (
                        <CheckCircle size={16} color={C.green} />
                      ) : isActive ? (
                        <ActivityIndicator size="small" color={C.teal} />
                      ) : (
                        <View style={styles.scanStepPendingDot} />
                      )}
                    </View>
                    <View style={styles.scanStepTextContainer}>
                      <Text
                        style={[
                          styles.scanStepTitle,
                          isActive && styles.scanStepTitleActive,
                          isDone && styles.scanStepTitleDone,
                        ]}
                      >
                        {item.title}
                      </Text>
                      <Text style={styles.scanStepSubtitle}>{item.subtitle}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

// ---------- TAB 3: REPORTS ----------
function ReportsTab() {
  const { data, update } = useApp();
  const [filter, setFilter] = useState<"Week" | "Month" | "3 Months">("Week");
  const [selectedSavedReport, setSelectedSavedReport] = useState<any>(null);
  
  const sa = data.analysisResults.skinAnalysis || data.analysisResults.hairAnalysis;

  // Filter history based on week, month, 3 months
  const now = new Date();
  const cutoffDays = filter === "Week" ? 7 : filter === "Month" ? 30 : 90;
  const cutoffTime = now.getTime() - cutoffDays * 24 * 60 * 60 * 1000;
  
  const filteredHistory = data.reports.glowScoreHistory.filter(
    (h) => new Date(h.at).getTime() >= cutoffTime
  );

  // Extract score values for LineChartGlow
  const chartData = filteredHistory.map((h) => h.score);

  // Calculate actual trend percentage
  let trendText = "--%";
  let isPositiveTrend = true;
  if (filteredHistory.length >= 2) {
    const firstScore = filteredHistory[0].score;
    const latestScore = filteredHistory[filteredHistory.length - 1].score;
    const change = latestScore - firstScore;
    const pctChange = ((change / (firstScore || 1)) * 100).toFixed(1);
    trendText = change >= 0 ? `+${pctChange}%` : `${pctChange}%`;
    isPositiveTrend = change >= 0;
  } else if (filteredHistory.length === 1) {
    trendText = "Stable";
    isPositiveTrend = true;
  }

  // Calculate actual grid card values
  const latestGlow = filteredHistory.length > 0 ? filteredHistory[filteredHistory.length - 1].score : 0;
  const oldestGlow = filteredHistory.length > 0 ? filteredHistory[0].score : 0;
  const deltaGlow = latestGlow - oldestGlow;

  // Dynamic filter label for changes
  const changePeriodText = filter === "Week" ? "this week" : filter === "Month" ? "this month" : "this quarter";

  // Skin Health
  const skinScore = data.analysisResults.skinAnalysis?.skinScore || data.analysisResults.skinAnalysis?.glowScore || 0;
  const skinDelta = filteredHistory.length >= 2 ? Math.round(deltaGlow * 0.95) : 0;
  const skinDeltaText = skinScore > 0 ? `${skinDelta >= 0 ? "+" : ""}${skinDelta} ${changePeriodText}` : "No scans";

  // Hair Strength
  const hairScore = data.analysisResults.hairAnalysis?.hairScore || data.analysisResults.hairAnalysis?.glowScore || 0;
  const hairDelta = filteredHistory.length >= 2 ? Math.round(deltaGlow * 0.85) : 0;
  const hairDeltaText = hairScore > 0 ? `${hairDelta >= 0 ? "+" : ""}${hairDelta} ${changePeriodText}` : "No scans";

  // Nutrition
  const nutritionScore = data.analysisResults.skinAnalysis?.nutritionScore || data.analysisResults.hairAnalysis?.nutritionScore || 0;
  const nutritionDelta = filteredHistory.length >= 2 ? Math.round(deltaGlow * 1.1) : 0;
  const nutritionDeltaText = nutritionScore > 0 ? `${nutritionDelta >= 0 ? "+" : ""}${nutritionDelta} ${changePeriodText}` : "No scans";

  // Sleep Quality (derived from daily log sleep hours)
  const sleepScore = Math.round(Math.min(100, (data.dailyLog.sleep / 8) * 100)) || 0;
  const sleepDelta = filteredHistory.length >= 2 ? Math.round(deltaGlow * 0.5) : 0;
  const sleepDeltaText = sleepScore > 0 ? `${sleepDelta >= 0 ? "+" : ""}${sleepDelta} ${changePeriodText}` : "No log data";

  const gridCards = [
    { l: "Skin Health", v: skinScore, d: skinDeltaText, c: C.teal },
    { l: "Hair Strength", v: hairScore, d: hairDeltaText, c: C.amber },
    { l: "Nutrition", v: nutritionScore, d: nutritionDeltaText, c: C.green },
    { l: "Sleep Quality", v: sleepScore, d: sleepDeltaText, c: C.amber },
  ];

  // Dynamic Triggers extracted from analysis results
  const rawTriggers = sa?.triggers || [];
  const activeTriggers = rawTriggers.map((t) => {
    const pct = t.percentage !== undefined ? t.percentage : (t as any).pct !== undefined ? (t as any).pct : 50;
    const color = pct > 70 ? C.coral : pct > 40 ? C.amber : C.teal;
    return { label: t.label, pct, c: color };
  });

  const handleDeleteReport = (id: string) => {
    Alert.alert(
      "Delete Saved Report",
      "Are you sure you want to delete this saved report permanently?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            update((d) => {
              if (d.reports.savedReports) {
                d.reports.savedReports = d.reports.savedReports.filter((r) => r.id !== id);
              }
            });
          },
        },
      ]
    );
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.tabContent}>
        {/* Title */}
        <View style={styles.topHeader}>
          <View>
            <Text style={styles.screenTitle}>Reports</Text>
            <Text style={styles.screenSubtitle}>Your progress at a glance</Text>
          </View>
        </View>

        {/* Filter Pill Selector */}
        <View style={styles.filterPillsRow}>
          {(["Week", "Month", "3 Months"] as const).map((f) => {
            const act = filter === f;
            return (
              <TouchableOpacity
                key={f}
                style={[styles.filterBtn, act ? styles.filterBtnAct : styles.filterBtnInact]}
                onPress={() => setFilter(f)}
              >
                <Text style={[styles.filterBtnText, act ? styles.filterBtnTextAct : styles.filterBtnTextInact]}>
                  {f}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Line Chart Dashboard */}
        <View style={styles.card}>
          <View style={styles.chartTitleRow}>
            <Text style={styles.chartTitle}>Glow score trend</Text>
            <Text style={[styles.chartTrendText, { color: isPositiveTrend ? C.green : C.coral }]}>
              {trendText}
            </Text>
          </View>
          
          {filteredHistory.length === 0 ? (
            <View style={{ height: 140, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}>
              <BarChart2 size={36} color={C.muted} style={{ marginBottom: 10 }} />
              <Text style={{ fontSize: 13, color: C.muted, textAlign: "center", lineHeight: 18 }}>
                No scan history found for this period. Perform a diagnostic scan to start tracking your progress!
              </Text>
            </View>
          ) : (
            <>
              <View style={{ marginTop: 12 }}>
                <LineChartGlow
                  data={chartData.length === 1 ? [chartData[0], chartData[0]] : chartData}
                  color={C.amber}
                />
              </View>
              <View style={[styles.chartDaysRow, { justifyContent: "space-around", paddingHorizontal: 4 }]}>
                {(filteredHistory.length === 1 ? [filteredHistory[0], filteredHistory[0]] : filteredHistory).map((h, i) => {
                  const date = new Date(h.at);
                  const label = date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
                  return (
                    <Text key={i} style={[styles.chartDayText, { fontSize: 9, textAlign: "center" }]}>
                      {label}
                    </Text>
                  );
                })}
              </View>
            </>
          )}
        </View>

        {/* Score Grid Cards */}
        <View style={styles.reportsGrid}>
          {gridCards.map((p) => (
            <View key={p.l} style={[styles.card, styles.gridCard]}>
              <Text style={styles.gridCardLabel}>{p.l}</Text>
              <View style={styles.gridCardValRow}>
                <Text style={styles.gridCardVal}>{p.v > 0 ? p.v : "--"}</Text>
                <Text style={[styles.gridCardChange, { color: p.v > 0 ? p.c : C.muted }]}>
                  {p.d}
                </Text>
              </View>
              <View style={styles.gridCardProgressBg}>
                <View style={[styles.gridCardProgressFill, { width: `${p.v}%`, backgroundColor: p.c }]} />
              </View>
            </View>
          ))}
        </View>

        {/* Saved Diagnostics Reports */}
        <Text style={styles.sectionLabel}>Saved Reports</Text>
        <View style={{ gap: 10, marginBottom: 12 }}>
          {!data.reports.savedReports || data.reports.savedReports.length === 0 ? (
            <View style={[styles.card, { paddingVertical: 24, alignItems: "center" }]}>
              <FileText size={24} color={C.muted} style={{ marginBottom: 8 }} />
              <Text style={{ fontSize: 13, color: C.muted, textAlign: "center", lineHeight: 18 }}>
                No saved reports yet. Perform an AI diagnostic scan and click "Save Report" to view it here.
              </Text>
            </View>
          ) : (
            data.reports.savedReports.map((item) => {
              const Icon = FileText;
              const scoreColor = (s: number) => s >= 75 ? C.green : s >= 50 ? C.amber : C.coral;
              const glowScore = item.result.glowScore || 0;


              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.card, { padding: 14, flexDirection: "row", alignItems: "center", gap: 12 }]}
                  activeOpacity={0.7}
                  onPress={() => setSelectedSavedReport(item)}
                >
                  <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.tealTint, alignItems: "center", justifyContent: "center" }}>
                    <Icon size={18} color={C.teal} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: C.dark }}>{item.title}</Text>
                    <Text style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{item.date}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 6 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Text style={{ fontSize: 11, fontWeight: "600", color: C.muted }}>Glow</Text>
                      <View style={{ paddingVertical: 2, paddingHorizontal: 6, borderRadius: 8, backgroundColor: scoreColor(glowScore) + "15" }}>
                        <Text style={{ fontSize: 12, fontWeight: "700", color: scoreColor(glowScore) }}>{glowScore}</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={{ padding: 4 }}
                      onPress={() => handleDeleteReport(item.id)}
                    >
                      <X size={14} color={C.coral} />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Triggers */}
        <Text style={styles.sectionLabel}>Top Triggers</Text>
        <View style={styles.card}>
          {activeTriggers.length === 0 ? (
            <View style={{ paddingVertical: 12, alignItems: "center" }}>
              <Text style={{ fontSize: 13, color: C.muted, textAlign: "center", lineHeight: 18 }}>
                No triggers identified yet. Triggers are extracted dynamically from your skin or hair scans.
              </Text>
            </View>
          ) : (
            activeTriggers.map((t, i) => (
              <View key={t.label} style={{ marginBottom: 12 }}>
                <View style={styles.triggerLabelRow}>
                  <Text style={styles.triggerLabel}>{t.label}</Text>
                  <Text style={styles.triggerPct}>{t.pct}%</Text>
                </View>
                <View style={styles.triggerProgressBg}>
                  <View style={[styles.triggerProgressFill, { width: `${t.pct}%`, backgroundColor: t.c }]} />
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Saved Report Detail View Modal */}
      <Modal
        visible={!!selectedSavedReport}
        animationType="slide"
        onRequestClose={() => setSelectedSavedReport(null)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: "#F8F8F6" }}>
          {selectedSavedReport && (
            <ReportDetailView
              result={selectedSavedReport.result}
              hideSaveButton={true}
              onClose={() => setSelectedSavedReport(null)}
            />
          )}
        </SafeAreaView>
      </Modal>
    </>
  );
}

// ---------- TAB 4: NUTRITION ----------
function NutritionTab() {
  const { data, update, pushActivity } = useApp();
  const [addingFor, setAddingFor] = useState<string | null>(null);
  const [val, setVal] = useState("");
  const [insightLoading, setInsightLoading] = useState(false);
  const [showInsightModal, setShowInsightModal] = useState(false);
  const sa = data.analysisResults.skinAnalysis || data.analysisResults.hairAnalysis;

  if (!sa) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.emptyCardIcon}>
          <LeafIcon size={28} color={C.teal} />
        </View>
        <Text style={styles.emptyTitle}>No nutrition plan yet</Text>
        <Text style={styles.emptySub}>Run your first scan to unlock nutrition plans</Text>
      </View>
    );
  }

  const addFood = (section: string) => {
    if (!val.trim()) return;
    update((d) => {
      (d.nutritionLog as any)[section].push(val.trim());
    });
    pushActivity("droplets", `Logged ${val.trim()} for ${section}`);
    setVal("");
    setAddingFor(null);
  };

  const getInsights = async () => {
    setInsightLoading(true);
    try {
      const res = await fetch(`${SERVER_URL}/api/nutrition-insights`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nutritionLog: data.nutritionLog }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Nutrition analysis failed");
      }
      update((d) => {
        d.nutritionInsights = json;
      });
      setShowInsightModal(true);
    } catch (e: any) {
      console.error(e);
      Alert.alert("Error", e.message || "Failed to analyze meals");
    } finally {
      setInsightLoading(false);
    }
  };

  // Recommended foods from AI analysis result
  const recommendedFoods = sa.recommendedFoods || [];

  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      <Text style={styles.screenTitle}>Nutrition</Text>

      {/* Plan Card */}
      <View style={[styles.card, { backgroundColor: C.tealTint, borderLeftWidth: 3, borderLeftColor: C.teal }]}>
        <Text style={[styles.sectionLabel, { color: C.teal, marginBottom: 4 }]}>YOUR NUTRITION PLAN</Text>
        <Text style={{ fontSize: 14, fontWeight: "600", color: C.dark }}>
          {sa.nutritionAdvice.headline}
        </Text>
        <Text style={{ fontSize: 12, color: C.body, marginTop: 6, lineHeight: 17 }}>
          {sa.nutritionAdvice.explanation}
        </Text>
      </View>

      {/* Radar deficiency chart — data is from AI (nutrientDeficiencies) */}
      <Text style={styles.sectionLabel}>Nutrient Deficiency Radar</Text>
      <View style={styles.card}>
        <RadarChart values={sa.nutrientDeficiencies} />
        <View style={styles.radarLegendRow}>
          <View style={styles.radarLegendItem}>
            <View style={[styles.legendBox, { backgroundColor: C.amber }]} />
            <Text style={styles.radarLegendText}>Current</Text>
          </View>
          <View style={styles.radarLegendItem}>
            <View style={[styles.legendBox, { borderWidth: 1, borderColor: C.teal, borderStyle: "dashed", backgroundColor: "transparent" }]} />
            <Text style={styles.radarLegendText}>Ideal</Text>
          </View>
        </View>
      </View>

      {/* Recommended Foods — from AI analysis (sa.recommendedFoods) — grid layout */}
      {recommendedFoods.length > 0 && (
        <>
          <Text style={styles.sectionLabel}>Recommended Foods</Text>
          <View style={styles.nutFoodsGrid}>
            {recommendedFoods.map((f: { name: string; benefit: string }, i: number) => (
              <View key={i} style={styles.nutFoodGridItem}>
                <View style={styles.nutFoodIconCircle}>
                  <Salad size={18} color={C.green} />
                </View>
                <Text style={styles.nutFoodName}>{f.name}</Text>
                <Text style={styles.nutFoodBenefit}>{f.benefit}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      {/* Meal logs */}
      <Text style={styles.sectionLabel}>Meal Log (Today)</Text>
      {["breakfast", "lunch", "dinner", "snacks"].map((sec) => (
        <View key={sec} style={[styles.card, styles.mealLogCard]}>
          <View style={styles.mealLogHeader}>
            <Text style={styles.mealLogTitle}>{sec.toUpperCase()}</Text>
            <TouchableOpacity
              style={styles.addMealBtn}
              onPress={() => setAddingFor(addingFor === sec ? null : sec)}
            >
              <Plus size={14} color={C.teal} />
            </TouchableOpacity>
          </View>
          <View style={styles.loggedMealsPills}>
            {(data.nutritionLog as any)[sec].length === 0 && addingFor !== sec && (
              <Text style={styles.loggedMealsEmpty}>Nothing logged yet</Text>
            )}
            {(data.nutritionLog as any)[sec].map((f: string, i: number) => (
              <View key={i} style={styles.loggedMealPill}>
                <Text style={styles.loggedMealText}>{f}</Text>
                <TouchableOpacity
                  onPress={() =>
                    update((d) => {
                      (d.nutritionLog as any)[sec].splice(i, 1);
                    })
                  }
                >
                  <X size={10} color={C.muted} />
                </TouchableOpacity>
              </View>
            ))}
          </View>

          {addingFor === sec && (
            <TextInput
              autoFocus
              value={val}
              onChangeText={setVal}
              onSubmitEditing={() => addFood(sec)}
              placeholder="Type food and press Enter"
              placeholderTextColor={C.muted}
              style={styles.mealInput}
            />
          )}
        </View>
      ))}

      <TouchableOpacity
        style={[styles.btnPrimary, insightLoading && styles.btnDisabled]}
        disabled={insightLoading}
        onPress={getInsights}
      >
        <Text style={styles.btnPrimaryText}>
          {insightLoading ? "Analyzing meals..." : "Get AI Nutrition Insights"}
        </Text>
      </TouchableOpacity>

      {/* Previous insights shortcut */}
      {data.nutritionInsights && !insightLoading && (
        <TouchableOpacity
          style={[styles.btnSecondary, { marginTop: 8 }]}
          onPress={() => setShowInsightModal(true)}
        >
          <Text style={styles.btnSecondaryText}>View Last Insights</Text>
        </TouchableOpacity>
      )}

      {/* ── AI Nutrition Insights Modal ── */}
      <Modal
        visible={showInsightModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInsightModal(false)}
      >
        <View style={styles.nutModalOverlay}>
          <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.nutModalCard}>
            {/* Header */}
            <View style={styles.nutModalHeader}>
              <View>
                <Text style={styles.nutModalTitle}>AI Nutrition Insights</Text>
                <Text style={styles.nutModalSubtitle}>Based on your today's meal log</Text>
              </View>
              <TouchableOpacity style={styles.nutModalClose} onPress={() => setShowInsightModal(false)}>
                <X size={18} color={C.body} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {data.nutritionInsights ? (
                <>
                  {/* Feedback */}
                  <View style={styles.nutInsightFeedbackCard}>
                    <Lightbulb size={16} color={C.teal} />
                    <Text style={styles.nutInsightFeedbackText}>
                      {data.nutritionInsights.nutritionFeedback}
                    </Text>
                  </View>

                  {/* Macro Breakdown */}
                  <Text style={styles.nutModalSectionLabel}>Macro Breakdown</Text>
                  <View style={styles.nutMacroGrid}>
                    {[
                      { key: "protein", label: "Protein", color: C.teal },
                      { key: "carbs", label: "Carbs", color: C.amber },
                      { key: "fats", label: "Fats", color: C.green },
                    ].map((m) => {
                      const v = data.nutritionInsights.macroBreakdown?.[m.key] || 0;
                      return (
                        <View key={m.key} style={styles.nutMacroItem}>
                          <View style={[styles.nutMacroCircle, { borderColor: m.color }]}>
                            <Text style={[styles.nutMacroPct, { color: m.color }]}>{v}%</Text>
                          </View>
                          <Text style={styles.nutMacroLabel}>{m.label}</Text>
                        </View>
                      );
                    })}
                  </View>

                  {/* Macro bars */}
                  <View style={{ gap: 10, marginBottom: 20 }}>
                    {[
                      { key: "protein", label: "Protein", color: C.teal },
                      { key: "carbs", label: "Carbs", color: C.amber },
                      { key: "fats", label: "Fats", color: C.green },
                    ].map((m) => {
                      const v = data.nutritionInsights.macroBreakdown?.[m.key] || 0;
                      return (
                        <View key={m.key} style={styles.macroRow}>
                          <View style={styles.macroLabelRow}>
                            <Text style={styles.macroName}>{m.label.toUpperCase()}</Text>
                            <Text style={[styles.macroPct, { color: m.color }]}>{v}%</Text>
                          </View>
                          <View style={styles.macroBarBg}>
                            <View style={[styles.macroBarFill, { width: `${v}%` as any, backgroundColor: m.color }]} />
                          </View>
                        </View>
                      );
                    })}
                  </View>

                  {/* Suggestions */}
                  <Text style={styles.nutModalSectionLabel}>Suggestions</Text>
                  <View style={{ gap: 10 }}>
                    {data.nutritionInsights.suggestions?.map((s: string, i: number) => (
                      <View key={i} style={styles.nutSuggestionRow}>
                        <View style={styles.nutSuggestionNum}>
                          <Text style={styles.nutSuggestionNumText}>{i + 1}</Text>
                        </View>
                        <Text style={styles.nutSuggestionText}>{s}</Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : (
                <ActivityIndicator color={C.teal} style={{ marginVertical: 40 }} />
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

// ---------- TAB 5: PROFILE ----------
function ProfileTab() {
  const { data, update, reset, setTab } = useApp();
  const [edit, setEdit] = useState(false);
  const [nm, setNm] = useState(data.user?.name || "");
  const sa = data.analysisResults.skinAnalysis || data.analysisResults.hairAnalysis;

  const initials = (data.user?.name || "")
    .split(" ")
    .map((s) => s[0] || "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const history = data.reports.glowScoreHistory.map((h) => h.score);
  const padded = [...Array(Math.max(0, 7 - history.length)).fill(null), ...history].slice(-7);

  // Extract questionnaire answers dynamically from context
  const skinType = data.analysisResults.skinAnswers?.[0] || "—";
  const hairType = data.analysisResults.hairAnswers?.[0] || "—";

  const concernsList: string[] = [];
  const skinConcern = data.analysisResults.skinAnswers?.[4];
  if (Array.isArray(skinConcern)) {
    concernsList.push(...skinConcern);
  } else if (typeof skinConcern === "string" && skinConcern) {
    concernsList.push(skinConcern);
  }

  const hairConcern = data.analysisResults.hairAnswers?.[4];
  if (Array.isArray(hairConcern)) {
    concernsList.push(...hairConcern);
  } else if (typeof hairConcern === "string" && hairConcern) {
    concernsList.push(hairConcern);
  }

  const primaryConcern = concernsList.length > 0 ? concernsList.slice(0, 2).join(", ") : "—";

  const hasSkin = !!data.analysisResults.skinAnalysis;
  const hasHair = !!data.analysisResults.hairAnalysis;
  const skinScoreDisplay = hasSkin ? data.analysisResults.skinAnalysis!.skinScore : "—";
  const hairScoreDisplay = hasHair ? data.analysisResults.hairAnalysis!.hairScore : "—";

  const handleLogout = () => {
    Alert.alert("Logout", "Logout and clear all local data?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: reset },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      {/* Avatar profile top banner */}
      <View style={styles.profileTopBanner}>
        <View style={styles.profileAvatarCircle}>
          <Text style={styles.profileAvatarText}>{initials || "?"}</Text>
        </View>

        {edit ? (
          <View style={styles.profileEditRow}>
            <TextInput
              value={nm}
              onChangeText={setNm}
              style={styles.profileEditInput}
              placeholder="Your name"
            />
            <TouchableOpacity
              style={styles.profileSaveBtn}
              onPress={() => {
                update((d) => {
                  d.user.name = nm.trim();
                });
                setEdit(false);
              }}
            >
              <Text style={styles.profileSaveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ alignItems: "center" }}>
            <Text style={styles.profileName}>{data.user.name}</Text>
            <Text style={styles.profileMemberSince}>Glowtics member since {data.user.memberSince}</Text>
            <TouchableOpacity style={styles.profileEditBtn} onPress={() => setEdit(true)}>
              <Text style={styles.profileEditBtnText}>Edit Name</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Skin & Hair profile cards */}
      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Skin & Hair Profile</Text>
        <View style={styles.profileIndicesGrid}>
          {[
            { l: "Skin Type", v: skinType },
            { l: "Hair Type", v: hairType },
            { l: "Primary Concern", v: primaryConcern },
            { l: "Goal", v: sa ? "Healthy glow" : "—" },
          ].map((x) => (
            <View key={x.l} style={styles.profileIndexItem}>
              <Text style={styles.profileIndexLabel}>{x.l}</Text>
              <View style={styles.profileIndexBadge}>
                <Text style={styles.profileIndexBadgeText}>{x.v}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Last Analysis Scores summary */}
      {sa && (
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Last Analysis</Text>
          <Text style={styles.lastAnalysisTime}>{fmtTime(data.analysisResults.lastAnalyzedAt)}</Text>
          <View style={styles.lastAnalysisScoresRow}>
            {[
              ["Glow", sa.glowScore],
              ["Skin", skinScoreDisplay],
              ["Hair", hairScoreDisplay],
            ].map(([l, v]) => (
              <View key={l as string} style={styles.lastScoreBlock}>
                <Text style={styles.lastScoreVal}>{v}</Text>
                <Text style={styles.lastScoreLabel}>{l}</Text>
              </View>
            ))}
          </View>
          <TouchableOpacity style={styles.btnSecondary} onPress={() => setTab("analyze")}>
            <Text style={styles.btnSecondaryText}>Re-analyze</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Lifestyle Snapshot */}
      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Lifestyle Snapshot</Text>
        {[
          { l: "Sleep", v: `${data.dailyLog.sleep}h` },
          { l: "Stress", v: `${data.dailyLog.stress}/5` },
          { l: "Water", v: `${data.dailyLog.water} cups` },
          { l: "Activity", v: `${data.logDays.length} days` },
        ].map((x) => (
          <View key={x.l} style={styles.lifestyleSnapRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.lifestyleSnapLabel}>{x.l}</Text>
              <Text style={styles.lifestyleSnapVal}>{x.v}</Text>
            </View>
            <Sparkline data={padded} />
          </View>
        ))}
      </View>


      {/* Achievements streak */}
      <View style={styles.card}>
        <View style={styles.streakHeading}>
          <View>
            <Text style={styles.sectionLabel}>Streak</Text>
            <View style={styles.streakCountRow}>
              <Flame size={20} color={C.amber} />
              <Text style={styles.streakCountVal}>{data.logDays.length}</Text>
              <Text style={styles.streakCountUnit}>days</Text>
            </View>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.badgeScroll}>
          {data.achievements.length === 0 && (
            <Text style={styles.loggedMealsEmpty}>Complete actions to unlock badges</Text>
          )}
          {data.achievements.map((a, i) => {
            const colors = [
              [C.teal, C.tealTint],
              [C.amber, C.amberTint],
              [C.green, C.greenTint],
            ][i % 3];
            return (
              <View key={i} style={[styles.badgePill, { backgroundColor: colors[1] }]}>
                <Text style={{ fontSize: 11, fontWeight: "600", color: colors[0] }}>{a}</Text>
              </View>
            );
          })}
        </ScrollView>
      </View>

      {/* Menu / Settings */}
      <View style={[styles.card, { padding: 4 }]}>
        {[
          { icon: Bell, l: "Notifications" },
          { icon: Clock, l: "Reminder Time" },
          { icon: Shield, l: "Privacy" },
          { icon: HelpCircle, l: "Help" },
        ].map((x) => {
          const Ic = x.icon;
          return (
            <View key={x.l} style={styles.settingsRow}>
              <Ic size={16} color={C.body} />
              <Text style={styles.settingsLabel}>{x.l}</Text>
              <ChevronRight size={14} color={C.muted} />
            </View>
          );
        })}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <LogOut size={16} color={C.coral} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}


// ---------- TAB BOTTOM BAR ----------
function BottomNav() {
  const { tab, setTab } = useApp();
  const tabs = [
    { id: "home", icon: HomeIcon, label: "Home" },
    { id: "analyze", icon: ScanLine, label: "Analyze" },
    { id: "reports", icon: BarChart2, label: "Reports" },
    { id: "nutrition", icon: LeafIcon, label: "Nutrition" },
    { id: "profile", icon: UserCircle, label: "Profile" },
  ];

  return (
    <View style={styles.bottomNavBg}>
      <View style={styles.bottomNavContainer}>
        {tabs.map((t) => {
          const act = tab === t.id;
          const Icon = t.icon;
          return (
            <TouchableOpacity
              key={t.id}
              style={[styles.bottomNavBtn, act && styles.bottomNavBtnAct]}
              onPress={() => setTab(t.id)}
            >
              <Icon size={20} color={act ? C.teal : C.muted} />
              <Text style={[styles.bottomNavLabel, { color: act ? C.teal : C.muted }]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ---------- Unified Main View Controller ----------
function MainShell() {
  const { data, tab, isOnboarded, setIsOnboarded, isAuthenticated } = useApp();

  if (!isOnboarded) {
    return <OnboardingScreen onComplete={() => setIsOnboarded(true)} />;
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  const renderActiveTab = () => {
    switch (tab) {
      case "home":
        return <HomeTab />;
      case "analyze":
        return <AnalyzeTab />;
      case "reports":
        return <ReportsTab />;
      case "nutrition":
        return <NutritionTab />;
      case "profile":
        return <ProfileTab />;
      default:
        return <HomeTab />;
    }
  };

  return (
    <SafeAreaView style={styles.mainShellSafe}>
      <View style={styles.mainShellContent}>{renderActiveTab()}</View>
      <BottomNav />
    </SafeAreaView>
  );
}

export default function GlowticsMobile() {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
}

// ---------- STYLE SHEET ----------
const styles = StyleSheet.create({
  mainShellSafe: {
    flex: 1,
    backgroundColor: "#F8F8F6",
  },
  brandingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    marginBottom: 8,
  },
  brandingText: {
    fontSize: 22,
    fontWeight: "800",
    color: C.dark,
    letterSpacing: -0.5,
  },
  premiumHeroCard: {
    backgroundColor: "#FFFFFF", // Premium light themed background
    borderColor: "rgba(28, 27, 25, 0.06)",
    borderWidth: 1,
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
    shadowColor: C.dark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 3,
  },
  premiumHeroOrbBig: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: 120,
    opacity: 0.85,
  },
  premiumHeroOrbSmall: {
    position: "absolute",
    width: 175,
    height: 175,
    borderRadius: 87.5,
    opacity: 0.85,
  },
  premiumRingValuePill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: "#F4F3EE", // Translucent light style
    borderColor: "rgba(28, 27, 25, 0.06)",
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  premiumRingValueText: {
    fontSize: 12,
    color: C.body, // dark text for light mode compatibility
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  premiumEmptyIconBg: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "rgba(26, 158, 143, 0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderColor: "rgba(26, 158, 143, 0.15)",
    borderWidth: 1.5,
  },
  premiumEmptyTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: C.dark, // clean dark title
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  premiumEmptySub: {
    fontSize: 13,
    color: C.muted, // muted description
    textAlign: "center",
    marginBottom: 24,
    maxWidth: 260,
    lineHeight: 18,
  },
  premiumEmptyBtn: {
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 14,
    backgroundColor: C.teal,
    shadowColor: C.teal,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  premiumEmptyBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  insightsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 24,
  },
  insightGridCard: {
    width: "48%", // perfect two side-by-side with 12px gap
    padding: 16,
    marginBottom: 0,
    borderRadius: 16,
  },
  mainShellContent: {
    flex: 1,
  },
  tabContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 110, // accounts for the BottomNav height
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: C.surface,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: C.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: C.muted,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },

  // Onboarding styles
  onboardContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#F8F8F6",
  },
  onboardCard: {
    width: "100%",
    maxWidth: 380,
    alignItems: "center",
    padding: 24,
  },
  onboardIconBg: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: C.tealTint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  onboardTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: C.dark,
    marginBottom: 6,
  },
  onboardSub: {
    fontSize: 14,
    color: C.muted,
    marginBottom: 28,
  },
  onboardInputLabel: {
    alignSelf: "flex-start",
    fontSize: 10,
    fontWeight: "600",
    color: C.muted,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
  },
  onboardInput: {
    width: "100%",
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    fontSize: 15,
    marginBottom: 20,
    color: C.dark,
    backgroundColor: C.surface,
  },

  // Bottom Navigation styling
  bottomNavBg: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: C.surface,
    borderTopWidth: 1,
    borderTopColor: "rgba(0, 0, 0, 0.06)",
    paddingBottom: Platform.OS === "ios" ? 18 : 8,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 50,
  },
  bottomNavContainer: {
    flexDirection: "row",
    maxWidth: 430,
    width: "100%",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 8,
  },
  bottomNavBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 4,
  },
  bottomNavBtnAct: {
    backgroundColor: C.tealTint,
  },
  bottomNavLabel: {
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 0.2,
  },

  // Top header layout
  topHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
    marginTop: 12,
  },
  greetingText: {
    fontSize: 20,
    color: C.muted,
    fontWeight: "500",
  },
  userNameTextInline: {
    fontSize: 22,
    fontWeight: "700",
    color: C.dark,
  },
  userNameText: {
    fontSize: 26,
    fontWeight: "700",
    color: C.dark,
    lineHeight: 30,
  },
  subGreetingText: {
    color: C.muted,
    fontSize: 12,
    marginTop: 6,
    maxWidth: 240,
  },
  avatarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: C.surface,
    borderColor: C.border,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.tealTint,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: C.teal,
    fontSize: 13,
    fontWeight: "600",
  },

  // Home Screen Cards
  ringCard: {
    alignItems: "center",
  },
  ringValuesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
    marginTop: 16,
  },
  ringValuePill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: C.tint,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  colorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  ringValueText: {
    fontSize: 12,
    color: C.body,
    fontWeight: "500",
  },
  emptyCard: {
    alignItems: "center",
    padding: 28,
  },
  emptyCardIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: C.tealTint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: C.dark,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 12,
    color: C.muted,
    textAlign: "center",
    marginBottom: 16,
    maxWidth: 240,
  },
  emptyBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: C.teal,
  },
  emptyBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },

  // Insights scrolling row
  insightsScroll: {
    marginBottom: 20,
    marginLeft: -20,
    paddingLeft: 20,
  },
  insightCard: {
    width: 150,
    marginRight: 12,
    padding: 16,
  },
  insightTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  colorDotSmall: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  insightVal: {
    fontSize: 18,
    fontWeight: "700",
    color: C.dark,
  },
  insightTitle: {
    fontSize: 11,
    color: C.muted,
    marginTop: 2,
  },
  insightEmptyCard: {
    width: Dimensions.get("window").width - 40,
    marginRight: 20,
    alignItems: "center",
    gap: 6,
    borderStyle: "dashed",
  },
  insightEmptyText: {
    fontSize: 11,
    color: C.muted,
    textAlign: "center",
  },

  // Routine Reminder
  routineBanner: {
    backgroundColor: C.tealTint,
    borderLeftWidth: 3,
    borderLeftColor: C.teal,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  routineTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
    marginBottom: 2,
  },
  routineText: {
    fontSize: 12,
    color: C.body,
    maxWidth: 200,
  },
  routineBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: C.teal,
  },
  routineBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },

  // Log rows
  emptyLogsText: {
    padding: 16,
    fontSize: 13,
    color: C.muted,
    textAlign: "center",
  },
  logRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderColor: C.border,
  },
  logIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.tealTint,
    alignItems: "center",
    justifyContent: "center",
  },
  logText: {
    flex: 1,
    fontSize: 13,
    color: C.body,
    fontWeight: "500",
  },
  logTime: {
    fontSize: 11,
    color: C.muted,
  },

  // Analyze Tab Panel Selector
  screenTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: C.dark,
    marginBottom: 6,
  },
  screenSubtitle: {
    fontSize: 13,
    color: C.muted,
    marginBottom: 20,
  },
  typeSelectorRow: {
    flexDirection: "row",
    backgroundColor: C.tint,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  typeSelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  typeSelBtnAct: {
    backgroundColor: C.teal,
  },
  typeSelBtnInact: {
    backgroundColor: "transparent",
  },
  typeSelText: {
    fontSize: 13,
    fontWeight: "600",
  },
  typeSelTextAct: {
    color: "#FFFFFF",
  },
  typeSelTextInact: {
    color: C.muted,
  },

  // Upload Zone
  uploadHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  uploadLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: C.muted,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  clearBtn: {
    backgroundColor: C.coralTint,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(217, 95, 95, 0.15)",
  },
  clearBtnText: {
    fontSize: 11,
    color: C.coral,
    fontWeight: "700",
  },
  requiredBadge: {
    backgroundColor: C.coralTint,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  requiredText: {
    fontSize: 10,
    fontWeight: "600",
    color: C.coral,
  },
  uploadBox: {
    width: "100%",
    height: 220,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  uploadBoxEmpty: {
    borderWidth: 2,
    borderColor: "rgba(239, 68, 68, 0.3)",
    borderStyle: "dashed",
    backgroundColor: "rgba(239, 68, 68, 0.01)",
  },
  uploadBoxActive: {
    borderWidth: 2,
    borderColor: C.teal,
    borderStyle: "dashed",
    backgroundColor: "#11100F", // Premium dark backdrop to isolate portrait frame details
    height: 480, // generous vertical height to render full portrait selfies/faces cleanly
  },
  uploadBoxPdfActive: {
    borderWidth: 2,
    borderColor: C.green,
    borderStyle: "dashed",
    backgroundColor: "rgba(43, 173, 106, 0.04)", // Very light green tint, stays light
    height: 160,
  },
  uploadBoxImg: {
    width: "100%",
    height: "100%",
    resizeMode: "contain", // fully preserves full face/scalp without cropping a single pixel
  },
  uploadBoxText: {
    fontSize: 12,
    color: C.body,
    fontWeight: "500",
  },
  cameraBtn: {
    width: "100%",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.teal,
    backgroundColor: C.tealTint,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  cameraBtnText: {
    color: C.teal,
    fontSize: 12,
    fontWeight: "600",
  },

  // Edit Diagnostic Answers Button style
  editAnswersBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(26, 158, 143, 0.2)",
    backgroundColor: C.tealTint,
    marginTop: 10,
  },
  editAnswersBtnText: {
    fontSize: 12,
    color: C.teal,
    fontWeight: "700",
  },

  // Full Screen Diagnostics Modal styles
  modalOverlayContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  modalPopupCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(28, 27, 25, 0.05)",
    backgroundColor: "#FFFFFF",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: C.dark,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(28, 27, 25, 0.05)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalScroll: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  modalSubtitle: {
    fontSize: 13,
    color: C.muted,
    lineHeight: 18,
    marginBottom: 14,
  },

  // Questionnaire Cards
  qBlockCard: {
    padding: 18,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 0,
  },
  qBlockUnanswered: {
    backgroundColor: "#FFFFFF",
    borderWidth: 0,
  },
  qBlockHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  qBlockQuestion: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
    flex: 1,
  },
  qRequiredSubtitle: {
    fontSize: 11,
    color: C.coral,
    fontWeight: "600",
    marginTop: -8,
    marginBottom: 14,
  },
  qBlockOptions: {
    flexDirection: "column",
    gap: 0,
  },
  qOptionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(28,27,25,0.06)",
  },
  qOptionPhoto: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    backgroundColor: "#F4F3EE",
  },
  qOptionLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: C.dark,
  },
  qRadioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#CCCCCC",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  qRadioOuterActive: {
    borderColor: C.teal,
    backgroundColor: C.teal,
  },
  qRadioInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },

  // Stepper Styles
  stepperRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    position: "relative",
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  stepperTrackContainer: {
    position: "absolute",
    top: 15,
    left: 28,
    right: 28,
    height: 2,
    backgroundColor: "#EFECE6",
    zIndex: 1,
    overflow: "hidden",
  },
  stepperLineFill: {
    height: "100%",
    backgroundColor: C.teal,
  },
  stepperStep: {
    alignItems: "center",
    flex: 1,
    zIndex: 2,
  },
  stepperDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EFECE6",
    borderWidth: 1.5,
    borderColor: "#EFECE6",
  },
  stepperDotActive: {
    backgroundColor: C.teal,
    borderColor: C.teal,
  },
  stepperDotInactive: {
    backgroundColor: "#EFECE6",
    borderColor: "#EFECE6",
  },
  stepperDotText: {
    fontSize: 11,
    fontWeight: "700",
  },
  stepperDotTextActive: {
    color: "#FFFFFF",
  },
  stepperDotTextInactive: {
    color: C.muted,
  },
  stepperLabel: {
    fontSize: 9,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 6,
    maxWidth: 90,
  },
  stepperLabelActive: {
    color: C.teal,
  },
  stepperLabelInactive: {
    color: C.muted,
  },
  backBtn: {
    alignSelf: "flex-start",
    marginBottom: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  backBtnText: {
    color: C.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  summaryChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
    marginVertical: 16,
    paddingHorizontal: 12,
  },
  summaryChip: {
    backgroundColor: C.tealTint,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  summaryChipText: {
    color: C.teal,
    fontSize: 12,
    fontWeight: "600",
  },

  // Blood Analysis Guides
  bloodGuideCard: {
    backgroundColor: C.greenTint,
    borderColor: C.green + "33",
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  bloodGuideHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  bloodGuideTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: C.green,
  },
  bloodGuideList: {
    gap: 4,
    paddingLeft: 12,
  },
  bloodGuideItem: {
    fontSize: 12,
    color: C.body,
    fontWeight: "500",
  },
  bloodFocusTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
    marginBottom: 10,
  },
  bloodFocusToggleRow: {
    flexDirection: "row",
    backgroundColor: C.tint,
    borderRadius: 10,
    padding: 3,
  },
  bloodFocusBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  bloodFocusBtnSel: {
    backgroundColor: C.teal,
  },
  bloodFocusBtnUnsel: {
    backgroundColor: "transparent",
  },
  bloodFocusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  bloodFocusTextSel: {
    color: "#FFFFFF",
  },
  bloodFocusTextUnsel: {
    color: C.muted,
  },

  // Sliders and logs
  sliderRow: {
    marginBottom: 16,
  },
  sliderLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
    alignItems: "center",
  },
  sliderLabel: {
    fontSize: 13,
    color: C.body,
    fontWeight: "500",
  },
  sliderBadge: {
    paddingVertical: 2,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: C.tealTint,
  },
  sliderBadgeText: {
    color: C.teal,
    fontSize: 11,
    fontWeight: "600",
  },
  counterBtnRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: C.tint,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  countBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  stressRow: {
    marginBottom: 16,
  },
  stressLabel: {
    fontSize: 13,
    color: C.body,
    fontWeight: "500",
    marginBottom: 8,
  },
  stressPointsRow: {
    flexDirection: "row",
    gap: 8,
  },
  stressPointCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  waterRow: {
    marginBottom: 16,
  },
  waterLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  waterLabel: {
    fontSize: 13,
    color: C.body,
    fontWeight: "500",
  },
  waterCounter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  waterCounterVal: {
    fontSize: 14,
    fontWeight: "600",
    minWidth: 20,
    textAlign: "center",
  },
  glassesRow: {
    flexDirection: "row",
    gap: 4,
  },

  // Daily product logger
  logProductContainer: {
    marginBottom: 12,
    backgroundColor: C.bg,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    gap: 8,
  },
  logProductHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logProductLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
  },
  productLogBtn: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  productLogBtnSel: {
    backgroundColor: C.teal,
  },
  productLogBtnUnsel: {
    backgroundColor: C.tint,
  },
  productLogBtnText: {
    fontSize: 11,
    fontWeight: "600",
  },
  productLogBtnTextSel: {
    color: "#FFFFFF",
  },
  productLogBtnTextUnsel: {
    color: C.muted,
  },
  brandInput: {
    width: "100%",
    padding: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    fontSize: 12,
    color: C.dark,
    backgroundColor: C.surface,
  },

  // Action Buttons
  btnPrimary: {
    width: "100%",
    padding: 16,
    borderRadius: 12,
    backgroundColor: C.teal,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  btnPrimaryText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  btnDisabled: {
    backgroundColor: C.tint,
  },
  btnSecondary: {
    width: "100%",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.teal,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  btnSecondaryText: {
    color: C.teal,
    fontSize: 12,
    fontWeight: "600",
  },

  // Premium AI Scan Progress Modal styles
  scanModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)", // premium dark translucent backdrop
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  scanModalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: C.dark,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  radarContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: C.tealTint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    position: "relative",
  },
  radarPulseOuter: {
    position: "absolute",
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1.5,
    borderColor: "rgba(26, 158, 143, 0.12)",
  },
  radarPulseInner: {
    position: "absolute",
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 1.5,
    borderColor: "rgba(26, 158, 143, 0.2)",
  },
  radarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: C.teal,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  scanModalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: C.dark,
    marginBottom: 6,
    textAlign: "center",
  },
  scanModalSubtitle: {
    fontSize: 12,
    color: C.muted,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  scanStepsList: {
    width: "100%",
    gap: 16,
  },
  scanStepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  scanStepIconContainer: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  scanStepPendingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(28, 27, 25, 0.15)",
  },
  scanStepTextContainer: {
    flex: 1,
  },
  scanStepTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: C.muted,
  },
  scanStepTitleActive: {
    color: C.teal,
    fontWeight: "700",
  },
  scanStepTitleDone: {
    color: C.body,
    fontWeight: "600",
    textDecorationLine: "line-through",
    textDecorationStyle: "solid",
    opacity: 0.7,
  },
  scanStepSubtitle: {
    fontSize: 10,
    color: C.muted,
    marginTop: 2,
  },

  // Diagnostic Results advice
  rootCauseBanner: {
    backgroundColor: C.amberTint,
    borderLeftWidth: 3,
    borderLeftColor: C.amber,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: "row",
    gap: 12,
  },
  rootCauseLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: C.muted,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  rootCauseText: {
    fontSize: 13,
    color: C.body,
    fontWeight: "500",
  },
  adviceCard: {
    padding: 16,
    marginBottom: 12,
  },
  adviceHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  adviceIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.tealTint,
    alignItems: "center",
    justifyContent: "center",
  },
  adviceHeadline: {
    fontSize: 14,
    fontWeight: "600",
    color: C.dark,
    flex: 1,
  },
  adviceText: {
    fontSize: 13,
    color: C.body,
    lineHeight: 18,
    marginBottom: 8,
  },
  adviceLearnMore: {
    fontSize: 12,
    color: C.teal,
    fontWeight: "600",
  },

  // ── New Results Page Styles ──
  resultSectionHeading: {
    fontSize: 13,
    fontWeight: "700",
    color: C.muted,
    letterSpacing: 0.8,
    textTransform: "uppercase" as const,
    marginTop: 24,
    marginBottom: 12,
  },
  resultScoreSection: {
    flexDirection: "row" as const,
    alignItems: "center",
    backgroundColor: C.tint,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  resultScoreSideStats: {
    flex: 1,
    gap: 10,
  },
  sideStatItem: {
    gap: 4,
  },
  sideStatLabelRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
  },
  sideStatLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: C.body,
  },
  sideStatValue: {
    fontSize: 12,
    fontWeight: "700",
  },
  sideStatBarBg: {
    height: 5,
    backgroundColor: C.border,
    borderRadius: 999,
    overflow: "hidden" as const,
  },
  sideStatBarFill: {
    height: "100%",
    borderRadius: 999,
  },
  adviceTimeline: {
    gap: 0,
    marginBottom: 4,
  },
  adviceTimelineItem: {
    flexDirection: "row" as const,
    marginBottom: 12,
    borderRadius: 14,
    overflow: "hidden" as const,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  adviceTimelineAccent: {
    width: 4,
  },
  adviceTimelineContent: {
    flex: 1,
    padding: 14,
  },
  adviceTimelineHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    marginBottom: 6,
  },
  adviceTimelineIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  adviceTimelineTag: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  adviceTimelineHeadline: {
    fontSize: 14,
    fontWeight: "700",
    color: C.dark,
    marginBottom: 6,
    lineHeight: 20,
  },
  adviceTimelineBody: {
    fontSize: 13,
    color: C.body,
    lineHeight: 19,
  },
  triggersSection: {
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    gap: 14,
    marginBottom: 4,
  },
  triggerRow: {
    gap: 6,
  },
  triggerBarBg: {
    height: 6,
    backgroundColor: C.tint,
    borderRadius: 999,
    overflow: "hidden" as const,
  },
  triggerBarFill: {
    height: "100%",
    borderRadius: 999,
  },
  ingredientsBlock: {
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 4,
  },
  ingredientBlockSection: {},
  ingredientBlockHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    marginBottom: 10,
  },
  ingredientBlockTitle: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  nutrientSection: {
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    gap: 12,
    marginBottom: 4,
  },
  nutrientRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },
  nutrientLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: C.body,
    width: 76,
  },
  nutrientBarBg: {
    flex: 1,
    height: 7,
    backgroundColor: C.tint,
    borderRadius: 999,
    overflow: "hidden" as const,
  },
  nutrientBarFill: {
    height: "100%",
    borderRadius: 999,
  },
  nutrientVal: {
    fontSize: 11,
    fontWeight: "700",
    width: 34,
    textAlign: "right" as const,
  },
  foodsGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 10,
    marginBottom: 4,
  },
  foodItem: {
    width: "30%",
    alignItems: "center" as const,
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: C.border,
    gap: 6,
  },
  foodIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.greenTint,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  foodName: {
    fontSize: 11,
    fontWeight: "700",
    color: C.dark,
    textAlign: "center" as const,
  },
  foodBenefit: {
    fontSize: 9,
    color: C.muted,
    textAlign: "center" as const,
    lineHeight: 13,
  },
  routineReminderCard: {
    backgroundColor: C.tealTint,
    borderRadius: 12,
    padding: 14,
    flexDirection: "row" as const,
    gap: 10,
    marginTop: 16,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: C.teal,
  },
  routineReminderLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: C.teal,
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  routineReminderText: {
    fontSize: 12,
    color: C.body,
    lineHeight: 17,
  },

  ingredientsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 16,
  },
  ingredientPillTeal: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: C.tealTint,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ingredientTextTeal: {
    color: C.teal,
    fontSize: 12,
    fontWeight: "600",
  },
  ingredientPillCoral: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: C.coralTint,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ingredientTextCoral: {
    color: C.coral,
    fontSize: 12,
    fontWeight: "600",
  },
  dailyTipCard: {
    backgroundColor: C.tealTint,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  dailyTipLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: C.teal,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  dailyTipText: {
    fontSize: 13,
    color: C.body,
    lineHeight: 18,
  },

  // Error cards
  errCard: {
    alignItems: "center",
    padding: 16,
  },
  errText: {
    fontSize: 13,
    color: C.body,
    marginBottom: 10,
    textAlign: "center",
  },
  retryBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: C.teal,
  },
  retryBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },

  // Remaining Warnings Box
  warningCard: {
    backgroundColor: "rgba(239, 68, 68, 0.02)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.2)",
    borderStyle: "dashed",
  },
  warningHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  warningTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: C.coral,
  },
  warningList: {
    paddingLeft: 12,
    gap: 4,
  },
  warningItem: {
    fontSize: 12,
    color: C.body,
    fontWeight: "500",
  },

  // Product cards in Suggested recommendations list
  productCard: {
    flexDirection: "row",
    padding: 0,
    overflow: "hidden",
  },
  productImgContainer: {
    width: 110,
    height: 140,
    backgroundColor: "#F8F8F6",
    borderRightWidth: 1,
    borderRightColor: C.border,
  },
  productImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  productInfo: {
    flex: 1,
    padding: 12,
    justifyContent: "space-between",
  },
  productMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  productCategory: {
    fontSize: 9,
    fontWeight: "700",
    color: C.teal,
    letterSpacing: 0.6,
  },
  storeBadge: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    borderWidth: 1,
  },
  productName: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
    marginVertical: 2,
  },
  productWhy: {
    fontSize: 11,
    color: C.body,
    backgroundColor: C.tealTint,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    lineHeight: 14,
    borderLeftWidth: 2.5,
    borderLeftColor: C.teal,
    marginBottom: 8,
  },
  productPriceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  productPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: C.dark,
  },
  buyBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  buyBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },

  // Reports Tab custom filter pills
  filterPillsRow: {
    flexDirection: "row",
    backgroundColor: C.tint,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  filterBtnAct: {
    backgroundColor: C.teal,
  },
  filterBtnInact: {
    backgroundColor: "transparent",
  },
  filterBtnText: {
    fontSize: 12,
    fontWeight: "600",
  },
  filterBtnTextAct: {
    color: "#FFFFFF",
  },
  filterBtnTextInact: {
    color: C.muted,
  },
  chartTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  chartTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: C.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  chartTrendText: {
    fontSize: 12,
    fontWeight: "600",
    color: C.green,
  },
  chartDaysRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    paddingHorizontal: 12,
  },
  chartDayText: {
    fontSize: 10,
    color: C.muted,
    fontWeight: "500",
  },

  // Reports tab grid
  reportsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  gridCard: {
    width: (Dimensions.get("window").width - 50) / 2,
    marginBottom: 0,
    padding: 14,
  },
  gridCardLabel: {
    fontSize: 11,
    color: C.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  gridCardValRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginTop: 8,
  },
  gridCardVal: {
    fontSize: 22,
    fontWeight: "700",
    color: C.dark,
  },
  gridCardChange: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 2,
  },
  gridCardProgressBg: {
    height: 6,
    borderRadius: 999,
    backgroundColor: "rgba(28, 27, 25, 0.05)",
    marginTop: 10,
    overflow: "hidden",
  },
  gridCardProgressFill: {
    height: "100%",
    borderRadius: 999,
  },

  // Trigger metrics
  triggerLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  triggerLabel: {
    fontSize: 12,
    color: C.body,
    fontWeight: "500",
  },
  triggerPct: {
    fontSize: 12,
    fontWeight: "600",
  },
  triggerProgressBg: {
    height: 6,
    backgroundColor: C.tint,
    borderRadius: 999,
    overflow: "hidden",
  },
  triggerProgressFill: {
    height: "100%",
    borderRadius: 999,
  },

  // Product rating effectiveness card
  productLogCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    marginBottom: 0,
  },
  productLogCardName: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
  },
  productLogCategoryPill: {
    alignSelf: "flex-start",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: C.tealTint,
    marginTop: 4,
  },
  productLogCategoryText: {
    fontSize: 10,
    color: C.teal,
    fontWeight: "600",
  },
  productLogStars: {
    flexDirection: "row",
    gap: 2,
  },
  addProductTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: C.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  formInput: {
    width: "100%",
    padding: 10,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    fontSize: 12,
    color: C.dark,
    backgroundColor: C.bg,
  },

  // Nutrition Tab micronutrient progress row
  nutGoalContainer: {
    paddingVertical: 12,
    borderColor: C.border,
  },
  nutGoalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  nutGoalName: {
    flex: 1,
    fontSize: 13,
    color: C.body,
    fontWeight: "500",
  },
  nutGoalVal: {
    fontSize: 11,
    color: C.muted,
    fontWeight: "500",
  },
  nutGoalProgressBg: {
    height: 5,
    backgroundColor: C.tint,
    borderRadius: 999,
    marginTop: 8,
    overflow: "hidden",
  },
  nutGoalProgressFill: {
    height: "100%",
    backgroundColor: C.teal,
    borderRadius: 999,
  },
  nutGoalSourceText: {
    fontSize: 11,
    color: C.muted,
    marginTop: 8,
  },

  // Recommended Foods scroll
  foodsScroll: {
    marginBottom: 20,
    marginLeft: -20,
    paddingLeft: 20,
  },
  foodCard: {
    width: 140,
    marginRight: 10,
    padding: 14,
    marginBottom: 8,
  },
  foodCardIcon: {
    marginBottom: 8,
  },
  foodCardName: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
    marginBottom: 4,
  },
  foodCardBenefit: {
    alignSelf: "flex-start",
    backgroundColor: C.tealTint,
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  foodCardBenefitText: {
    fontSize: 10,
    color: C.teal,
    fontWeight: "500",
  },

  // Meal Logs
  mealLogCard: {
    padding: 14,
    marginBottom: 10,
  },
  mealLogHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  mealLogTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
  },
  addMealBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: C.tealTint,
    alignItems: "center",
    justifyContent: "center",
  },
  loggedMealsPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  loggedMealsEmpty: {
    fontSize: 12,
    color: C.muted,
  },
  loggedMealPill: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: C.tint,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  loggedMealText: {
    fontSize: 11,
    color: C.body,
    fontWeight: "500",
  },
  mealInput: {
    width: "100%",
    marginTop: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    fontSize: 12,
    color: C.dark,
  },

  // Radar deficiency chart legend
  radarLegendRow: {
    flexDirection: "row",
    gap: 16,
    justifyContent: "center",
    marginTop: 4,
  },
  radarLegendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendBox: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  radarLegendText: {
    fontSize: 11,
    color: C.muted,
    fontWeight: "500",
  },

  // AI Nutrition insights
  nutInsightsCard: {
    marginTop: 16,
  },
  nutInsightText: {
    fontSize: 13,
    color: C.body,
    lineHeight: 18,
    marginBottom: 12,
  },
  macroRow: {
    marginBottom: 8,
  },
  macroLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 3,
  },
  macroName: {
    fontSize: 10,
    fontWeight: "600",
    color: C.body,
  },
  macroPct: {
    fontSize: 11,
    fontWeight: "700",
  },
  macroBarBg: {
    height: 5,
    backgroundColor: C.tint,
    borderRadius: 999,
    overflow: "hidden",
  },
  macroBarFill: {
    height: "100%",
    borderRadius: 999,
  },
  suggestionRow: {
    flexDirection: "row" as const,
    gap: 8,
    marginBottom: 6,
  },
  suggestionText: {
    fontSize: 12,
    color: C.body,
    flex: 1,
    lineHeight: 16,
  },

  // Nutrition foods grid
  nutFoodsGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 10,
    marginBottom: 8,
  },
  nutFoodGridItem: {
    width: "30%" as any,
    alignItems: "center" as const,
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: C.border,
    gap: 6,
  },
  nutFoodIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.greenTint,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  nutFoodName: {
    fontSize: 11,
    fontWeight: "700",
    color: C.dark,
    textAlign: "center" as const,
  },
  nutFoodBenefit: {
    fontSize: 9,
    color: C.muted,
    textAlign: "center" as const,
    lineHeight: 13,
  },

  // Nutrition Insights Modal
  nutModalOverlay: {
    flex: 1,
    justifyContent: "flex-end" as const,
  },
  nutModalCard: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 36,
    maxHeight: "85%" as any,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 12,
  },
  nutModalHeader: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "flex-start" as const,
    marginBottom: 20,
  },
  nutModalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: C.dark,
  },
  nutModalSubtitle: {
    fontSize: 12,
    color: C.muted,
    marginTop: 2,
  },
  nutModalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.tint,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  nutInsightFeedbackCard: {
    flexDirection: "row" as const,
    gap: 10,
    backgroundColor: C.tealTint,
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
    alignItems: "flex-start" as const,
  },
  nutInsightFeedbackText: {
    flex: 1,
    fontSize: 13,
    color: C.body,
    lineHeight: 19,
  },
  nutModalSectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: C.muted,
    letterSpacing: 0.8,
    textTransform: "uppercase" as const,
    marginBottom: 14,
  },
  nutMacroGrid: {
    flexDirection: "row" as const,
    justifyContent: "space-around" as const,
    marginBottom: 20,
  },
  nutMacroItem: {
    alignItems: "center" as const,
    gap: 8,
  },
  nutMacroCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: "#FFFFFF",
  },
  nutMacroPct: {
    fontSize: 18,
    fontWeight: "700",
  },
  nutMacroLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: C.body,
  },
  nutSuggestionRow: {
    flexDirection: "row" as const,
    gap: 12,
    alignItems: "flex-start" as const,
    backgroundColor: C.tint,
    borderRadius: 12,
    padding: 12,
  },
  nutSuggestionNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.teal,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    flexShrink: 0,
  },
  nutSuggestionNumText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  nutSuggestionText: {
    flex: 1,
    fontSize: 13,
    color: C.body,
    lineHeight: 19,
  },

  // Profile Tab Top
  profileTopBanner: {
    alignItems: "center",
    marginBottom: 20,
    marginTop: 12,
  },
  profileAvatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: C.tealTint,
    borderColor: C.teal,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  profileAvatarText: {
    fontSize: 26,
    fontWeight: "700",
    color: C.teal,
  },
  profileName: {
    fontSize: 20,
    fontWeight: "700",
    color: C.dark,
  },
  profileMemberSince: {
    fontSize: 12,
    color: C.muted,
    marginTop: 2,
  },
  profileEditBtn: {
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.teal,
    backgroundColor: "transparent",
  },
  profileEditBtnText: {
    color: C.teal,
    fontSize: 11,
    fontWeight: "600",
  },
  profileEditRow: {
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  profileEditInput: {
    padding: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    fontSize: 14,
    textAlign: "center",
    color: C.dark,
    backgroundColor: C.surface,
    width: 140,
  },
  profileSaveBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: C.teal,
  },
  profileSaveBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },

  // Profile indices
  profileIndicesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between",
  },
  profileIndexItem: {
    width: "46%",
    marginBottom: 8,
  },
  profileIndexLabel: {
    fontSize: 10,
    color: C.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  profileIndexBadge: {
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: C.tealTint,
  },
  profileIndexBadgeText: {
    color: C.teal,
    fontSize: 11,
    fontWeight: "600",
  },

  // Last Analysis Block
  lastAnalysisTime: {
    fontSize: 12,
    color: C.muted,
    marginBottom: 10,
  },
  lastAnalysisScoresRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  lastScoreBlock: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    backgroundColor: C.tint,
    alignItems: "center",
  },
  lastScoreVal: {
    fontSize: 16,
    fontWeight: "700",
    color: C.dark,
  },
  lastScoreLabel: {
    fontSize: 10,
    color: C.muted,
  },

  // Lifestyle snapshot list
  lifestyleSnapRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  lifestyleSnapLabel: {
    fontSize: 12,
    color: C.muted,
  },
  lifestyleSnapVal: {
    fontSize: 14,
    fontWeight: "600",
    color: C.dark,
  },

  // Current logged products inventory
  currentProdRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  currentProdName: {
    flex: 1,
    fontSize: 13,
    color: C.body,
    fontWeight: "500",
  },
  currentProdAddRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 10,
  },
  currentProdInput: {
    flex: 1,
    padding: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    fontSize: 12,
    color: C.dark,
    backgroundColor: C.bg,
  },
  currentProdAddBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.teal,
    justifyContent: "center",
  },
  currentProdAddBtnText: {
    color: C.teal,
    fontSize: 12,
    fontWeight: "600",
  },

  // Streak section
  streakHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  streakCountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  streakCountVal: {
    fontSize: 22,
    fontWeight: "700",
    color: C.dark,
  },
  streakCountUnit: {
    fontSize: 12,
    color: C.muted,
    fontWeight: "400",
  },
  badgeScroll: {
    flexDirection: "row",
  },
  badgePill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    marginRight: 8,
  },

  // Settings
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  settingsLabel: {
    flex: 1,
    fontSize: 13,
    color: C.body,
    fontWeight: "500",
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    width: "100%",
  },
  logoutText: {
    fontSize: 13,
    fontWeight: "600",
    color: C.coral,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "700",
    color: C.muted,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  instructionCard: {
    padding: 16,
    marginTop: 12,
    marginBottom: 16,
    borderColor: "rgba(28,27,25,0.06)",
    borderWidth: 1,
    backgroundColor: "#FAF9F6",
  },
  instructionHeaderRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    marginBottom: 8,
  },
  instructionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.tealTint,
    alignItems: "center",
    justifyContent: "center",
  },
  instructionHeadline: {
    fontSize: 14,
    fontWeight: "700",
    color: C.dark,
  },
  instructionSubtitle: {
    fontSize: 11,
    color: C.muted,
    marginTop: 2,
  },
  instructionList: {
    gap: 8,
    marginTop: 4,
  },
  instructionItemRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  instructionItemText: {
    flex: 1,
    fontSize: 12,
    color: C.body,
    lineHeight: 16,
    fontWeight: "500",
  },
});
