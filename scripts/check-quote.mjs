/* The quote (the user, 12-23: "购买页和购物车加『发我一份报价』和『公司采购 / 免税』入口") and what a buyer is told before paying.
   Run for real: the sums, the text for the sales team, the page to print. Read: nobody's details leave without being told, the
   buyer's own cart is never used to ask for shipping, every entrance is there, and none where nothing can be bought. */
import { build } from "esbuild";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const read = (f) => readFileSync(f, "utf8"), fails = [], need = (ok, say) => ok || fails.push(say);
const out = join(tmpdir(), `os26-quote-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { quoteLines } from "./src/components/Quote.jsx"; export { quoteDoc, quoteText } from "./src/components/quoteDoc.js";', resolveDir: process.cwd() }, bundle: true, format: "esm", platform: "node", outfile: out, jsx: "automatic", logLevel: "error", define: { "import.meta.env": '{"BASE_URL":"/"}' }, loader: { ".png": "text", ".webp": "text", ".svg": "text", ".jpg": "text" } });
try {
  const asked = [], answers = {
    "/products/m.js": { title: "Hydra 9", variants: [{ id: 1, title: "Pro", price: 799900, available: true }, { id: 2, title: "Hybrid", price: 899900, available: true }, { id: 3, title: "Old", price: 100, available: false }] },
    "/products/chiller.js": { title: "Chiller", variants: [{ id: 8, title: "220V", price: 100, available: false }, { id: 9, title: "110V", price: 49900, available: true }] },
    "/products/gone.js": { title: "Gone", variants: [{ id: 5, title: "Default Title", price: 100, available: false }] },
    "/cart.js": { currency: "USD", total_price: 904000, items: [{ product_title: "Hydra 9", variant_title: "Hybrid", quantity: 1, original_price: 899900, original_line_price: 899900, final_line_price: 899900, properties: { "Pre-order": "Ships in January" } }, { product_title: "Wood", variant_title: "Default Title", quantity: 3, original_price: 1700, original_line_price: 5100, final_line_price: 5000, properties: null }] },
  };
  globalThis.fetch = async (url) => { asked.push(String(url)); return { ok: String(url) in answers, status: 404, json: async () => answers[url] }; };
  const { quoteLines, quoteDoc, quoteText } = await import(pathToFileURL(out));
  globalThis.window = globalThis; // after the import: with a window the store's script would start itself
  const one = await quoteLines({ from: "product", items: [{ handle: "m", id: "2", qty: 2 }, { handle: "chiller", qty: 2 }] });
  need(one.total === 2 * (899900 + 49900) && one.lines[0].option === "Hybrid" && one.lines[1].option === "110V" && one.cart.items.length === 2, `a quote for two machines with their chillers adds up wrong: ${JSON.stringify(one)}`);
  const cart = await quoteLines({ from: "cart" });
  need(cart.total === 904000 && cart.off === 1000 && cart.lines[0].note === "Ships in January" && cart.lines.every((l) => l.each * l.qty === l.total) && cart.lines.reduce((n, l) => n + l.total, 0) - cart.off === cart.total, `the cart's quote: discount, pre-order note or each price is wrong: ${JSON.stringify(cart)}`);
  await quoteLines({ from: "product", items: [{ handle: "m", id: "77", qty: 1 }] }).then(() => fails.push("an option the product does not have must not be quoted at another option's price"), () => {});
  /* gpt-review 12-23, blocked: a sold-out option quoted, a Canadian cart quoted in dollars, one in stock and two wanted without a word */
  const refused = async (what, start) => quoteLines(start).then(() => fails.push(`${what} must not be quoted: the team is asked`), (e) => need(e.constructor.name === "Ask", `${what}: the buyer reads "that did not load" instead of whom to ask`));
  await refused("a sold-out option", { from: "product", items: [{ handle: "m", id: 3, qty: 1 }] });
  await refused("a part with nothing in stock", { from: "product", items: [{ handle: "gone", qty: 1 }] });
  answers["/cart.js"].currency = "CAD"; await refused("a cart in another currency", { from: "cart" }); answers["/cart.js"].currency = "USD";
  // by itself, with the page's stock there when it is read
  window.__OS26__ = { live: { m: { v: [[1, 0, 0, 0, 0, "Ships within 30 business days", 1]] } } };
  await build({ entryPoints: ["src/shopify/preorder.js"], bundle: true, format: "esm", platform: "node", outfile: out + ".p.mjs", logLevel: "error", define: { "import.meta.env": '{"BASE_URL":"/"}' } });
  const { notedLines } = await import(pathToFileURL(out + ".p.mjs")), said = (qty) => notedLines([{ id: 1, qty }])[0].note;
  need(said(2) === "1 of 2, ships within 30 business days" && !said(1), `one in stock, two wanted: the quote says "${said(2)}"; one wanted: "${said(1)}"`);
  need(!asked.some((u) => /shipping_rates|cart\/(add|update|change|clear)/.test(u)), `the quote touches the buyer's cart: ${asked.join(", ")}`);
  const f = { name: "Ann", org: "", email: "a@b.co", phone: "", zip: "" };
  need(/Shipping: Free \(lower 48 states\)/.test(quoteText("Q", f, cart, 0)) && /Discount: -\$10/.test(quoteText("Q", f, cart, 0)) && /Pre-order\. Ships in January/.test(quoteText("Q", f, cart, 0)), "the text for the sales team lacks the shipping, the discount or the pre-order note");
  need(/Shipping: to be confirmed/.test(quoteText("Q", f, cart, null)) && /Total before shipping and tax/.test(quoteText("Q", f, cart, null)), "shipping the store does not name must never read as free in a quote");
  const page = quoteDoc({ no: "1", date: "d", address: "a", contact: "c", who: ["<img src=x onerror=alert(1)>"], rows: [["<b>x", 1, "$1", "$1"]], sums: [], total: ["T", "$1"], notes: [""] });
  need(!/<img|<b>x/.test(page), "the page to print shows what was typed as code: escape it");
} finally { rmSync(out, { force: true }); rmSync(out + ".p.mjs", { force: true }); }

