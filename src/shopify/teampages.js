import { CONSULT_URL, OLD_PAGE } from "./shop.js";

/* Two gaps of the team's own pages (/pages/education, /pages/sample-testing…) closed in the browser, since their
   sections stay the team's: the buttons named here, which have no address ("Request a Quotation"), go to the form on the
   same page, as the Trade-Up page's own buttons do (any other link without an address keeps doing what it does), and a page whose title is no heading gets one for screen readers and search. */
const FORM = ".globo-formbuilder, .globo-app-extension, .pipedriveWebForms";
const TO_FORM = { "/pages/education": ["a.footnone-btns-text", "a.buttons_links"] };
/* "Meet Bobby now!" beside the map of demo hosts (/pages/find-demo-host): the map app keeps these addresses, and since the
   hosts' own products are off the store they all ended at the engineer training. A host whose
   product is not in the store (window.__OS26__.hosts, the collection "demo-host") is met by asking for the free call. */
const SITE = "https://www.1laser.com";
const HOST = 'a[href*="/products/demo-host-"]';
const productOf = (a) => /\/products\/([^/?#]+)/.exec(a.getAttribute("href"))?.[1];
export function hostLinks() {
  if (window.location.pathname.replace(/\/$/, "") !== "/pages/find-demo-host" || !window.__OS26__?.hosts) return;
  const toCall = (e) => {
    const a = e.target?.closest?.(HOST);
    if (!a) return;
    if (window.__OS26__.hosts.includes(productOf(a))) { a.removeAttribute("data-host"); return; } // the app may use a link again for another host
    a.setAttribute("href", CONSULT_URL);
    a.removeAttribute("target");
    a.setAttribute("data-host", "");
  };
  for (const kind of ["pointerover", "focusin", "click"]) document.addEventListener(kind, toCall, true); // the app draws the list late and anew
  document.addEventListener("click", (e) => {
    const a = e.target?.closest?.("a[data-host]");
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || !a) return;
    if (new URL(a.getAttribute("href"), SITE).pathname !== CONSULT_URL) { // the page alone: in a draft's preview the link carries "?view=os26" (entry.jsx)
      a.removeAttribute("data-host"); return; } // the app wrote another address since (a phone number): it works as written
    e.preventDefault();
    window.dispatchEvent(new CustomEvent("onelaser:popup", { detail: { kind: "book" } }));
  });
}
export function teamPages() {
  if (!OLD_PAGE() || !/^\/pages\//.test(window.location.pathname)) return;
  hostLinks();
  const main = document.querySelector("#MainContent");
  if (!main) return;
  const buttons = TO_FORM[window.location.pathname.replace(/\/$/, "")];
  if (buttons) main.addEventListener("click", (e) => {
    const a = e.target?.closest?.(buttons.join());
    if (e.defaultPrevented || !a || !["", "#"].includes(a.getAttribute("href") || "")) return; // the team gave it an address since: that one counts
    const form = [...main.querySelectorAll(FORM)].find((f) => f.getBoundingClientRect().height > 100);
    if (!form) return;
    e.preventDefault();
    window.scrollTo({ top: form.getBoundingClientRect().top + window.scrollY - 100, behavior: "smooth" });
  });
  if (main.querySelector("h1, [role=heading][aria-level='1']")) return;
  const title = main.querySelector("[class*='ai-banner-title-']");
  if (title?.textContent.trim()) { title.setAttribute("role", "heading"); title.setAttribute("aria-level", "1"); return; }
  const h = document.createElement("h1"); // the title is part of a picture
  h.className = "visually-hidden";
  h.textContent = document.title.split(/\s[|–-]\s/)[0].trim();
  if (h.textContent) main.prepend(h);
}
