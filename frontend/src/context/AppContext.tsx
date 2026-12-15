import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getProfile, logoutUser, setApiToken, syncSavedState } from "../services/api";
import { isSupabaseConfigured, supabase } from "../services/supabase";

export const STORAGE_KEY = "glowtics_mobile_app_data_v1";

export interface User {
  name: string;
  memberSince: string;
  streak: number;
}

export interface AnalysisResult {
  isValidImage?: boolean;
  invalidImageError?: string | null;
  isValidReport?: boolean;
  invalidReportError?: string | null;
  glowScore: number;
  skinScore: number;
  hairScore: number;
  nutritionScore: number;
  dailySummary: string;
  rootCause: string;
  routineReminder: string;
  insights: Array<{
    icon: string;
    title: string;
    value: string;
    colorDot: string;
  }>;
  skinAdvice: { headline: string; explanation: string };
  nutritionAdvice: { headline: string; explanation: string };
  lifestyleAdvice: { headline: string; explanation: string };
  topIngredients: string[];
  avoidIngredients: string[];
  dailyTip: string;
  triggers: Array<{ label: string; percentage: number }>;
  nutrientDeficiencies: {
    vitaminC: number;
    zinc: number;
    omega3: number;
    iron: number;
    biotin: number;
  };
  nutritionPlan: {
    vitaminC: { current: number; target: number };
    vitaminD?: { current: number; target: number };
    biotin: { current: number; target: number };
    zinc: { current: number; target: number };
    omega3: { current: number; target: number };
  };
  recommendedFoods: Array<{ name: string; benefit: string }>;
  suggestedProducts: Array<{
    name: string;
    brand: string;
    category: string;
    store: string;
    url: string;
    imageUrl: string;
    price: string;
    whyItHelps: string;
  }>;
}

export interface SavedReport {
  id: string;
  type: "skin" | "hair" | "blood";
  title: string;
  date: string;
  result: AnalysisResult;
}

export interface AppData {
  user: User;
  analysisResults: {
    skinAnalysis: AnalysisResult | null;
    hairAnalysis: AnalysisResult | null;
    lastAnalyzedAt: string | null;
    skinAnswers?: any[];
    hairAnswers?: any[];
  };
  nutritionLog: {
    breakfast: string[];
    lunch: string[];
    dinner: string[];
    snacks: string[];
  };
  nutritionInsights: any;
  reports: {
    glowScoreHistory: Array<{ score: number; at: string }>;
    triggerHistory: any[];
    productLog: Array<{ name: string; category: string; rating?: number }>;
    savedReports?: SavedReport[];
  };
  products: string[];
  dailyLog: {
    sleep: number;
    stress: number;
    water: number;
    food: string[];
    productsUsed: string[];
  };
  activity: Array<{ icon: string; text: string; time: string }>;
  achievements: string[];
  logDays: string[];
}

export const emptyData: AppData = {
  user: { name: "", memberSince: "", streak: 0 },
  analysisResults: { skinAnalysis: null, hairAnalysis: null, lastAnalyzedAt: null, skinAnswers: [], hairAnswers: [] },
  nutritionLog: { breakfast: [], lunch: [], dinner: [], snacks: [] },
  nutritionInsights: null,
  reports: { glowScoreHistory: [], triggerHistory: [], productLog: [], savedReports: [] },
  products: [],
  dailyLog: { sleep: 7, stress: 2, water: 4, food: [], productsUsed: [] },
  activity: [],
  achievements: [],
  logDays: [],
};

interface AppContextType {
  data: AppData;
  setData: React.Dispatch<React.SetStateAction<AppData>>;
  update: (fn: (d: AppData) => void) => void;
  tab: string;
  setTab: (t: string) => void;
  reset: () => Promise<void>;
  pushActivity: (icon: string, text: string) => void;

  isOnboarded: boolean;
  setIsOnboarded: (v: boolean) => void;
  isAuthenticated: boolean;
  setIsAuthenticated: (v: boolean) => void;
  authToken: string | null;
  setAuthToken: (t: string | null) => void;
  userProfile: { id: string; name: string; email: string } | null;
  setUserProfile: (u: { id: string; name: string; email: string } | null) => void;
}

const AppCtx = createContext<AppContextType | null>(null);