const q = read("src/components/Quote.jsx");
need(/const far = shipRegion\(f\.zip\) === "akhi"/.test(q) && /sums\(f\.zip\.trim\(\)/.test(q), "Quote.jsx: the form shows the shipping of the ZIP typed so far, not free shipping to Alaska until the button is pressed");
need(/\{q && <ul className="qt-biz">/.test(q), "Quote.jsx: the purchase-order and tax mails wait for the list of items they carry");
need(/data-os26-quote="product"[\s\S]{0,500}pickVariant\(product\?\.variants/.test(read("src/shopify/pdp.js")), "pdp.js: the quote takes the option ticked now (pickVariant), not the form's id, which follows a moment later");
need(/\.qt \.qx-sums \.tot dd \{ flex: none; white-space: nowrap; \}/.test(read("src/styles.css")), "styles.css: the total's amount is never cut off beside a long German label");
const told = q.indexOf("Our sales team gets a copy and may email or call you about it."), button = q.indexOf('t("Create my quote")');
need(told > 0 && button > told, "Quote.jsx: the form says that sales gets a copy, above the button that makes the quote");
need(q.split("fetch(MESSAGE_HOOK").length === 2 && q.indexOf("fetch(MESSAGE_HOOK") > q.indexOf("const make = (e)") && q.indexOf("fetch(MESSAGE_HOOK") < q.indexOf("const mail ="), "Quote.jsx: the details are sent once, when the buyer asks for the quote, and nowhere else");
need(/sent === "bad" \?/.test(q) && /sms_consent: "no"/.test(q), "Quote.jsx: a copy that did not arrive is said, and nobody is signed up for texts");
const pdp = read("shopify-theme/snippets/os26-pdp.liquid"), row = read("shopify-theme/snippets/os26-quote-row.liquid");
need(/if os26_soon == blank -%\}\{%- unless product\.handle contains 'onelaser-xt' -%\}\{%- render 'os26-quote-row', from: 'product'/.test(pdp), "os26-pdp.liquid: the quote row stands under the buy buttons of every machine that can be bought (not the XT, not a machine still to come)");
need(/href="[^"]*pages\/contact-us/.test(row), "os26-quote-row.liquid: without the script the row leads to the contact page");
need(/if cart != empty -%\}\{% render 'os26-quote-row', from: 'cart' %\}/.test(read("theme-patches/main-cart-footer.liquid")), "main-cart-footer.liquid: the cart page lost its quote row");
need(/data-os26-quote="cart">Get a quote</.test(read("scripts/cart-drawer-snippets.mjs")) && /addEventListener\("click", quoteCart\)/.test(read("src/shopify/cartux.js")), "the side cart's \"Get a quote\" link must open the quote");
need(/glassTube\(v\.title\) && PARTS_OF\.chiller\) items\.push/.test(read("src/shopify/pdp.js")), "pdp.js: a machine with a glass tube is quoted with the chiller it cannot run without");
/* Fewer surprises before paying: the price on each choice, and tax named in the cost box. */
need(/product\.options\.size == 1 and product\.variants\.size > 1[\s\S]{0,120}os26-opt-price">\{\{ value\.variant\.price \| money_without_trailing_zeros \}\}/.test(read("theme-patches/product-variant-options.liquid")), "product-variant-options.liquid: each choice shows its price");
need(/Sales tax <small>varies by state<\/small>/.test(read("src/shopify/pdp.js")) && /say\("varies by state"\)/.test(read("src/shopify/costs.js")), "the cost box and the cart say that sales tax varies by state");
if (fails.length) { console.error("quote:\n  " + fails.join("\n  ")); process.exit(1); }
console.log("quote: adds up, says who gets a copy, and stands wherever a machine can be bought");
