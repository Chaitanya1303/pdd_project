/**
 * Backend API base URL for web builds.
 * Override with VITE_API_URL in .env if needed.
 */
export const API_BASE_URL =
  (typeof import.meta !== "undefined" &&
    (import.meta as { env?: Record<string, string> }).env?.VITE_API_URL) ||
  "http://localhost:3000";
