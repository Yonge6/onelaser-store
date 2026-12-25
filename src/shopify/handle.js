/* The product a page is about, from its address. A product that is still a draft is previewed at /products_preview: its own
   address stands in the page's canonical link. Everything that asks "which product is this" asks here (scripts/check-soon.mjs). */
export function productHandle() {
  if (typeof window === "undefined") return "";
  const here = window.location.pathname || "";
  const at = (path) => (String(path || "").match(/\/products\/([^/?#]+)/) || [])[1] || "";
  // without a usable canonical link (none, empty, or the preview's own address): the address the buy box carries
  return decodeURIComponent(/\/products_preview\/?$/.test(here) ? at(document.querySelector('link[rel="canonical"]')?.href) || at(document.querySelector("product-info[data-url]")?.dataset.url) : at(here));
}
