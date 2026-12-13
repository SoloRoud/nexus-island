import { defineConfig } from "vite";

export default defineConfig({
  // GitHub Pages serves this project from /nexus-island/.
  // Vite's development server also honours this base path.
  base: "/nexus-island/",
  build: {
    target: "es2022",
    sourcemap: true,
    assetsDir: "assets"
  },
  server: {
    port: 5173,
    strictPort: true
  }
});
