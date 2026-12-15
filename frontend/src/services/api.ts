import { API_BASE_URL } from "../config/env";

// Configure base API URL for local server
const BASE_URL = API_BASE_URL;


let apiToken: string | null = null;

export function setApiToken(token: string | null) {
  apiToken = token;
}

/**
 * Custom fetch wrapper that automatically appends the dynamic JWT token.
 */
export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const headers = (options.headers || {}) as Record<string, string>;
  if (apiToken) {
    headers["Authorization"] = `Bearer ${apiToken}`;
  }
  options.headers = headers;

  return await fetch(url, options);
}

// ─── AUTHENTICATION API ENDPOINTS ───────────────────────────────────────────

export async function loginUser(email: string, password: string): Promise<any> {
  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const err = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "Authentication failed. Invalid email or password.");
  }

  const data = (await response.json()) as any;
  setApiToken(data.token);
  return data;
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<any> {
  const response = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "Registration failed. Account already exists.");
  }

  const data = (await response.json()) as any;
  setApiToken(data.token);
  return data;
}

// ─── PROTECTED SYNC API ENDPOINTS ───────────────────────────────────────────

export async function syncSavedState(appData: any): Promise<boolean> {
  try {
    const response = await authFetch(`${BASE_URL}/api/auth/sync`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ appData }),
    });

    if (!response.ok) {
      throw new Error(`Sync failed (HTTP ${response.status})`);
    }

    return true;
  } catch (error) {
    console.warn("[API] Failed to sync application state with MongoDB:", error);
    return false;
  }
}

export async function getProfile(): Promise<any> {
  const response = await authFetch(`${BASE_URL}/api/auth/profile`);
  if (!response.ok) {
    throw new Error(`Profile fetch failed (HTTP ${response.status})`);
  }
  return await response.json();
}
