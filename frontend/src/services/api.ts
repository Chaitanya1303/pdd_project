import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../config/env";
import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from "./supabase";

let apiToken: string | null = null;

export function setApiToken(token: string | null) {
  apiToken = token;
}

const ALLOWED_APP_DATA_KEYS = [
  "user",
  "analysisResults",
  "nutritionLog",
  "nutritionInsights",
  "reports",
  "products",
  "dailyLog",
  "activity",
  "achievements",
  "logDays",
] as const;

function buildInitialAppData(name: string) {
  return {
    user: {
      name,
      memberSince: new Date().toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
      streak: 0,
    },
    analysisResults: {
      skinAnalysis: null,
      hairAnalysis: null,
      lastAnalyzedAt: null,
      skinAnswers: [],
      hairAnswers: [],
    },
    nutritionLog: { breakfast: [], lunch: [], dinner: [], snacks: [] },
    nutritionInsights: null,
    reports: {
      glowScoreHistory: [],
      triggerHistory: [],
      productLog: [],
      savedReports: [],
    },
    products: [],
    dailyLog: { sleep: 7, stress: 2, water: 4, food: [], productsUsed: [] },
    activity: [],
    achievements: [],
    logDays: [],
  };
}

function sanitizeAppData(appData: Record<string, any>) {
  const safeData: Record<string, unknown> = {};
  for (const key of ALLOWED_APP_DATA_KEYS) {
    if (appData?.[key] !== undefined) {
      safeData[key] = appData[key];
    }
  }
  return safeData;
}

async function getAccessToken(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token || apiToken;
  if (!token) {
    throw new Error("Authentication required. Please sign in again.");
  }
  return token;
}

// ─── AUTHENTICATION & PROFILE API (SUPABASE) ────────────────────────────────

export async function loginUser(email: string, password: string): Promise<any> {
  assertSupabaseConfigured();
  const cleanEmail = email.toLowerCase().trim();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error || !data.user || !data.session) {
    throw new Error(error?.message || "Authentication failed. Invalid email or password.");
  }

  setApiToken(data.session.access_token);

  const { data: profile, error: profileErr } = await supabase
    .from("profiles")
    .select("id, name, email, app_data")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileErr) {
    throw new Error(profileErr.message || "Failed to load user profile.");
  }

  const fallbackName =
    (data.user.user_metadata?.name as string | undefined) ||
    cleanEmail.split("@")[0] ||
    "User";

  if (!profile) {
    const initialData = buildInitialAppData(fallbackName);
    const { data: created, error: insertErr } = await supabase
      .from("profiles")
      .upsert({
        id: data.user.id,
        name: fallbackName,
        email: data.user.email || cleanEmail,
        app_data: initialData,
      })
      .select("id, name, email, app_data")
      .single();

    if (insertErr) {
      throw new Error(insertErr.message || "Failed to initialize user profile.");
    }

    return {
      token: data.session.access_token,
      userProfile: { id: created.id, name: created.name, email: created.email },
      appData: created.app_data,
    };
  }

  return {
    token: data.session.access_token,
    userProfile: {
      id: profile.id,
      name: profile.name || fallbackName,
      email: profile.email || data.user.email || cleanEmail,
    },
    appData: profile.app_data || buildInitialAppData(profile.name || fallbackName),
  };
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<any> {
  assertSupabaseConfigured();
  const trimmedName = payload.name.trim();
  const cleanEmail = payload.email.toLowerCase().trim();

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: payload.password,
    options: {
      data: { name: trimmedName },
    },
  });

  if (error) {
    throw new Error(error.message || "Registration failed.");
  }

  if (!data.user) {
    throw new Error("Registration failed. Please try again.");
  }

  if (!data.session) {
    throw new Error(
      "Account created! Check your email to confirm your account (or disable email confirmations in Supabase Auth) and then sign in."
    );
  }

  setApiToken(data.session.access_token);
  const initialData = buildInitialAppData(trimmedName);

  const { data: profile, error: upsertErr } = await supabase
    .from("profiles")
    .upsert({
      id: data.user.id,
      name: trimmedName,
      email: cleanEmail,
      app_data: initialData,
    })
    .select("id, name, email, app_data")
    .single();

  if (upsertErr) {
    throw new Error(upsertErr.message || "Failed to create profile.");
  }

  return {
    token: data.session.access_token,
    userProfile: { id: profile.id, name: profile.name, email: profile.email },
    appData: profile.app_data,
  };
}

export async function logoutUser(): Promise<void> {
  setApiToken(null);
  if (!isSupabaseConfigured()) return;
  await supabase.auth.signOut().catch((err) => {
    console.warn("[Supabase] Sign out error:", err);
  });
}

// ─── PROTECTED SYNC API ENDPOINTS (SUPABASE POSTGRES) ───────────────────────

export async function syncSavedState(appData: Record<string, any>): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return false;

    const safeData = sanitizeAppData(appData);
    const { error } = await supabase
      .from("profiles")
      .update({
        app_data: safeData,
        name: appData?.user?.name || user.user_metadata?.name || "",
      })
      .eq("id", user.id);

    if (error) {
      throw error;
    }

    return true;
  } catch (error) {
    console.warn("[Supabase] Failed to sync application state:", error);
    return false;
  }
}

export async function getProfile(): Promise<any> {
  assertSupabaseConfigured();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) {
    throw new Error("No active session.");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, name, email, app_data")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    throw new Error(error?.message || "Profile fetch failed.");
  }

  return {
    userProfile: { id: profile.id, name: profile.name, email: profile.email },
    appData: profile.app_data,
  };
}

// ─── AI EDGE FUNCTION ENDPOINTS (SUPABASE EDGE FUNCTIONS) ──────────────────

async function invokeEdgeFunction(functionName: string, payload: unknown): Promise<any> {
  assertSupabaseConfigured();
  const token = await getAccessToken();

  const res = await fetch(`${SUPABASE_URL}/functions/v1/${functionName}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(payload),
  });

  const json = (await res.json().catch(() => ({}))) as Record<string, any>;
  if (!res.ok) {
    throw new Error(json.error || json.message || `Request failed (HTTP ${res.status})`);
  }
  return json;
}

export async function analyzeDiagnostics(payload: Record<string, any>): Promise<any> {
  return await invokeEdgeFunction("analyze", payload);
}

export async function getNutritionInsights(nutritionLog: Record<string, string[]>): Promise<any> {
  return await invokeEdgeFunction("nutrition-insights", { nutritionLog });
}
