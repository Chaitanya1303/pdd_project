/**
 * Supabase configuration for web builds (Vite).
 * Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env.
 */
const env =
  typeof import.meta !== "undefined"
    ? (import.meta as { env?: Record<string, string> }).env
    : undefined;

export const SUPABASE_URL =
  env?.VITE_SUPABASE_URL || "https://daclaoosiqsvzwdhaodh.supabase.co";
export const SUPABASE_ANON_KEY =
  env?.VITE_SUPABASE_ANON_KEY || "sb_publishable_balweDBUQVNMUT2H1v6nGw_9FqumN8o";
