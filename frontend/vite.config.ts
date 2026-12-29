import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // In development, API calls go to the system started with docker compose.
    proxy: { "/api": "http://localhost:8080" },
  },
});
