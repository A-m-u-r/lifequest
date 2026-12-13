import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import svgr from "vite-plugin-svgr";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const port = parseInt(env.VITE_PORT || "3001");

  return {
    plugins: [react(), svgr()],
    assetsInclude: ["**/*.svg", "**/*.csv"],
    server: {
      host: true,
      port,
      proxy: {
        "/api": env.LIFEQUEST_GATEWAY_URL || "http://localhost:3000",
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
  };
});
