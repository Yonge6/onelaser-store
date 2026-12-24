import { t } from "../i18n.js";
import { money } from "../lib.js";

export const today = () => new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

/** A line's product with its option. */
export const lineName = (l) => [l.name, l.option].filter(Boolean).join(" · ");
/** What is being bought, for every mail to the sales team: the items, what a discount takes off, and what is left to pay. */
export function goodsText(q) {
  const usd = (n) => money(n / 100);
  return [...q.lines.map((l) => `- ${lineName(l)} × ${l.qty}: ${usd(l.total)}${l.note ? ` (Pre-order. ${l.note})` : ""}`), "", ...(q.off > 0 ? [`Discount: -${usd(q.off)}`] : []), `Subtotal: ${usd(q.total)}`].join("\n");
}
/** The quote as plain English text: it goes to the U.S. sales team. */
export function quoteText(no, f, q, ship, date = today()) {
  const usd = (n) => money(n / 100);
  return [
    `OneLaser quote ${no} · ${date}`,
    `For: ${f.name}${f.org ? `, ${f.org}` : ""} (${[f.email, f.phone, f.zip && `ZIP ${f.zip}`].filter(Boolean).join(", ")})`,
    "",
    goodsText(q),
    q.cart?.requires_shipping === false ? `Shipping: none needed` : ship == null ? `Shipping: to be confirmed` : `Shipping: ${ship ? usd(ship) : `Free`} (lower 48 states)`,
    "Sales tax: by delivery address; none with a tax-exempt certificate",
    `Total before ${ship == null ? `shipping and tax` : `tax`}: ${usd(q.total + (ship || 0))}`,
  ].join("\n");
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/** A quote as a page to print or save as a PDF. All of it is text of the caller's, escaped here. who: parts, empty ones left out;
    rows: [item, qty, each, total]; sums: [name, value]; total: [name, value]. Used by Quote.jsx (the store) and PayOptions.jsx (the design preview). */
export function quoteDoc({ no, date, address, contact, who, rows, sums, total, notes }) {
  const n = (x) => `<td class="n">${esc(x)}</td>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OneLaser quote ${esc(no)}</title><style>
      body{font:14px/1.5 Poppins,-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#1d1d1f;margin:40px}h1{font-size:24px;margin:0}
      .top{display:flex;flex-wrap:wrap;justify-content:space-between;gap:24px;border-bottom:2px solid #e7310e;padding-bottom:14px;margin-bottom:18px}
      table{width:100%;border-collapse:collapse;margin-top:16px}th,td{padding:8px 6px;border-bottom:1px solid #e5e5ea;text-align:left}.n{text-align:right}
      .tot td{font-weight:700;border-bottom:0}small{color:#6e6e73}p{margin:4px 0}@media(max-width:600px){body{margin:20px}}</style></head><body>
      <div class="top"><div><h1>OneLaser · ${esc(t("Quote"))}</h1><p>${esc(address)}</p><p>${esc(contact)}</p></div>
      <div><p><b>${esc(t("Quote number"))}:</b> ${esc(no)}</p><p><b>${esc(t("Date"))}:</b> ${esc(date)}</p></div></div>
      <p><b>${esc(t("Prepared for"))}:</b> ${who.filter(Boolean).map(esc).join(" · ")}</p>
      <table><thead><tr><th>${esc(t("Item"))}</th><th class="n">${esc(t("Qty"))}</th><th class="n">${esc(t("Unit price"))}</th><th class="n">${esc(t("Amount"))}</th></tr></thead>
      <tbody>${rows.map(([item, ...x]) => `<tr><td>${esc(item)}</td>${x.map(n).join("")}</tr>`).join("")}</tbody>
      <tfoot>${sums.map(([k, v]) => `<tr><td colspan="3" class="n">${esc(k)}</td>${n(v)}</tr>`).join("")}
      <tr class="tot"><td colspan="3" class="n">${esc(total[0])}</td>${n(total[1])}</tr></tfoot></table>
      ${notes.filter(Boolean).map((x) => `<p><small>${esc(x)}</small></p>`).join("")}
      <script>window.onload=()=>window.print()</` + `script></body></html>`;
}
