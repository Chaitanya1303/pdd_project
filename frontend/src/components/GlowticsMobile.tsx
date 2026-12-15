import React, { useState } from "react";
import {
  Image as RNImage,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  BarChart2,
  FlaskConical,
  Home as HomeIcon,
  Layers,
  Leaf,
  MessageSquare,
  ScanLine,
  Sparkles,
  UserCircle,
} from "lucide-react-native";
import logoGlow from "../../assets/images/logo-glow.png";
import { AppProvider, useApp } from "../context/AppContext";
import { C, Fonts, Radius } from "../theme/tokens";
import { AuthScreen } from "./AuthScreen";
import { OnboardingScreen } from "./OnboardingScreen";
import { AnalyzeTab, type AnalyzeSection } from "./tabs/AnalyzeTab";
import { HomeTab } from "./tabs/HomeTab";
import { NutritionTab } from "./tabs/NutritionTab";
import { ProfileTab } from "./tabs/ProfileTab";
import { ReportsTab } from "./tabs/ReportsTab";

const MOBILE_TABS = [
  { id: "home", label: "Home", Icon: HomeIcon },
  { id: "analyze", label: "Intelligence", Icon: ScanLine },
  { id: "reports", label: "Reports", Icon: BarChart2 },
  { id: "nutrition", label: "Nutrition", Icon: Leaf },
  { id: "profile", label: "Profile", Icon: UserCircle },
] as const;

type SidebarGroup = {
  title: string;
  items: Array<{
    key: string;
    label: string;
    tab: string;
    section?: AnalyzeSection;
    Icon: React.ComponentType<{ size?: number; color?: string }>;
  }>;
};

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    title: "OVERVIEW",
    items: [{ key: "home", label: "Dashboard", tab: "home", Icon: HomeIcon }],
  },
  {
    title: "INTELLIGENCE",
    items: [
      { key: "skin", label: "Skin Intelligence", tab: "analyze", section: "skin", Icon: Sparkles },
      { key: "hair", label: "Hair Intelligence", tab: "analyze", section: "hair", Icon: ScanLine },
      { key: "gaps", label: "Gap Analyzer", tab: "analyze", section: "gaps", Icon: Layers },
      {
        key: "assistant",
        label: "AI Assistant",
        tab: "analyze",
        section: "assistant",
        Icon: MessageSquare,
      },
      { key: "lab", label: "Blood Reports", tab: "analyze", section: "lab", Icon: FlaskConical },
    ],
  },
  {
    title: "RECORDS & CARE",
    items: [
      { key: "reports", label: "History & Reports", tab: "reports", Icon: BarChart2 },
      { key: "nutrition", label: "Nutrition", tab: "nutrition", Icon: Leaf },
      { key: "profile", label: "Profile & Settings", tab: "profile", Icon: UserCircle },
    ],
  },
];

