/* The product a page is about, from its address. A product that is still a draft is previewed at /products_preview: its own
   address stands in the page's canonical link. Everything that asks "which product is this" asks here (scripts/check-soon.mjs). */
export function productHandle() {
  if (typeof window === "undefined") return "";
  const here = window.location.pathname || "";
  const path = (/\/products_preview\/?$/.test(here) && (document.querySelector('link[rel="canonical"]')?.href || document.querySelector("product-info[data-url]")?.dataset.url)) || here;
  return decodeURIComponent((path.match(/\/products\/([^/?#]+)/) || [])[1] || "");
}