export const useApp = () => {
  const context = useContext(AppCtx);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(emptyData);
  const [tab, setTab] = useState<string>("home");
  const [isMounted, setIsMounted] = useState<boolean>(false);

  // Authentication & Onboarding states
  const [isOnboarded, setIsOnboarded] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authToken, setAuthTokenState] = useState<string | null>(null);
  const [userProfile, setUserProfileState] = useState<{ id: string; name: string; email: string } | null>(null);

  const setAuthToken = (token: string | null) => {
    setAuthTokenState(token);
    setApiToken(token);
  };

  const setUserProfile = (profile: { id: string; name: string; email: string } | null) => {
    setUserProfileState(profile);
  };

  // Load from AsyncStorage on mount
  useEffect(() => {
    const loadState = async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          setData({
            ...emptyData,
            ...parsed,
            user: { ...emptyData.user, ...parsed?.user },
            analysisResults: { ...emptyData.analysisResults, ...parsed?.analysisResults },
            reports: {
              savedReports: [],
              ...emptyData.reports,
              ...parsed?.reports,
            },
            dailyLog: { ...emptyData.dailyLog, ...parsed?.dailyLog },
          });
        }

        const rawOnboarded = await AsyncStorage.getItem(STORAGE_KEY + "_onboarded");
        if (rawOnboarded) {
          setIsOnboarded(JSON.parse(rawOnboarded));
        }

        const rawAuthenticated = await AsyncStorage.getItem(STORAGE_KEY + "_authenticated");
        if (rawAuthenticated) {
          setIsAuthenticated(JSON.parse(rawAuthenticated));
        }

        const rawToken = await AsyncStorage.getItem(STORAGE_KEY + "_token");
        if (rawToken) {
          const token = JSON.parse(rawToken);
          setAuthToken(token);
        }

        const rawProfile = await AsyncStorage.getItem(STORAGE_KEY + "_profile");
        if (rawProfile) {
          setUserProfile(JSON.parse(rawProfile));
        }

        if (isSupabaseConfigured()) {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session?.access_token) {
            setAuthToken(session.access_token);
            setIsAuthenticated(true);
            try {
              const profileRes = await getProfile();
              if (profileRes.userProfile) setUserProfile(profileRes.userProfile);
              if (profileRes.appData) {
                setData((prev) => ({
                  ...emptyData,
                  ...prev,
                  ...profileRes.appData,
                }));
              }
            } catch {
              // Keep cached AsyncStorage state if offline
            }
          }
        }
      } catch (e) {
        console.error("Failed to load state from AsyncStorage:", e);
      } finally {
        setIsMounted(true);
      }
    };
    loadState();
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.access_token) {
        setAuthToken(session.access_token);
      } else if (event === "SIGNED_OUT") {
        setAuthToken(null);
        setIsAuthenticated(false);
        setUserProfile(null);
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Save to AsyncStorage when state changes
  useEffect(() => {
    if (!isMounted) return;
    const saveState = async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        await AsyncStorage.setItem(STORAGE_KEY + "_onboarded", JSON.stringify(isOnboarded));
        await AsyncStorage.setItem(STORAGE_KEY + "_authenticated", JSON.stringify(isAuthenticated));
        await AsyncStorage.setItem(STORAGE_KEY + "_token", JSON.stringify(authToken));
        await AsyncStorage.setItem(STORAGE_KEY + "_profile", JSON.stringify(userProfile));
      } catch (e) {
        console.error("Failed to save state to AsyncStorage:", e);
      }
    };
    saveState();
  }, [data, isOnboarded, isAuthenticated, authToken, userProfile, isMounted]);

  const update = (fn: (d: AppData) => void) => {
    setData((d) => {
      const next = JSON.parse(JSON.stringify(d)); // safe deep copy for React Native
      fn(next);
      // Silently dispatch update changes to Supabase in the background
      if (isAuthenticated && authToken) {
        syncSavedState(next);
      }
      return next;
    });
  };

  const reset = async () => {
    await logoutUser();
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      await AsyncStorage.removeItem(STORAGE_KEY + "_onboarded");
      await AsyncStorage.removeItem(STORAGE_KEY + "_authenticated");
      await AsyncStorage.removeItem(STORAGE_KEY + "_token");
      await AsyncStorage.removeItem(STORAGE_KEY + "_profile");
    } catch (e) {
      console.error("Failed to remove storage:", e);
    }
    setData(emptyData);
    setIsOnboarded(false);
    setIsAuthenticated(false);
    setAuthToken(null);
    setUserProfile(null);
    setTab("home");
  };

  const pushActivity = (icon: string, text: string) => {
    update((d) => {
      d.activity.unshift({ icon, text, time: new Date().toISOString() });
      d.activity = d.activity.slice(0, 20);
      const today = new Date().toDateString();
      if (!d.logDays.includes(today)) d.logDays.push(today);
    });
  };

  return (
    <AppCtx.Provider
      value={{
        data,
        setData,
        update,
        tab,
        setTab,
        reset,
        pushActivity,
        isOnboarded,
        setIsOnboarded,
        isAuthenticated,
        setIsAuthenticated,
        authToken,
        setAuthToken,
        userProfile,
        setUserProfile,
      }}
    >
      {children}
    </AppCtx.Provider>
  );
};
