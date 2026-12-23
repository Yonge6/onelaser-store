/* Build of the redesign for the 1laser.com Shopify theme: one stylesheet and the page script in parts (src/shopify/boot.js), all files
   named "os26-…" so they sit next to the theme's own assets without replacing any. Run: npm run theme
   The same config also builds src/shopify/ssr.jsx (vite build --ssr), which the theme build uses to draw the pages ahead of time. */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const empty = fileURLToPath(new URL("./src/shopify/empty.js", import.meta.url));

/* "core": what every page needs, that is src/shopify/entry.jsx and everything it imports. The other parts are what boot.js fetches later;
   code two of those share gets a file of its own. */
const core = (id, { getModuleInfo }) => {
  if (!core.ids) {
    const start = fileURLToPath(new URL("./src/shopify/entry.jsx", import.meta.url));
    core.ids = new Set();
    for (const todo = [start]; todo.length;) { const x = todo.pop(); if (core.ids.has(x)) continue; core.ids.add(x); todo.push(...(getModuleInfo(x)?.importedIds || [])); }
  }
  return core.ids.has(id) ? "core" : undefined;
};

export default defineConfig(({ isSsrBuild }) => ({
  base: "./", // fonts are referenced next to the stylesheet (theme assets are one flat folder)
  publicDir: false,
  plugins: [react(), {
    // the long descriptions are for the design preview's product page; in the store that page is the theme's
    name: "os26-catalog", enforce: "pre",
    transform: (code, id) => {
      if (!id.endsWith("/src/data/catalog.json")) return null;
      const c = JSON.parse(code);
      for (const p of c.products) { delete p.description; delete p.sourceUrl; }
      return { code: JSON.stringify(c), map: null };
    },
  }],
  define: { __OS26_SHOP__: "true" },
  // English only inside the theme for now: the translation dictionaries are left out of the script.
  resolve: { alias: [{ find: /^\.\/locales\/\w+\.js$/, replacement: empty }] },
  build: isSsrBuild ? { outDir: "node_modules/.os26-ssr", emptyOutDir: true } : {
    outDir: "shopify-theme/assets",
    emptyOutDir: false,
    assetsDir: "",
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    modulePreload: false,
    rollupOptions: {
      input: "src/shopify/boot.js",
      output: { format: "es", manualChunks: core, entryFileNames: "os26-app.js", chunkFileNames: (c) => (c.name === "core" ? "os26-core.js" : `os26-part-${c.name.toLowerCase()}.js`), assetFileNames: (a) => `os26-${(a.names?.[0] || a.name || "asset").replace(/^os26-/, "").replace(/^entry\./, "app.")}` },
    },
  },
}));
