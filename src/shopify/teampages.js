import { OLD_PAGE } from "./shop.js";

/* Two gaps of the team's own pages (/pages/education, /pages/sample-testing…) closed in the browser, since their
   sections stay the team's: a button without an address ("Request a Quotation") goes to the form on the same page, as
   the Trade-Up page's own buttons do, and a page whose title is no heading gets one for screen readers and search. */
const FORM = ".globo-formbuilder, .globo-app-extension, .pipedriveWebForms";
export function teamPages() {
  if (!OLD_PAGE() || !/^\/pages\//.test(window.location.pathname)) return;
  const main = document.querySelector("#MainContent");
  if (!main) return;
  main.addEventListener("click", (e) => {
    const a = e.target?.closest?.("a[href]");
    if (e.defaultPrevented || !a || !["", "#"].includes(a.getAttribute("href")) || a.closest(FORM) || a.matches("[role=button], [data-toggle], .slick-arrow")) return;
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
