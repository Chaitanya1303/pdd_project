import React, { useEffect, useMemo, useState } from "react";
import {
  Image as RNImage,
  Modal,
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
  ArrowUp,
  BarChart2,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Droplets,
  FlaskConical,
  Home as HomeIcon,
  Layers,
  Leaf,
  LogOut,
  MessageSquare,
  Moon,
  Plus,
  ScanLine,
  Search,
  Sparkles,
  Sun,
  UserCircle,
  X,
} from "lucide-react-native";
import logoGlow from "../../assets/images/logo-glow.png";
import { AppProvider, useApp } from "../context/AppContext";
import { useTheme, useThemedStyles } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { formatLocalDate } from "../domain/rulesEngine";
import { logoutUser } from "../services/api";
import { Fonts, Radius, SIGNATURE_GRADIENT, type ThemePalette } from "../theme/tokens";
import { AuthScreen } from "./AuthScreen";
import { OnboardingScreen } from "./OnboardingScreen";
import { ProfileSetupPrompt } from "./ProfileSetupPrompt";
import { AnalyzeTab, type AnalyzeSection } from "./tabs/AnalyzeTab";
import { HomeTab } from "./tabs/HomeTab";
import { NutritionTab } from "./tabs/NutritionTab";
import { ProfileTab } from "./tabs/ProfileTab";
import { ReportsTab } from "./tabs/ReportsTab";
import { CommandPalette } from "./ui/CommandPalette";

const MOBILE_TABS = [
  { id: "home", label: "Dashboard", Icon: HomeIcon },
  { id: "analyze", label: "Bio-AI", Icon: ScanLine },
  { id: "reports", label: "Reports", Icon: BarChart2 },
  { id: "nutrition", label: "Nutrition", Icon: Leaf },
  { id: "profile", label: "Profile", Icon: UserCircle },
] as const;

type NavItem = {
  key: string;
  label: string;
  tab: string;
  section?: AnalyzeSection;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
};

const SIDEBAR_ITEMS: NavItem[] = [
  { key: "home", label: "Dashboard", tab: "home", Icon: HomeIcon },
  { key: "skin", label: "Skin Intelligence", tab: "analyze", section: "skin", Icon: Sparkles },
  { key: "hair", label: "Hair Intelligence", tab: "analyze", section: "hair", Icon: Droplets },
  { key: "lab", label: "Blood Report", tab: "analyze", section: "lab", Icon: FlaskConical },
  { key: "nutrition", label: "Nutrition", tab: "nutrition", Icon: Leaf },
  { key: "assistant", label: "AI Assistant", tab: "analyze", section: "assistant", Icon: MessageSquare },
  { key: "gaps", label: "Gap Analyzer", tab: "analyze", section: "gaps", Icon: Layers },
  { key: "reports", label: "History & Reports", tab: "reports", Icon: BarChart2 },
  { key: "profile", label: "Profile", tab: "profile", Icon: UserCircle },
];

type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  tab: string;
  section?: AnalyzeSection;
};

