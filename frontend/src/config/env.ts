import { Platform } from "react-native";

/**
 * Default backend API base URL for native mobile builds.
 * Android emulator reaches host 127.0.0.1 via 10.0.2.2.
 */
export const API_BASE_URL =
  Platform.OS === "android"
    ? "http://10.0.2.2:3000"
    : "http://localhost:3000";
