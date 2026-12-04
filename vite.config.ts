import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "**/.git/**",
        "**/db.json",
        "**/.mdms/**",
        "**/scripts/**",
      ],
    },
    proxy: {
      "/api": {
        target: process.env.MDMS_API_URL || "http://127.0.0.1:3000",
        rewrite: (path) => path.slice(4),
      },
    },
  },
});
