import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../config/env";
import { CONSENT_VERSION } from "../domain/rulesEngine";
import type {
  BlueprintAppData,
  ConsentPurpose,
  DailyCheckIn,
  LabDocumentEntry,
  PhotoJournalEntry,
  ProductEntry,
  RoutineCompletion,
  WellnessProfile,
} from "../domain/types";
import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from "./supabase";

let apiToken: string | null = null;

export function setApiToken(token: string | null) {
  apiToken = token;
}

export function buildEmptyBlueprintData(name = ""): BlueprintAppData {
  return {
    profile: {
      name,
      memberSince: new Date().toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
      age: null,
      biologicalSex: "",
      skinType: "",
      scalpType: "",
      hairTexture: "",
      healthConditions: [],
      medications: "",
      currentProductsNote: "",
      sunExposure: "",
      profileSetupCompleted: false,
      goals: ["balanced_habits"],
      concerns: [],
      allergies: [],
      dietPreferences: [],
      consents: {
        photo_journal: false,
        ai_photo_review: false,
        lab_prototype: false,
        consentVersion: CONSENT_VERSION,
        updatedAt: null,
      },
      reminders: {
        dailyCheckInEnabled: false,
        checkInTime: "20:00",
        routineRemindersEnabled: false,
        streaksEnabled: false,
      },
    },
    checkIns: [],
    routineCompletions: [],
    photoJournal: [],
    products: [],
    labDocuments: [],
    dismissedInsights: {},
  };
}

function base64ToUint8Array(base64: string): Uint8Array {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, "");
  const len = clean.length;
  let pad = 0;
  if (clean.endsWith("==")) pad = 2;
  else if (clean.endsWith("=")) pad = 1;
  const bytes = new Uint8Array((len * 3) / 4 - pad);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const e1 = chars.indexOf(clean[i]);
    const e2 = chars.indexOf(clean[i + 1]);
    const e3 = chars.indexOf(clean[i + 2]);
    const e4 = chars.indexOf(clean[i + 3]);
    const c1 = (e1 << 2) | (e2 >> 4);
    const c2 = ((e2 & 15) << 4) | (e3 >> 2);
    const c3 = ((e3 & 3) << 6) | e4;
    bytes[p++] = c1;
    if (e3 !== 64 && clean[i + 2] !== "=") bytes[p++] = c2;
    if (e4 !== 64 && clean[i + 3] !== "=") bytes[p++] = c3;
  }
  return bytes;
}

async function getAccessToken(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token || apiToken;
  if (!token) {
    throw new Error("Authentication required. Please sign in again.");
  }
  return token;
}

function normalizeBlueprintData(raw: any, fallbackName: string): BlueprintAppData {
  const base = buildEmptyBlueprintData(fallbackName);
  if (!raw || typeof raw !== "object") return base;

  // Accept both new BlueprintAppData and legacy AppData cleanly
  const profileSource = raw.profile || {};
  const legacyName = raw.user?.name;
  const profile: WellnessProfile = {
    ...base.profile,
    ...profileSource,
    name: profileSource.name || legacyName || fallbackName,
    memberSince: profileSource.memberSince || raw.user?.memberSince || base.profile.memberSince,
    goals: Array.isArray(profileSource.goals) ? profileSource.goals : base.profile.goals,
    concerns: Array.isArray(profileSource.concerns) ? profileSource.concerns : [],
    allergies: Array.isArray(profileSource.allergies) ? profileSource.allergies : [],
    dietPreferences: Array.isArray(profileSource.dietPreferences)
      ? profileSource.dietPreferences
      : [],
    healthConditions: Array.isArray(profileSource.healthConditions)
      ? profileSource.healthConditions
      : [],
    age:
      typeof profileSource.age === "number" && Number.isFinite(profileSource.age)
        ? profileSource.age
        : null,
    biologicalSex: profileSource.biologicalSex || "",
    skinType: profileSource.skinType || "",
    scalpType: profileSource.scalpType || "",
    hairTexture: profileSource.hairTexture || "",
    medications: profileSource.medications || "",
    currentProductsNote: profileSource.currentProductsNote || "",
    sunExposure: profileSource.sunExposure || "",
    profileSetupCompleted: Boolean(profileSource.profileSetupCompleted),
    consents: {
      ...base.profile.consents,
      ...(profileSource.consents || {}),
    },
    reminders: {
      ...base.profile.reminders,
      ...(profileSource.reminders || {}),
    },
  };

  const checkIns = Array.isArray(raw.checkIns) ? raw.checkIns : base.checkIns;
  return {
    profile,
    checkIns,
    routineCompletions: Array.isArray(raw.routineCompletions) ? raw.routineCompletions : [],
    photoJournal: Array.isArray(raw.photoJournal) ? raw.photoJournal : [],
    products: Array.isArray(raw.products)
      ? raw.products.filter((p: any) => p && typeof p === "object" && p.id)
      : [],
    labDocuments: Array.isArray(raw.labDocuments) ? raw.labDocuments : [],
    dismissedInsights:
      raw.dismissedInsights && typeof raw.dismissedInsights === "object"
        ? raw.dismissedInsights
        : {},
  };
}

