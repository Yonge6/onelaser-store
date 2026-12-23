/* The full stylesheet comes without holding the page back (snippets/os26-css.liquid). The page script draws things the first
   part knows nothing about (popups, the list of options over the page, the assistant), so it starts once the full one applies: at once
   when it is already there. Without it a sheet of options would lie at the end of the page while the page behind it is held still
   (gpt-review 12-23), so nothing starts before: a stylesheet that fails, or does not answer for half a minute, is asked for again until
   it is there. Until then the page is what the theme drew: readable, its links and the store's own forms work. */
const HANGS = 30000;
export function whenStyled(start, doc = document, wait = setTimeout) {
  const link = doc.querySelector("link[data-os26-full]");
  if (!link || link.media === "all") { start(); return; }
  let begun = false;
  const go = () => { if (!begun) { begun = true; start(); } };
  const watch = (el, n) => {
    let over = false;
    const next = (ms) => { if (over || begun) return; over = true; wait(() => { if (!begun) again(n + 1); }, ms); };
    el.addEventListener("load", () => { el.media = "all"; go(); }, { once: true });
    if (el.dataset?.os26Failed) next(0); // it failed before this script was here: that event is not coming again (snippets/os26-css.liquid)
    else { el.addEventListener("error", () => { if (el !== link) el.remove?.(); next(n < 2 ? 800 : 5000); }, { once: true }); wait(() => next(0), HANGS); }
  };
  const again = (n) => {
    const el = doc.createElement("link");
    el.rel = "stylesheet";
    el.href = `${link.href}${link.href.includes("?") ? "&" : "?"}again=${n}`;
    watch(el, n);
    link.after(el);
  };
  watch(link, 0);
}
