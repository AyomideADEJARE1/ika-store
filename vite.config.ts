import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// `npm run dev` gives fast UI reloads; it forwards /api and /media to `wrangler pages dev` on :8788.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/api": "http://127.0.0.1:8788", "/media": "http://127.0.0.1:8788" },
  },
});