async function hydrateFromSupabaseTables(
  userId: string,
  profileRow: any,
  fallbackName: string
): Promise<BlueprintAppData> {
  const merged = normalizeBlueprintData(profileRow?.app_data, profileRow?.name || fallbackName);

  if (Array.isArray(profileRow?.goals) && profileRow.goals.length > 0) {
    merged.profile.goals = profileRow.goals;
  }
  if (Array.isArray(profileRow?.concerns)) {
    merged.profile.concerns = profileRow.concerns;
  }
  if (Array.isArray(profileRow?.allergies)) {
    merged.profile.allergies = profileRow.allergies;
  }
  if (Array.isArray(profileRow?.diet_preferences)) {
    merged.profile.dietPreferences = profileRow.diet_preferences;
  }
  if (profileRow?.consents && typeof profileRow.consents === "object") {
    merged.profile.consents = { ...merged.profile.consents, ...profileRow.consents };
  }

  const [checkInsRes, completionsRes, photosRes, productsRes, labsRes, insightsRes] =
    await Promise.all([
      supabase
        .from("daily_checkins")
        .select("*")
        .eq("user_id", userId)
        .order("local_date", { ascending: false }),
      supabase
        .from("routine_completions")
        .select("*")
        .eq("user_id", userId)
        .order("local_date", { ascending: false }),
      supabase
        .from("photo_journal")
        .select("*")
        .eq("user_id", userId)
        .eq("deletion_status", "active")
        .order("captured_at", { ascending: false }),
      supabase
        .from("product_reactions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("lab_documents")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase.from("insight_states").select("*").eq("user_id", userId),
    ]);

  if (!checkInsRes.error && Array.isArray(checkInsRes.data)) {
    merged.checkIns = checkInsRes.data.map((r: any) => ({
      id: r.id,
      localDate: r.local_date,
      sleepHours: r.sleep_hours !== null ? Number(r.sleep_hours) : null,
      waterGlasses: r.water_glasses !== null ? Number(r.water_glasses) : null,
      stressLevel: r.stress_level !== null ? Number(r.stress_level) : null,
      symptomRating: r.symptom_rating !== null ? Number(r.symptom_rating) : null,
      meals: r.meals || [],
      productsUsed: r.products_used || [],
      notes: r.notes || null,
      updatedAt: r.updated_at,
    }));
  }

  if (!completionsRes.error && Array.isArray(completionsRes.data)) {
    merged.routineCompletions = completionsRes.data.map((r: any) => ({
      id: r.id,
      catalogItemId: r.catalog_item_id,
      localDate: r.local_date,
      schedule: r.schedule,
      status: r.status,
      completedAt: r.completed_at,
    }));
  }

  if (!photosRes.error && Array.isArray(photosRes.data)) {
    merged.photoJournal = photosRes.data.map((r: any) => ({
      id: r.id,
      category: r.category,
      privateStorageKey: r.private_storage_key,
      consentVersion: r.consent_version,
      qualityNote: r.quality_note || "",
      capturedAt: r.captured_at,
      deletionStatus: r.deletion_status,
    }));
  }

  if (!productsRes.error && Array.isArray(productsRes.data)) {
    merged.products = productsRes.data.map((r: any) => ({
      id: r.id,
      name: r.name,
      ingredientList: r.ingredient_list || [],
      source: r.source || "user",
      usedAt: r.used_at || null,
      reaction: r.reaction || null,
      notes: r.notes || null,
      createdAt: r.created_at,
    }));
  }

  if (!labsRes.error && Array.isArray(labsRes.data)) {
    merged.labDocuments = labsRes.data.map((r: any) => ({
      id: r.id,
      reportDate: r.report_date || null,
      analyte: r.analyte,
      value: r.value,
      unit: r.unit || "",
      printedRange: r.printed_range || "",
      verified: Boolean(r.verified),
      ocrUncertain: Boolean(r.ocr_uncertain),
      createdAt: r.created_at,
    }));
  }

  if (!insightsRes.error && Array.isArray(insightsRes.data)) {
    const dismissed: Record<string, string> = {};
    for (const row of insightsRes.data) {
      if (row.dismissed && row.dismissed_at) {
        dismissed[row.insight_key] = row.dismissed_at;
      }
    }
    merged.dismissedInsights = dismissed;
  }

  return merged;
}

// ─── AUTHENTICATION & PROFILE ────────────────────────────────────────────────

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
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileErr) {
    throw new Error(profileErr.message || "Failed to load user profile.");
  }

  const fallbackName =
    (data.user.user_metadata?.name as string | undefined) || cleanEmail.split("@")[0] || "User";

  if (!profile) {
    const initialData = buildEmptyBlueprintData(fallbackName);
    const { data: created, error: insertErr } = await supabase
      .from("profiles")
      .upsert({
        id: data.user.id,
        name: fallbackName,
        email: data.user.email || cleanEmail,
        app_data: initialData,
      })
      .select("*")
      .single();

    if (insertErr) {
      throw new Error(insertErr.message || "Failed to initialize user profile.");
    }

    return {
      token: data.session.access_token,
      userProfile: { id: created.id, name: created.name, email: created.email },
      appData: initialData,
    };
  }

  const hydrated = await hydrateFromSupabaseTables(data.user.id, profile, fallbackName);
  return {
    token: data.session.access_token,
    userProfile: {
      id: profile.id,
      name: profile.name || fallbackName,
      email: profile.email || data.user.email || cleanEmail,
    },
    appData: hydrated,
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
    options: { data: { name: trimmedName } },
  });

  if (error) {
    throw new Error(error.message || "Registration failed.");
  }
  if (!data.user) {
    throw new Error("Registration failed. Please try again.");
  }
  if (!data.session) {
    throw new Error(
      "Account created! Check your email to confirm your account (or disable Confirm email in Supabase Auth) and then sign in."
    );
  }

  setApiToken(data.session.access_token);
  const initialData = buildEmptyBlueprintData(trimmedName);

  const { data: profile, error: upsertErr } = await supabase
    .from("profiles")
    .upsert({
      id: data.user.id,
      name: trimmedName,
      email: cleanEmail,
      app_data: initialData,
    })
    .select("*")
    .single();

  if (upsertErr) {
    throw new Error(upsertErr.message || "Failed to create profile.");
  }

  return {
    token: data.session.access_token,
    userProfile: { id: profile.id, name: profile.name, email: profile.email },
    appData: initialData,
  };
}

