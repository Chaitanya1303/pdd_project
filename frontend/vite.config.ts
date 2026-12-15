import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const extensions = [
  ".web.tsx",
  ".web.ts",
  ".web.jsx",
  ".web.js",
  ".tsx",
  ".ts",
  ".jsx",
  ".js",
  ".json",
];

export default defineConfig({
  plugins: [react()],
  define: {
    __DEV__: JSON.stringify(process.env.NODE_ENV !== "production"),
    global: "window",
  },
  resolve: {
    extensions,
    alias: {
      "react-native": "react-native-web",
      "@": path.resolve(__dirname, "src"),
      "@/assets": path.resolve(__dirname, "assets"),
    },
  },
  optimizeDeps: {
    esbuildOptions: {
      resolveExtensions: extensions,
      loader: {
        ".js": "jsx",
      },
    },
  },
  server: {
    port: 5173,
  },
});
