import { defineConfig } from "vite";

export default defineConfig({
  server: {
    proxy: {
      "/api": {
        // Обратите внимание: убран слэш в конце
        target: "https://app.ticketmaster.com",
        changeOrigin: true,
        secure: false,
        // !!! ГЛАВНОЕ ИСПРАВЛЕНИЕ !!!
        // Убирает '/api' из начала пути перед отправкой на Ticketmaster
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