export async function logoutUser(): Promise<void> {
  setApiToken(null);
  if (!isSupabaseConfigured()) return;
  await supabase.auth.signOut().catch((err) => {
    console.warn("[Supabase] Sign out error:", err);
  });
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
    .select("*")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    throw new Error(error?.message || "Profile fetch failed.");
  }

  const hydrated = await hydrateFromSupabaseTables(user.id, profile, profile.name);
  return {
    userProfile: { id: profile.id, name: profile.name, email: profile.email },
    appData: hydrated,
  };
}

export async function syncSavedState(appData: BlueprintAppData): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return false;

    const cleanSnapshot: BlueprintAppData = {
      ...appData,
      photoJournal: appData.photoJournal.map(({ previewDataUrl: _drop, ...rest }) => rest),
    };

    const { error } = await supabase
      .from("profiles")
      .update({
        name: appData.profile.name,
        goals: appData.profile.goals,
        concerns: appData.profile.concerns,
        allergies: appData.profile.allergies,
        diet_preferences: appData.profile.dietPreferences,
        consents: appData.profile.consents,
        app_data: cleanSnapshot,
      })
      .eq("id", user.id);

    if (error) throw error;
    return true;
  } catch (err) {
    console.warn("[Supabase] Profile sync error:", err);
    return false;
  }
}

