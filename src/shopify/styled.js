/* The full stylesheet comes without holding the page back (snippets/os26-css.liquid). The page script draws things the first
   part knows nothing about (popups, the assistant), so it starts once the full one applies: at once when it is already
   there. A stylesheet that fails is asked for once more; the page works without it rather than not at all. */
export function whenStyled(start, doc = document, wait = setTimeout) {
  const link = doc.querySelector("link[data-os26-full]");
  if (!link || link.media === "all") { start(); return; }
  let begun = false;
  const go = () => { if (!begun) { begun = true; start(); } };
  const retry = () => {
    const again = doc.createElement("link");
    again.rel = "stylesheet";
    again.href = `${link.href}${link.href.includes("?") ? "&" : "?"}again=1`;
    again.addEventListener("load", go, { once: true });
    again.addEventListener("error", go, { once: true });
    link.after(again);
  };
  link.addEventListener("load", () => { link.media = "all"; go(); }, { once: true });
  if (link.dataset?.os26Failed) retry(); // it failed before this script was here: that event is not coming again (snippets/os26-css.liquid)
  else link.addEventListener("error", retry, { once: true });
  wait(go, 12000);
}
