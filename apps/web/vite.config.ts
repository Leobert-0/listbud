import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => ({
  // The public demo has no project, email address or developer settings.
  ...(mode === "demo" && { envDir: false }),
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }), // must come before react()
    react(),
    tailwindcss(),
    VitePWA({
      disable: mode === "android", // the APK already contains every file
      registerType: "prompt",
      manifest: {
        name: "ListBud",
        short_name: "ListBud",
        display: "standalone",
        theme_color: "#1c273a",
        background_color: "#f4f6f9",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,png,svg}"],
        navigateFallback: "/index.html",
      },
    }),
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { port: 5173, strictPort: true },
  build: { target: "es2022" },
}));