// ─── STRUCTURED TABLE MUTATIONS ──────────────────────────────────────────────

export async function upsertRemoteCheckIn(entry: DailyCheckIn): Promise<DailyCheckIn> {
  assertSupabaseConfigured();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required. Please sign in again.");

  const { data, error } = await supabase
    .from("daily_checkins")
    .upsert(
      {
        user_id: user.id,
        local_date: entry.localDate,
        sleep_hours: entry.sleepHours,
        water_glasses: entry.waterGlasses,
        stress_level: entry.stressLevel,
        symptom_rating: entry.symptomRating,
        meals: entry.meals,
        products_used: entry.productsUsed,
        notes: entry.notes,
      },
      { onConflict: "user_id,local_date" }
    )
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return { ...entry, id: data.id, updatedAt: data.updated_at };
}

export async function deleteRemoteCheckIn(localDate: string): Promise<void> {
  assertSupabaseConfigured();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required. Please sign in again.");
  const { error } = await supabase
    .from("daily_checkins")
    .delete()
    .eq("user_id", user.id)
    .eq("local_date", localDate);
  if (error) throw new Error(error.message);
}

export async function upsertRemoteRoutineCompletion(comp: RoutineCompletion): Promise<void> {
  assertSupabaseConfigured();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required. Please sign in again.");
  const { error } = await supabase.from("routine_completions").upsert(
    {
      user_id: user.id,
      catalog_item_id: comp.catalogItemId,
      local_date: comp.localDate,
      schedule: comp.schedule,
      status: comp.status,
      completed_at: comp.completedAt,
    },
    { onConflict: "user_id,catalog_item_id,local_date" }
  );
  if (error) throw new Error(error.message);
}

export async function uploadPrivatePhotoEntry(params: {
  dataUrl: string;
  category: "skin" | "hair";
  qualityNote: string;
  consentVersion: string;
}): Promise<PhotoJournalEntry> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const match = params.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) throw new Error("Invalid photo data.");
  const mimeType = match[1].toLowerCase();
  const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  assertSupabaseConfigured();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required. Please sign in again.");
  const storageKey = `${user.id}/${id}.${ext}`;
  const capturedAt = new Date().toISOString();
  const bytes = base64ToUint8Array(match[2]);
  const { error: uploadErr } = await supabase.storage
    .from("private-photos")
    .upload(storageKey, bytes, { contentType: mimeType, upsert: false });

  if (uploadErr) {
    throw new Error(`Private photo upload failed: ${uploadErr.message}`);
  }

  const { data: row, error: rowErr } = await supabase
    .from("photo_journal")
    .insert({
      user_id: user.id,
      category: params.category,
      private_storage_key: storageKey,
      consent_version: params.consentVersion,
      quality_note: params.qualityNote,
      captured_at: capturedAt,
      deletion_status: "active",
    })
    .select("*")
    .single();

  if (rowErr) throw new Error(rowErr.message);
  const remoteId = row.id;

  return {
    id: remoteId,
    category: params.category,
    privateStorageKey: storageKey,
    previewDataUrl: params.dataUrl,
    consentVersion: params.consentVersion,
    qualityNote: params.qualityNote,
    capturedAt,
    deletionStatus: "active",
  };
}

export async function getSignedPrivatePhotoUrl(storageKey: string): Promise<string | null> {
  if (!isSupabaseConfigured() || storageKey.startsWith("local/")) return null;
  const { data, error } = await supabase.storage
    .from("private-photos")
    .createSignedUrl(storageKey, 300);
  if (error) return null;
  return data.signedUrl;
}

export async function deletePrivatePhotoEntry(entry: PhotoJournalEntry): Promise<void> {
  if (!isSupabaseConfigured() || entry.privateStorageKey.startsWith("local/")) return;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.storage.from("private-photos").remove([entry.privateStorageKey]);
  await supabase
    .from("photo_journal")
    .delete()
    .eq("user_id", user.id)
    .eq("private_storage_key", entry.privateStorageKey);
}

