import { defineConfig, loadEnv } from "vite";
import { resolve } from "path";
import fs from "fs";

/**
 * Custom Vite plugin to ensure climate JSON datasets are copied
 * from dashboard/ to dist/ during production build, enabling full functionality
 * on static hosts like GitHub Pages.
 */
function copyClimateDatasets() {
  return {
    name: "copy-climate-datasets",
    closeBundle() {
      const files = [
        "climate_data.json",
        "country_data.json",
        "continent_data.json",
        "seasonal_data.json",
        "seasonal_timeseries.json",
        "summary_data.json"
      ];
      const srcDir = resolve(__dirname, "dashboard");
      const distDir = resolve(__dirname, "dist");

      if (!fs.existsSync(distDir)) {
        fs.mkdirSync(distDir, { recursive: true });
      }

      for (const file of files) {
        const src = resolve(srcDir, file);
        const dest = resolve(distDir, file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, dest);
        }
      }
    }
  };
}

export default defineConfig(({ mode }) => {
  const isProd = mode === "production";
  // Default to repository project-site subpath for GitHub Pages in production; use / for dev
  const repositoryRoot = resolve(__dirname);
  const env = loadEnv(mode, repositoryRoot);
  const basePath = process.env.VITE_BASE_PATH || env.VITE_BASE_PATH || (isProd ? "/Global-vision/" : "/");

  return {
    root: "dashboard",
    envDir: repositoryRoot,
    base: basePath,
    publicDir: resolve(__dirname, "dashboard/public"),
    server: {
      open: true
    },
    build: {
      outDir: "../dist",
      emptyOutDir: true,
      rollupOptions: {
        input: {
          main: resolve(__dirname, "dashboard/index.html"),
          notFound: resolve(__dirname, "dashboard/404.html"),
          contact: resolve(__dirname, "dashboard/contact.html"),
          thankYou: resolve(__dirname, "dashboard/thank-you.html"),
          faq: resolve(__dirname, "dashboard/faq.html"),
          privacy: resolve(__dirname, "dashboard/privacy.html")
        }
      }
    },
    plugins: [copyClimateDatasets()]
  };
});
