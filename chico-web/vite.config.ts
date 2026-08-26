import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import path from "node:path";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      // Gere os ícones (192/512) e coloque em /public antes do deploy
      manifest: {
        name: "CHICO — Gestão de Suínos",
        short_name: "CHICO",
        description: "Gestão de granja de suínos",
        theme_color: "#064e3b",
        background_color: "#fafaf9",
        display: "standalone",
        orientation: "portrait",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" }
        ]
      }
    })
  ],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") }
  }
});