function DesktopSidebar({
  activeSection,
  onNavigate,
}: {
  activeSection: AnalyzeSection;
  onNavigate: (tab: string, section?: AnalyzeSection) => void;
}) {
  const { tab, data, userProfile } = useApp();
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  return (
    <View style={styles.sidebar}>
      <View style={styles.sidebarBrand}>
        <RNImage source={logoGlow} style={styles.sidebarLogo} />
        <View>
          <Text style={styles.sidebarBrandText}>
            Glow<Text style={{ color: C.emerald }}>Tics</Text>
          </Text>
          <Text style={styles.sidebarTag}>Health Intelligence</Text>
        </View>
      </View>

      <ScrollView style={styles.sidebarScroll} showsVerticalScrollIndicator={false}>
        {SIDEBAR_GROUPS.map((group) => (
          <View key={group.title} style={styles.sidebarGroup}>
            <Text style={styles.sidebarGroupTitle}>{group.title}</Text>
            {group.items.map(({ key, label, tab: itemTab, section, Icon }) => {
              const active =
                tab === itemTab && (itemTab !== "analyze" || activeSection === section);
              return (
                <Pressable
                  key={key}
                  onPress={() => onNavigate(itemTab, section)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onFocus={() => setFocusedKey(key)}
                  onBlur={() => setFocusedKey(null)}
                  style={[
                    styles.sidebarItem,
                    active ? styles.sidebarItemActive : null,
                    focusedKey === key ? styles.focusOutline : null,
                  ]}
                >
                  <Icon size={17} color={active ? C.emerald : C.muted} />
                  <Text style={[styles.sidebarItemText, active ? styles.sidebarItemTextActive : null]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>

      <Pressable
        onPress={() => onNavigate("profile")}
        style={styles.sidebarFooter}
        accessibilityRole="button"
      >
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {(data.profile.name || userProfile?.name || "G").slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.footerName} numberOfLines={1}>
            {data.profile.name || userProfile?.name || "Wellness Account"}
          </Text>
          <Text style={styles.footerSub} numberOfLines={1}>
            {userProfile?.email || "Synced with Supabase"}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

function BottomNav() {
  const { tab, setTab } = useApp();
  const [focusedId, setFocusedId] = useState<string | null>(null);

  return (
    <View style={styles.bottomNav}>
      {MOBILE_TABS.map(({ id, label, Icon }) => {
        const active = tab === id;
        return (
          <Pressable
            key={id}
            onPress={() => setTab(id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={label}
            onFocus={() => setFocusedId(id)}
            onBlur={() => setFocusedId(null)}
            style={[styles.bottomNavBtn, focusedId === id ? styles.focusOutline : null]}
          >
            <Icon size={20} color={active ? C.emerald : C.muted} />
            <Text style={[styles.bottomNavText, active ? styles.bottomNavTextActive : null]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function MainShell() {
  const { tab, setTab, isOnboarded, setIsOnboarded, isAuthenticated } = useApp();
  const { width } = useWindowDimensions();
  const isDesktopSidebar = Platform.OS === "web" && width >= 960;
  const [analyzeSection, setAnalyzeSection] = useState<AnalyzeSection>("skin");

  if (!isOnboarded) {
    return <OnboardingScreen onComplete={() => setIsOnboarded(true)} />;
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  const navigate = (nextTab: string, section?: AnalyzeSection) => {
    if (section) setAnalyzeSection(section);
    setTab(nextTab);
  };

  const renderActiveTab = () => {
    switch (tab) {
      case "home":
        return <HomeTab onOpenIntelligence={(sec) => navigate("analyze", sec)} />;
      case "analyze":
        return <AnalyzeTab activeSection={analyzeSection} onChangeSection={setAnalyzeSection} />;
      case "reports":
        return <ReportsTab />;
      case "nutrition":
        return <NutritionTab />;
      case "profile":
        return <ProfileTab />;
      default:
        return <HomeTab onOpenIntelligence={(sec) => navigate("analyze", sec)} />;
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.shellRow}>
        {isDesktopSidebar ? (
          <DesktopSidebar activeSection={analyzeSection} onNavigate={navigate} />
        ) : null}
        <View style={styles.mainArea}>
          <View style={[styles.contentWrap, isDesktopSidebar ? styles.contentWrapDesktop : null]}>
            {renderActiveTab()}
          </View>
        </View>
      </View>
      {!isDesktopSidebar ? <BottomNav /> : null}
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

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  shellRow: {
    flex: 1,
    flexDirection: "row",
  },
  sidebar: {
    width: 256,
    backgroundColor: C.sidebarBg,
    borderRightWidth: 1,
    borderRightColor: C.border,
    paddingHorizontal: 14,
    paddingVertical: 18,
    justifyContent: "space-between",
  },
  sidebarBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 8,
    marginBottom: 20,
  },
  sidebarLogo: {
    width: 32,
    height: 32,
    resizeMode: "contain",
  },
  sidebarBrandText: {
    fontSize: 20,
    fontWeight: "800",
    color: C.dark,
    fontFamily: Fonts.display,
  },
  sidebarTag: {
    fontSize: 11,
    fontWeight: "600",
    color: C.muted,
    letterSpacing: 0.3,
  },
  sidebarScroll: {
    flex: 1,
  },
  sidebarGroup: {
    marginBottom: 18,
  },
  sidebarGroupTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: C.muted,
    letterSpacing: 0.8,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  sidebarItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: Radius.md,
    marginBottom: 2,
  },
  sidebarItemActive: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  sidebarItemText: {
    fontSize: 14,
    fontWeight: "500",
    color: C.body,
    fontFamily: Fonts.body,
  },
  sidebarItemTextActive: {
    color: C.emerald,
    fontWeight: "700",
  },
  sidebarFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: Radius.md,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 14,
    fontWeight: "700",
    color: C.emerald,
  },
  footerName: {
    fontSize: 13,
    fontWeight: "700",
    color: C.dark,
  },
  footerSub: {
    fontSize: 11,
    color: C.muted,
  },
  mainArea: {
    flex: 1,
    backgroundColor: C.bg,
    alignItems: "center",
  },
  contentWrap: {
    flex: 1,
    width: "100%",
  },
  contentWrapDesktop: {
    maxWidth: 1160,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  bottomNav: {
    flexDirection: "row",
    backgroundColor: C.surface,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 6,
    paddingBottom: Platform.OS === "ios" ? 16 : 8,
    paddingHorizontal: 4,
  },
  bottomNavBtn: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    borderRadius: Radius.md,
  },
  bottomNavText: {
    fontSize: 11,
    fontWeight: "500",
    color: C.muted,
  },
  bottomNavTextActive: {
    color: C.emerald,
    fontWeight: "700",
  },
  focusOutline: {
    borderWidth: 2,
    borderColor: C.dark,
  },
});
