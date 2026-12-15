import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { BlueprintAppData, DailyCheckIn, WellnessProfile } from "../domain/types";
import {
  buildEmptyBlueprintData,
  deleteAllRemoteUserData,
  getProfile,
  logoutUser,
  setApiToken,
  syncSavedState,
} from "../services/api";
import { isSupabaseConfigured, supabase } from "../services/supabase";

export const STORAGE_KEY = "glowtics_blueprint_data_v2";

interface AppContextType {
  data: BlueprintAppData;
  setData: React.Dispatch<React.SetStateAction<BlueprintAppData>>;
  update: (fn: (d: BlueprintAppData) => void) => void;
  updateProfile: (patch: Partial<WellnessProfile>) => void;
  saveCheckIn: (entry: DailyCheckIn) => void;
  tab: string;
  setTab: (t: string) => void;
  reset: () => Promise<void>;
  deleteAllPersonalData: () => Promise<void>;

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
  const [data, setData] = useState<BlueprintAppData>(() => buildEmptyBlueprintData(""));
  const [tab, setTab] = useState<string>("home");
  const [isMounted, setIsMounted] = useState<boolean>(false);

  const [isOnboarded, setIsOnboarded] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authToken, setAuthTokenState] = useState<string | null>(null);
  const [userProfile, setUserProfileState] = useState<{
    id: string;
    name: string;
    email: string;
  } | null>(null);

  const setAuthToken = (token: string | null) => {
    setAuthTokenState(token);
    setApiToken(token);
  };

  const setUserProfile = (profile: { id: string; name: string; email: string } | null) => {
    setUserProfileState(profile);
  };

  useEffect(() => {
    const loadState = async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          setData((prev) => ({
            ...prev,
            ...parsed,
            profile: {
              ...prev.profile,
              ...(parsed?.profile || {}),
              consents: { ...prev.profile.consents, ...(parsed?.profile?.consents || {}) },
              reminders: { ...prev.profile.reminders, ...(parsed?.profile?.reminders || {}) },
            },
          }));
        }

        const rawOnboarded = await AsyncStorage.getItem(STORAGE_KEY + "_onboarded");
        if (rawOnboarded) setIsOnboarded(JSON.parse(rawOnboarded));

        const rawAuth = await AsyncStorage.getItem(STORAGE_KEY + "_authenticated");
        if (rawAuth) setIsAuthenticated(JSON.parse(rawAuth));

        const rawToken = await AsyncStorage.getItem(STORAGE_KEY + "_token");
        if (rawToken) setAuthToken(JSON.parse(rawToken));

        const rawProf = await AsyncStorage.getItem(STORAGE_KEY + "_profile");
        if (rawProf) setUserProfile(JSON.parse(rawProf));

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
              if (profileRes.appData) setData(profileRes.appData);
            } catch {
              // Keep cached local data if offline
            }
          }
        }
      } catch (e) {
        console.error("Failed to load local state:", e);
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

  useEffect(() => {
    if (!isMounted) return;
    const saveState = async () => {
      try {
        // Never persist ephemeral base64 previews in storage if already uploaded remotely
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        await AsyncStorage.setItem(STORAGE_KEY + "_onboarded", JSON.stringify(isOnboarded));
        await AsyncStorage.setItem(STORAGE_KEY + "_authenticated", JSON.stringify(isAuthenticated));
        await AsyncStorage.setItem(STORAGE_KEY + "_token", JSON.stringify(authToken));
        await AsyncStorage.setItem(STORAGE_KEY + "_profile", JSON.stringify(userProfile));
      } catch (e) {
        console.error("Failed to save local state:", e);
      }
    };
    saveState();
  }, [data, isOnboarded, isAuthenticated, authToken, userProfile, isMounted]);

  const update = (fn: (d: BlueprintAppData) => void) => {
    setData((prev) => {
      const next: BlueprintAppData = JSON.parse(JSON.stringify(prev));
      fn(next);
      if (isAuthenticated && authToken) {
        syncSavedState(next);
      }
      return next;
    });
  };

  const updateProfile = (patch: Partial<WellnessProfile>) => {
    update((d) => {
      d.profile = { ...d.profile, ...patch };
    });
  };

  const saveCheckIn = (entry: DailyCheckIn) => {
    update((d) => {
      const withoutExampleAndDate = d.checkIns.filter(
        (c) => !c.isExample && c.localDate !== entry.localDate
      );
      d.checkIns = [entry, ...withoutExampleAndDate].sort((a, b) =>
        b.localDate.localeCompare(a.localDate)
      );
    });
  };

  const deleteAllPersonalData = async () => {
    await deleteAllRemoteUserData(data.photoJournal);
    const fresh = buildEmptyBlueprintData(userProfile?.name || "");
    setData(fresh);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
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
      console.error("Failed to clear storage:", e);
    }
    setData(buildEmptyBlueprintData(""));
    setIsOnboarded(false);
    setIsAuthenticated(false);
    setAuthToken(null);
    setUserProfile(null);
    setTab("home");
  };

  return (
    <AppCtx.Provider
      value={{
        data,
        setData,
        update,
        updateProfile,
        saveCheckIn,
        tab,
        setTab,
        reset,
        deleteAllPersonalData,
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
