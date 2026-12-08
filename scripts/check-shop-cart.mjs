/* The store cart of the redesign (src/shopify/cart.js): "added" is decided by the store's answer to the add request alone.
   A failed refresh of the cart count afterwards must never turn a successful add into a reported failure (the visitor
   would add the item a second time). Run by npm run theme. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// cart.js is browser code: bundle it for Node first (react stays external).
const dir = mkdtempSync(join(tmpdir(), "os26-cart-"));
const out = join(dir, "cart.mjs");
execFileSync("npx", ["esbuild", "src/shopify/cart.js", "--bundle", "--format=esm", "--platform=node", "--external:react", "--define:__OS26_SHOP__=true", `--outfile=${out}`], { stdio: ["ignore", "ignore", "inherit"] });
writeFileSync(join(dir, "package.json"), "{}");

const toasts = [];
const el = () => ({ append() {}, remove() {}, setAttribute() {}, set textContent(v) { if (v) toasts.push(v); } });
globalThis.window = { __OS26__: { cart: { count: 0 } } };
globalThis.document = { createElement: el, querySelectorAll: () => [], body: { append() {} }, dispatchEvent() {} };
globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
const answer = (ok, body) => ({ ok, status: ok ? 200 : 422, json: async () => body });
let plan = {};
globalThis.fetch = async (url) => { const step = String(url).includes("/cart/add.js") ? plan.add : plan.cart; if (step instanceof Error) throw step; return step; };

// react is resolved from the repository, not from the temp folder
const { createRequire } = await import("node:module");
const reactPath = createRequire(resolve("package.json")).resolve("react");
writeFileSync(out, (await import("node:fs")).readFileSync(out, "utf8").replace(/from "react"/g, `from ${JSON.stringify(pathToFileURL(reactPath).href)}`));
const { addToShopCart } = await import(pathToFileURL(out).href);

const fails = [];
const expect = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
const run = async (name, p, want) => { toasts.length = 0; plan = p; const ok = await addToShopCart("x", 1, 1); expect(`${name} → result`, ok, want.ok); expect(`${name} → message`, toasts[0], want.toast); };

await run("store added it, count refresh fails", { add: answer(true, {}), cart: new Error("offline") }, { ok: true, toast: "Added to your cart." });
await run("store added it, count refresh answers 500", { add: answer(true, {}), cart: answer(false, {}) }, { ok: true, toast: "Added to your cart." });
await run("store added it", { add: answer(true, {}), cart: answer(true, { item_count: 3 }) }, { ok: true, toast: "Added to your cart." });
await run("store refused it", { add: answer(false, { description: "Sold out." }), cart: answer(true, { item_count: 3 }) }, { ok: false, toast: "Sold out." });
await run("request did not go through", { add: new Error("Failed to fetch"), cart: answer(true, { item_count: 3 }) }, { ok: false, toast: "Failed to fetch" });

if (fails.length) { console.error(`src/shopify/cart.js: add() must report what the store answered to the add request.\n  ${fails.join("\n  ")}\nFix add() so its result and message depend only on the add request; refreshing the count must not change them.`); process.exit(1); }
console.log("shop cart: add() reports the store's answer in all 5 cases");
