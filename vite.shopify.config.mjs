/* Build of the redesign for the 1laser.com Shopify theme: one script and one stylesheet, all files named "os26-…"
   so they sit next to the theme's own assets without replacing any. Run: npm run theme */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const empty = fileURLToPath(new URL("./src/shopify/empty.js", import.meta.url));

export default defineConfig({
  base: "./", // fonts are referenced next to the stylesheet (theme assets are one flat folder)
  publicDir: false,
  plugins: [react()],
  define: { __OS26_SHOP__: "true" },
  // English only inside the theme for now: the translation dictionaries are left out of the script.
  resolve: { alias: [{ find: /^\.\/locales\/\w+\.js$/, replacement: empty }] },
  build: {
    outDir: "shopify-theme/assets",
    emptyOutDir: false,
    assetsDir: "",
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rollupOptions: {
      input: "src/shopify/entry.jsx",
      output: { format: "iife", inlineDynamicImports: true, entryFileNames: "os26-app.js", assetFileNames: (a) => `os26-${(a.names?.[0] || a.name || "asset").replace(/^os26-/, "").replace(/^entry\./, "app.")}` },
    },
  },
});