export async function saveRemoteProductEntry(entry: ProductEntry): Promise<ProductEntry> {
  assertSupabaseConfigured();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required. Please sign in again.");

  const { data, error } = await supabase
    .from("product_reactions")
    .insert({
      user_id: user.id,
      name: entry.name,
      ingredient_list: entry.ingredientList,
      source: entry.source,
      used_at: entry.usedAt,
      reaction: entry.reaction,
      notes: entry.notes,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return { ...entry, id: data.id, createdAt: data.created_at };
}

export async function deleteRemoteProductEntry(id: string): Promise<void> {
  assertSupabaseConfigured();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required. Please sign in again.");
  const { error } = await supabase
    .from("product_reactions")
    .delete()
    .eq("user_id", user.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function saveRemoteLabEntry(entry: LabDocumentEntry): Promise<LabDocumentEntry> {
  assertSupabaseConfigured();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required. Please sign in again.");

  const { data, error } = await supabase
    .from("lab_documents")
    .insert({
      user_id: user.id,
      report_date: entry.reportDate,
      analyte: entry.analyte,
      value: entry.value,
      unit: entry.unit,
      printed_range: entry.printedRange,
      verified: entry.verified,
      ocr_uncertain: entry.ocrUncertain,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return { ...entry, id: data.id, createdAt: data.created_at };
}

export async function deleteRemoteLabEntry(id: string): Promise<void> {
  assertSupabaseConfigured();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required. Please sign in again.");
  const { error } = await supabase
    .from("lab_documents")
    .delete()
    .eq("user_id", user.id)
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function saveRemoteConsent(
  purpose: ConsentPurpose,
  granted: boolean,
  consentVersion: string
): Promise<void> {
  assertSupabaseConfigured();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required. Please sign in again.");
  await supabase.from("consent_records").upsert(
    {
      user_id: user.id,
      purpose,
      granted,
      consent_version: consentVersion,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,purpose" }
  );
}

export async function saveRemoteInsightDismissal(
  ruleVersion: string,
  insightKey: string
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("insight_states").upsert(
    {
      user_id: user.id,
      rule_version: ruleVersion,
      insight_key: insightKey,
      dismissed: true,
      dismissed_at: new Date().toISOString(),
    },
    { onConflict: "user_id,rule_version,insight_key" }
  );
}

export async function deleteAllRemoteUserData(photos: PhotoJournalEntry[]): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const keys = photos
    .map((p) => p.privateStorageKey)
    .filter((k) => k && !k.startsWith("local/"));
  if (keys.length > 0) {
    await supabase.storage.from("private-photos").remove(keys);
  }

  await Promise.all([
    supabase.from("daily_checkins").delete().eq("user_id", user.id),
    supabase.from("routine_completions").delete().eq("user_id", user.id),
    supabase.from("photo_journal").delete().eq("user_id", user.id),
    supabase.from("product_reactions").delete().eq("user_id", user.id),
    supabase.from("lab_documents").delete().eq("user_id", user.id),
    supabase.from("insight_states").delete().eq("user_id", user.id),
    supabase.from("consent_records").delete().eq("user_id", user.id),
    supabase.from("analysis_reports").delete().eq("user_id", user.id),
  ]);

  const empty = buildEmptyBlueprintData(user.user_metadata?.name || "");
  await supabase
    .from("profiles")
    .update({
      goals: empty.profile.goals,
      concerns: [],
      allergies: [],
      diet_preferences: [],
      consents: empty.profile.consents,
      app_data: empty,
    })
    .eq("id", user.id);
}

// ─── OPTIONAL EDGE FUNCTIONS ────────────────────────────────────────────────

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

export async function analyzePhotoObservation(payload: Record<string, any>): Promise<any> {
  return await invokeEdgeFunction("analyze", payload);
}

export async function extractLabDraft(payload: {
  image: string;
  prototypeEnabled: boolean;
}): Promise<any> {
  return await invokeEdgeFunction("lab-extract", payload);
}

export async function getNutritionInsights(nutritionLog: {
  breakfast: string[];
  lunch: string[];
  dinner: string[];
  snacks: string[];
}): Promise<any> {
  return await invokeEdgeFunction("nutrition-insights", { nutritionLog });
}
