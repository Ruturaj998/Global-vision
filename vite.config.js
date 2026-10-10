import { defineConfig } from "vite";

export default defineConfig({
  root: "dashboard",
  server: {
    open: true
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true
  }
});