function FloatingSidebar({
  activeSection,
  collapsed,
  onToggleCollapse,
  onNavigate,
}: {
  activeSection: AnalyzeSection;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigate: (tab: string, section?: AnalyzeSection) => void;
}) {
  const { tab, data, userProfile } = useApp();
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  return (
    <View style={[styles.sidebarShell, collapsed ? styles.sidebarShellCollapsed : null]}>
      <View style={styles.sidebarGlass}>
        <View style={[styles.sidebarBrand, collapsed ? styles.sidebarBrandCollapsed : null]}>
          <View style={styles.logoHalo}>
            <RNImage source={logoGlow} style={styles.sidebarLogo} />
          </View>
          {!collapsed ? (
            <View style={{ flex: 1 }}>
              <Text style={styles.sidebarBrandText}>GLOWTICS</Text>
              <Text style={styles.sidebarTag}>Bio-Intelligence</Text>
            </View>
          ) : null}
          <Pressable
            onPress={onToggleCollapse}
            accessibilityRole="button"
            accessibilityLabel={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            style={styles.collapseBtn}
          >
            {collapsed ? (
              <ChevronRight size={15} color={C.mint} />
            ) : (
              <ChevronLeft size={15} color={C.mint} />
            )}
          </Pressable>
        </View>

        <ScrollView style={styles.sidebarScroll} showsVerticalScrollIndicator={false}>
          {SIDEBAR_ITEMS.map(({ key, label, tab: itemTab, section, Icon }) => {
            const active =
              tab === itemTab && (itemTab !== "analyze" || activeSection === section);
            return (
              <Pressable
                key={key}
                onPress={() => onNavigate(itemTab, section)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={label}
                onFocus={() => setFocusedKey(key)}
                onBlur={() => setFocusedKey(null)}
                style={[
                  styles.sidebarItem,
                  collapsed ? styles.sidebarItemCollapsed : null,
                  active
                    ? Platform.OS === "web"
                      ? ({ backgroundImage: SIGNATURE_GRADIENT } as object)
                      : { backgroundColor: C.mint }
                    : null,
                  focusedKey === key ? styles.focusOutline : null,
                ]}
              >
                <Icon size={17} color={active ? "#071B19" : C.mint} />
                {!collapsed ? (
                  <Text
                    style={[
                      styles.sidebarItemText,
                      active ? styles.sidebarItemTextActive : null,
                    ]}
                  >
                    {label}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>

        <Pressable
          onPress={() => onNavigate("profile")}
          style={[styles.sidebarFooter, collapsed ? styles.sidebarFooterCollapsed : null]}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
        >
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {(data.profile.name || userProfile?.name || "G").slice(0, 1).toUpperCase()}
            </Text>
          </View>
          {!collapsed ? (
            <View style={{ flex: 1 }}>
              <Text style={styles.footerName} numberOfLines={1}>
                {data.profile.name || userProfile?.name || "Bio Profile"}
              </Text>
              <Text style={styles.footerSub} numberOfLines={1}>
                {userProfile?.email || "Supabase Synced"}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}

function BottomNav() {
  const { tab, setTab } = useApp();
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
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
            style={[
              styles.bottomNavBtn,
              active ? styles.bottomNavBtnActive : null,
              focusedId === id ? styles.focusOutline : null,
            ]}
          >
            <Icon size={19} color={active ? C.lime : C.muted} />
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
  const {
    tab,
    setTab,
    isOnboarded,
    setIsOnboarded,
    isAuthenticated,
    setIsAuthenticated,
    setAuthToken,
    setUserProfile,
    data,
    userProfile,
  } = useApp();
  const { showToast } = useToast();
  const { palette: C, isLight, toggleTheme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { width } = useWindowDimensions();
  const isDesktopSidebar = Platform.OS === "web" && width >= 960;

  const [analyzeSection, setAnalyzeSection] = useState<AnalyzeSection>("skin");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [scrollToTopSignal, setScrollToTopSignal] = useState(0);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const notifications = useMemo<NotificationItem[]>(() => {
    const items: NotificationItem[] = [];
    const today = formatLocalDate(new Date());
    const hasToday = (data.checkIns ?? []).some((c) => !c.isExample && c.localDate === today);
    if (!hasToday) {
      items.push({
        id: "notif-checkin",
        title: "Today's check-in not logged yet",
        detail: "Record sleep, stress, and skin/scalp comfort on Dashboard.",
        tab: "home",
      });
    }
    const unreviewedPhotos = (data.photoJournal ?? []).filter(
      (p) => p.deletionStatus !== "deleted" && !p.aiObservation,
    ).length;
    if (unreviewedPhotos > 0) {
      items.push({
        id: "notif-photos",
        title: `${unreviewedPhotos} photo${unreviewedPhotos > 1 ? "s" : ""} ready for AI review`,
        detail: "Open Skin or Hair Intelligence to run observation analysis.",
        tab: "analyze",
        section: "skin",
      });
    }
    if ((data.labDocuments ?? []).length === 0) {
      items.push({
        id: "notif-labs",
        title: "No blood report biomarkers added",
        detail: "Upload a lab report or add verified lab values to track baselines.",
        tab: "analyze",
        section: "lab",
      });
    }
    if ((data.products ?? []).length === 0) {
      items.push({
        id: "notif-gaps",
        title: "Product compatibility list is empty",
        detail: "Log your cleanser, serum, or haircare in Gap Analyzer.",
        tab: "analyze",
        section: "gaps",
      });
    }
    return items;
  }, [data.checkIns, data.photoJournal, data.labDocuments, data.products]);

  if (!isOnboarded) {
    return <OnboardingScreen onComplete={() => setIsOnboarded(true)} />;
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  if (!data.profile.profileSetupCompleted) {
    return <ProfileSetupPrompt />;
  }

  const navigate = (nextTab: string, section?: AnalyzeSection) => {
    if (section) setAnalyzeSection(section);
    setTab(nextTab);
    setNotificationsOpen(false);
    setProfileMenuOpen(false);
    setQuickMenuOpen(false);
  };

  const handleToggleSurface = () => {
    toggleTheme();
    showToast(
      !isLight ? "Switched to Frosted Mint Light mode" : "Switched to Deep Emerald Dark mode",
      "info",
    );
  };

  const handleSignOut = async () => {
    setProfileMenuOpen(false);
    await logoutUser();
    setAuthToken(null);
    setUserProfile(null);
    setIsAuthenticated(false);
    showToast("Signed out safely", "info");
  };

  const handleScrollTop = () => {
    setScrollToTopSignal((n) => n + 1);
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const renderActiveTab = () => {
    switch (tab) {
      case "home":
        return (
          <HomeTab
            onOpenIntelligence={(sec) => navigate("analyze", sec)}
            scrollToTopSignal={scrollToTopSignal}
          />
        );
      case "analyze":
        return <AnalyzeTab activeSection={analyzeSection} onChangeSection={setAnalyzeSection} />;
      case "reports":
        return <ReportsTab />;
      case "nutrition":
        return <NutritionTab />;
      case "profile":
        return <ProfileTab />;
      default:
        return (
          <HomeTab
            onOpenIntelligence={(sec) => navigate("analyze", sec)}
            scrollToTopSignal={scrollToTopSignal}
          />
        );
    }
  };

  const displayName = data.profile.name || userProfile?.name || "Profile";

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.shellRow}>
        {isDesktopSidebar ? (
          <FloatingSidebar
            activeSection={analyzeSection}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            onNavigate={navigate}
          />
        ) : null}
        <View style={styles.mainArea}>
          <View style={[styles.topUtilityBar, isDesktopSidebar ? styles.contentWrapDesktop : null]}>
            <Pressable
              onPress={() => setPaletteOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Open global search and command palette"
              style={styles.searchTrigger}
            >
              <Search size={14} color={C.mint} />
              <Text style={styles.searchTriggerText} numberOfLines={1}>
                Search modules, labs, products...
              </Text>
              {Platform.OS === "web" ? (
                <View style={styles.kbdPill}>
                  <Text style={styles.kbdPillText}>Ctrl K</Text>
                </View>
              ) : null}
            </Pressable>

            <View style={styles.utilityRight}>
              <Pressable
                onPress={handleToggleSurface}
                accessibilityRole="button"
                accessibilityLabel={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
                style={styles.iconBtn}
              >
                {isLight ? (
                  <Moon size={16} color={C.mint} />
                ) : (
                  <Sun size={16} color={C.lime} />
                )}
              </Pressable>

              <Pressable
                onPress={() => {
                  setNotificationsOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                accessibilityRole="button"
                accessibilityLabel="Open notifications"
                style={styles.iconBtn}
              >
                <Bell size={16} color={C.mint} />
                {notifications.length > 0 ? (
                  <View style={styles.notifBadge}>
                    <Text style={styles.notifBadgeText}>{notifications.length}</Text>
                  </View>
                ) : null}
              </Pressable>

              <Pressable
                onPress={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotificationsOpen(false);
                }}
                accessibilityRole="button"
                accessibilityLabel="Open profile menu"
                style={styles.profilePill}
              >
                <View style={styles.profileDot}>
                  <Text style={styles.profileDotText}>
                    {displayName.slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                {width >= 600 ? (
                  <Text style={styles.profilePillName} numberOfLines={1}>
                    {displayName}
                  </Text>
                ) : null}
                <ChevronDown size={13} color={C.muted} />
              </Pressable>
            </View>
          </View>

          <View style={[styles.contentWrap, isDesktopSidebar ? styles.contentWrapDesktop : null]}>
            {renderActiveTab()}
          </View>
        </View>
      </View>

      {!isDesktopSidebar ? <BottomNav /> : null}

      {/* Floating Quick-Action + Scroll-to-Top Controls */}
      <View
        style={[
          styles.floatingControls,
          !isDesktopSidebar ? styles.floatingControlsMobile : null,
        ]}
        pointerEvents="box-none"
      >
        <Pressable
          onPress={handleScrollTop}
          accessibilityRole="button"
          accessibilityLabel="Scroll to top"
          style={styles.scrollTopBtn}
        >
          <ArrowUp size={16} color={C.mint} />
        </Pressable>

        <Pressable
          onPress={() => setQuickMenuOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel="Quick actions"
          style={[
            styles.fabBtn,
            Platform.OS === "web" ? ({ backgroundImage: SIGNATURE_GRADIENT } as object) : null,
          ]}
        >
          {quickMenuOpen ? (
            <X size={20} color="#071B19" />
          ) : (
            <Plus size={20} color="#071B19" />
          )}
        </Pressable>
      </View>

      {/* Quick Action Popover */}
      {quickMenuOpen ? (
        <Modal transparent visible={quickMenuOpen} animationType="fade" onRequestClose={() => setQuickMenuOpen(false)}>
          <Pressable style={styles.popoverBackdrop} onPress={() => setQuickMenuOpen(false)}>
            <View style={styles.quickSheet}>
              <Text style={styles.popoverTitle}>Quick Bio-Actions</Text>
              <Pressable onPress={() => navigate("home")} style={styles.popoverItem}>
                <HomeIcon size={15} color={C.mint} />
                <Text style={styles.popoverItemText}>Log Today's Check-In</Text>
              </Pressable>
              <Pressable onPress={() => navigate("analyze", "skin")} style={styles.popoverItem}>
                <Sparkles size={15} color={C.mint} />
                <Text style={styles.popoverItemText}>Analyze Skin Photo</Text>
              </Pressable>
              <Pressable onPress={() => navigate("analyze", "lab")} style={styles.popoverItem}>
                <FlaskConical size={15} color={C.mint} />
                <Text style={styles.popoverItemText}>Extract Blood Report</Text>
              </Pressable>
              <Pressable onPress={() => navigate("analyze", "assistant")} style={styles.popoverItem}>
                <MessageSquare size={15} color={C.mint} />
                <Text style={styles.popoverItemText}>Ask GLOWTICS AI</Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      ) : null}

      {/* Notification Center Modal */}
      {notificationsOpen ? (
        <Modal transparent visible={notificationsOpen} animationType="fade" onRequestClose={() => setNotificationsOpen(false)}>
          <Pressable style={styles.popoverBackdrop} onPress={() => setNotificationsOpen(false)}>
            <View style={styles.dropdownCard}>
              <View style={styles.popoverHeaderRow}>
                <Text style={styles.popoverTitle}>Bio-Intelligence Alerts</Text>
                <Pressable onPress={() => setNotificationsOpen(false)}>
                  <X size={15} color={C.muted} />
                </Pressable>
              </View>
              {notifications.length === 0 ? (
                <Text style={styles.popoverEmpty}>
                  All daily logs and analysis records are up to date.
                </Text>
              ) : (
                notifications.map((n) => (
                  <Pressable
                    key={n.id}
                    onPress={() => navigate(n.tab, n.section)}
                    style={styles.notifItem}
                  >
                    <Text style={styles.notifItemTitle}>{n.title}</Text>
                    <Text style={styles.notifItemDetail}>{n.detail}</Text>
                  </Pressable>
                ))
              )}
            </View>
          </Pressable>
        </Modal>
      ) : null}

      {/* Profile Dropdown Modal */}
      {profileMenuOpen ? (
        <Modal transparent visible={profileMenuOpen} animationType="fade" onRequestClose={() => setProfileMenuOpen(false)}>
          <Pressable style={styles.popoverBackdrop} onPress={() => setProfileMenuOpen(false)}>
            <View style={styles.dropdownCard}>
              <View style={styles.popoverHeaderRow}>
                <View>
                  <Text style={styles.popoverTitle}>{displayName}</Text>
                  <Text style={styles.popoverSub}>{userProfile?.email || "Authenticated"}</Text>
                </View>
              </View>
              <Pressable onPress={() => navigate("profile")} style={styles.popoverItem}>
                <UserCircle size={15} color={C.mint} />
                <Text style={styles.popoverItemText}>Profile & Privacy</Text>
              </Pressable>
              <Pressable onPress={() => navigate("reports")} style={styles.popoverItem}>
                <BarChart2 size={15} color={C.mint} />
                <Text style={styles.popoverItemText}>History & Reports</Text>
              </Pressable>
              <Pressable onPress={() => navigate("analyze", "assistant")} style={styles.popoverItem}>
                <MessageSquare size={15} color={C.mint} />
                <Text style={styles.popoverItemText}>GLOWTICS AI</Text>
              </Pressable>
              <Pressable onPress={handleSignOut} style={[styles.popoverItem, styles.signOutItem]}>
                <LogOut size={15} color={C.coral} />
                <Text style={[styles.popoverItemText, { color: C.coral }]}>Sign Out</Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      ) : null}

      <CommandPalette
        visible={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
        onToggleTheme={handleToggleSurface}
        isLightMode={isLight}
      />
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

const createStyles = (C: ThemePalette, isLight: boolean) =>
  StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "transparent",
  },
  shellRow: {
    flex: 1,
    flexDirection: "row",
  },
  auroraTint: {
    backgroundColor: "rgba(84, 220, 192, 0.05)",
  },
  sidebarShell: {
    width: 268,
    padding: 16,
  },
  sidebarShellCollapsed: {
    width: 88,
  },
  sidebarGlass: {
    flex: 1,
    backgroundColor: C.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    justifyContent: "space-between",
    ...(Platform.OS === "web"
      ? ({
          backdropFilter: "blur(28px)",
          WebkitBackdropFilter: "blur(28px)",
          boxShadow: "0 16px 40px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
        } as object)
      : null),
  },
  sidebarBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 6,
    paddingBottom: 14,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  sidebarBrandCollapsed: {
    justifyContent: "center",
    flexDirection: "column",
    gap: 8,
  },
  logoHalo: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(165, 243, 209, 0.14)",
    borderWidth: 1,
    borderColor: C.borderMint,
    alignItems: "center",
    justifyContent: "center",
  },
  sidebarLogo: {
    width: 24,
    height: 24,
    resizeMode: "contain",
  },
  sidebarBrandText: {
    fontSize: 17,
    fontWeight: "800",
    color: C.dark,
    letterSpacing: 1.2,
    fontFamily: Fonts.display,
  },
  sidebarTag: {
    fontSize: 11,
    fontWeight: "600",
    color: C.mint,
  },
  collapseBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  sidebarScroll: {
    flex: 1,
  },
  sidebarItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    marginBottom: 4,
  },
  sidebarItemCollapsed: {
    justifyContent: "center",
    paddingHorizontal: 0,
  },
  sidebarItemText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: C.body,
    fontFamily: Fonts.body,
  },
  sidebarItemTextActive: {
    color: "#071B19",
    fontWeight: "700",
  },
  sidebarFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: Radius.md,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: C.border,
  },
  sidebarFooterCollapsed: {
    justifyContent: "center",
    padding: 8,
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
    fontWeight: "800",
    color: "#071B19",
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
    alignItems: "center",
  },
  topUtilityBar: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
  },
  searchTrigger: {
    flex: 1,
    maxWidth: 420,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    ...(Platform.OS === "web"
      ? ({
          backdropFilter: "blur(20px)",
        } as object)
      : null),
  },
  searchTriggerText: {
    flex: 1,
    color: C.muted,
    fontFamily: Fonts.body,
    fontSize: 12.5,
  },
  kbdPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: C.border,
  },
  kbdPillText: {
    color: C.mint,
    fontFamily: Fonts.body,
    fontWeight: "700",
    fontSize: 10,
  },
  utilityRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  notifBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: C.lime,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  notifBadgeText: {
    color: "#071B19",
    fontFamily: Fonts.body,
    fontWeight: "700",
    fontSize: 9,
  },
  profilePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    height: 38,
    paddingHorizontal: 8,
    borderRadius: Radius.pill,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  profileDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: C.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  profileDotText: {
    color: "#071B19",
    fontFamily: Fonts.body,
    fontWeight: "700",
    fontSize: 11,
  },
  profilePillName: {
    color: C.dark,
    fontFamily: Fonts.body,
    fontWeight: "600",
    fontSize: 12.5,
    maxWidth: 110,
  },
  contentWrap: {
    flex: 1,
    width: "100%",
  },
  contentWrapDesktop: {
    maxWidth: 1200,
    paddingHorizontal: 16,
  },
  bottomNav: {
    flexDirection: "row",
    backgroundColor: C.bgSecondary,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 6,
    paddingBottom: Platform.OS === "ios" ? 16 : 8,
    paddingHorizontal: 6,
  },
  bottomNavBtn: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    borderRadius: Radius.md,
  },
  bottomNavBtnActive: {
    backgroundColor: "rgba(165, 243, 209, 0.12)",
  },
  bottomNavText: {
    fontSize: 11,
    fontWeight: "500",
    color: C.muted,
  },
  bottomNavTextActive: {
    color: C.lime,
    fontWeight: "700",
  },
  focusOutline: {
    borderWidth: 2,
    borderColor: C.lime,
  },
  floatingControls: {
    position: "absolute",
    right: 22,
    bottom: 24,
    alignItems: "center",
    gap: 10,
  },
  floatingControlsMobile: {
    bottom: 76,
    right: 16,
  },
  scrollTopBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: isLight ? "#FFFFFF" : "rgba(12, 40, 36, 0.9)",
    borderWidth: 1,
    borderColor: C.borderMint,
    alignItems: "center",
    justifyContent: "center",
  },
  fabBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: C.mint,
    alignItems: "center",
    justifyContent: "center",
    ...(Platform.OS === "web"
      ? ({
          boxShadow: "0 10px 28px rgba(84, 220, 192, 0.35)",
        } as object)
      : {}),
  },
  popoverBackdrop: {
    flex: 1,
    backgroundColor: isLight ? "rgba(11, 38, 34, 0.25)" : "rgba(3, 14, 12, 0.55)",
    justifyContent: "flex-start",
    alignItems: "flex-end",
    paddingTop: 62,
    paddingRight: 18,
  },
  dropdownCard: {
    width: 310,
    backgroundColor: isLight ? "#FFFFFF" : "#0A231F",
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: C.borderMint,
    padding: 14,
    gap: 8,
  },
  quickSheet: {
    position: "absolute",
    right: 22,
    bottom: 84,
    width: 240,
    backgroundColor: isLight ? "#FFFFFF" : "#0A231F",
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: C.borderMint,
    padding: 14,
    gap: 6,
  },
  popoverHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  popoverTitle: {
    color: C.dark,
    fontFamily: Fonts.body,
    fontWeight: "700",
    fontSize: 13.5,
  },
  popoverSub: {
    color: C.muted,
    fontFamily: Fonts.body,
    fontSize: 11.5,
    marginTop: 2,
  },
  popoverEmpty: {
    color: C.muted,
    fontFamily: Fonts.body,
    fontSize: 12.5,
    paddingVertical: 10,
  },
  notifItem: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: Radius.md,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: C.border,
  },
  notifItemTitle: {
    color: C.mint,
    fontFamily: Fonts.body,
    fontWeight: "600",
    fontSize: 12.5,
  },
  notifItemDetail: {
    color: C.muted,
    fontFamily: Fonts.body,
    fontSize: 11.5,
    marginTop: 2,
  },
  popoverItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: Radius.md,
  },
  popoverItemText: {
    color: C.dark,
    fontFamily: Fonts.body,
    fontWeight: "500",
    fontSize: 13,
  },
  signOutItem: {
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 12,
  },
  });
