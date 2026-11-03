// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv } from "vite";

import {
  DEEPSEEK_PROXY_PATH,
  DEFAULT_PLANTVILLAGE_API_ORIGIN,
  PLANTVILLAGE_API_PATH_PREFIX,
} from "./src/lib/plantvillage-config";

// Read .env files for server-only values (no VITE_ prefix). These are used by the
// Vite dev proxy only and are never injected into the client bundle.
const mode = process.env.NODE_ENV ?? "development";
const env = loadEnv(mode, process.cwd(), "");
const plantVillageOrigin = (env.PLANTVILLAGE_API_ORIGIN ?? DEFAULT_PLANTVILLAGE_API_ORIGIN).replace(
  /\/+$/,
  "",
);
const deepSeekKey = env.DEEPSEEK_API_KEY ?? "";

// Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
// Nitro builds from this (Vercel/Cloudflare auto-detected at build time).
export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    server: {
      allowedHosts: ["unlovely-slapping-aside.ngrok-free.dev"],
      proxy: {
        [DEEPSEEK_PROXY_PATH]: {
          target: "https://api.deepseek.com",
          changeOrigin: true,
          secure: true,
          rewrite: (path) =>
            path.replace(new RegExp(`^${DEEPSEEK_PROXY_PATH}`), "/v1/chat/completions"),
          configure: (proxy) => {
            proxy.on("proxyReq", (proxyReq) => {
              if (deepSeekKey) {
                proxyReq.setHeader("authorization", `Bearer ${deepSeekKey}`);
              }
            });
          },
        },
        [`^${PLANTVILLAGE_API_PATH_PREFIX}`]: {
          target: plantVillageOrigin,
          changeOrigin: true,
          secure: true,
          configure: (proxy) => {
            proxy.on("proxyReq", (proxyReq) => {
              proxyReq.setHeader("origin", plantVillageOrigin);
              proxyReq.setHeader("referer", `${plantVillageOrigin}/`);
            });
          },
        },
      },
    },
  },
});
