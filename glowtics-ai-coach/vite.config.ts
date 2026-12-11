import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";

export default defineConfig(async ({ command }) => {
  const isGitHubPages = process.env.GITHUB_PAGES === "true";
  const basePath = process.env.VITE_BASE_PATH || "/";

  const plugins = [
    tsconfigPaths({ projects: ["./tsconfig.json"] }),
    tailwindcss(),
    tanstackStart({
      importProtection: {
        behavior: "error",
        client: {
          files: ["**/server/**"],
          specifiers: ["server-only"]
        }
      },
      server: { entry: "server" },
      ...(isGitHubPages
        ? {
            spa: {
              enabled: true,
              prerender: {
                outputPath: "/index.html"
              }
            }
          }
        : {})
    }),
    react()
  ];

  if (command === "build" && !isGitHubPages) {
    const nitroMod = await import("nitro/vite");
    plugins.push(
      nitroMod.nitro({
        preset: "vercel",
        output: {
          dir: ".vercel/output",
          serverDir: ".vercel/output/functions/index.func",
          publicDir: ".vercel/output/static"
        }
      })
    );
  }

  return {
    base: basePath,
    server: {
      host: "::",
      port: 8080
    },
    resolve: {
      alias: {
        "@": `${process.cwd()}/src`
      },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core"
      ]
    },
    plugins
  };
});
