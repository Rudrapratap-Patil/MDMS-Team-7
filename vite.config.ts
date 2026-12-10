import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const { VITE_API_PROXY_TARGET = "http://localhost:5046" } = loadEnv(
    mode,
    ".",
    "VITE_",
  );

  return {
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
          target: VITE_API_PROXY_TARGET,
        },
      },
    },
  };
});
