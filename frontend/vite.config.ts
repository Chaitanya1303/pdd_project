import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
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

// lucide-react-native@1.17.0 re-exports LucideProvider from context.mjs,
// which omits LucideProvider in that release. Patch it during bundling.
function patchLucideContext(code: string): string {
  if (code.includes("export { useLucideContext }") && !code.includes("LucideProvider")) {
    return code.replace(
      "export { useLucideContext };",
      "export const LucideProvider = ({ children }) => children;\nexport { useLucideContext };"
    );
  }
  return code;
}

const lucideFixPlugin: Plugin = {
  name: "fix-lucide-react-native-context",
  transform(code, id) {
    if (id.replace(/\\/g, "/").endsWith("lucide-react-native/dist/esm/context.mjs")) {
      return { code: patchLucideContext(code), map: null };
    }
    return null;
  },
};

export default defineConfig({
  base: process.env.VITE_BASE_PATH || "/",
  plugins: [react(), lucideFixPlugin],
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
      plugins: [
        {
          name: "fix-lucide-react-native-context-esbuild",
          setup(build) {
            build.onLoad(
              { filter: /lucide-react-native[\\/]dist[\\/]esm[\\/]context\.mjs$/ },
              async (args) => {
                const raw = await fs.promises.readFile(args.path, "utf8");
                return {
                  contents: patchLucideContext(raw),
                  loader: "js",
                };
              }
            );
          },
        },
      ],
    },
  },
  server: {
    port: 5173,
  },
});
