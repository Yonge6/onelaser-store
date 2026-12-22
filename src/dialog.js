/* Browsers from before 2022 have no <dialog>: opening a picture or any other popup of ours threw an error there (gpt-review
   12-22). They get a plain version of the four things we use: open, showModal(), close() with its "close" event, Escape.
   It is in the page script, so the machine pages' popups (src/shopify/pdp.js) have it too. */
export function plainDialogs(doc) {
  const d = doc.createElement("dialog");
  if (typeof d.showModal === "function") return false;
  const proto = Object.getPrototypeOf(d), shown = [];
  if (!("open" in d)) Object.defineProperty(proto, "open", { configurable: true, get() { return this.hasAttribute("open"); }, set(on) { on ? this.setAttribute("open", "") : this.removeAttribute("open"); } });
  proto.showModal = function () { this.setAttribute("open", ""); shown.push(this); };
  proto.close = function () {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    shown.splice(0, shown.length, ...shown.filter((x) => x !== this));
    this.dispatchEvent(new Event("close"));
  };
  doc.addEventListener("keydown", (e) => { if (e.key === "Escape" && shown.length) shown[shown.length - 1].close(); });
  const css = doc.createElement("style");
  css.textContent = "dialog:not([open]) { display: none !important; } dialog[open] { position: fixed; inset: 0; margin: auto; z-index: 2147483000; }";
  doc.head.append(css);
  return true;
}
if (typeof document !== "undefined") plainDialogs(document);
