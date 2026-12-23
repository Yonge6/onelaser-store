/* Which alternate view ("?view=os26") links between the new pages carry, so the whole new flow can be clicked through in
   a theme preview. Only an explicit preview counts: the address asked for the view and the page really is drawn with
   it. A page that has the new template as its own (assigned in the admin, or the default after launch) is a normal
   visit: it carries nothing and ends a preview remembered earlier in this tab, so links never put "?view=" over the
   template the admin chose for the next page. A page of the old theme (only the new menu and footer) keeps the view
   for a visitor who is in a preview in this tab, and in a draft theme's preview it always leads to the new pages: the
   machine pages are old-theme pages, and from one opened directly the menu led to the draft's old home and call page, as
   if somebody had put the old version back (the user, 12-20). A page that exists only in the new design ("os26-…" template assigned
   in the admin, e.g. the blog's topic pages) is never asked for with "?view=": it keeps a preview remembered in this tab,
   and in a draft theme's preview (draft: the theme shown is not the published one) it starts one, so its menu leads to
   the new home and listings and not to the draft's old pages. Kept by scripts/check-view-links.mjs. */
export function previewView({ search, suffix, oldPage, remembered, draft, onlyNew = false }) {
  if (oldPage) {
    const view = remembered || (draft ? "os26" : "");
    return { view, keep: view };
  }
  if (String(suffix || "").startsWith("os26-")) {
    const view = remembered || (draft ? "os26" : "");
    return { view, keep: view };
  }
  /* all collections, search and "page not found" have the new design in the theme's default template (no name to ask for):
     they keep a preview, like an old page, or their links would end it (onlyNew: said by entry.jsx for those three only,
     so the published home page still ends a preview) */
  if (onlyNew && !suffix) { const view = remembered || (draft ? "os26" : ""); return { view, keep: view }; }
  const asked = new URLSearchParams(search || "").get("view") || "";
  const view = asked && asked === suffix ? asked : "";
  return { view, keep: view };
}

/* An old page opened directly in a draft theme's preview goes on to its new version, where there is one: returns that
   view, or "". Never on the published theme or in the theme editor, and never when the address asks for a view itself:
   "?view=old" shows the draft's old page. Kept by scripts/check-view-links.mjs. */
export function draftView({ pathname, search, oldPage, draft, editor, kindOf }) {
  if (!oldPage || !draft || editor || new URLSearchParams(search || "").has("view")) return "";
  return linkView(pathname, "os26", kindOf);
}

/* Pages that have a new template of their own (templates/page.os26-….json): address → the view a link to it gets
   during a preview. Every such template must be listed here (scripts/check-view-links.mjs), or the menu's link to that
   page opens the old page in the draft. "os26-topic" is not a view to ask for: those pages exist only in the new design. */
/* Refurbished machines: the collection's address and the view its template is asked for with. The menu link is hidden
   while no machine is on sale (snippets/os26-data.liquid). */
export const REFURB_URL = "/collections/refurbished";
export const PAGE_VIEW = {
  [REFURB_URL]: "os26-refurb",
  "/pages/laser-cutter-engraving-settings-for-different-materials": "os26-settings",
  "/pages/contact-us": "os26-contact",
  "/pages/after-sales-service": "os26-ticket",
  "/pages/laser-engraving-community": "os26-community",
  "/pages/testimonials": "os26-stories",
  "/pages/onelaser-rewards": "os26-rewards",
  "/pages/partners": "os26-partners",
  "/pages/financing": "os26-financing",
  "/pages/payment-methods": "os26-payment",
  "/pages/about-us": "os26-about",
  "/pages/onelaser-loan-form": "os26-loan",
  "/pages/help-me-choose": "os26-finder",
  "/pages/reviews": "os26-reviews",
};

/* Which view a link gets while a preview of the new design runs ("os26"): the new home, listings and pages get "os26";
   a material, rotary or accessory product gets its own product template ("os26-material" / "os26-accessory"), and a
   page with a template of its own gets that one (PAGE_VIEW), or clicking one from the new menu or a listing in the
   draft opens the old page. Other products (machines) keep their own page. kindOf(handle) says "material",
   "accessory" or "". Kept by scripts/check-view-links.mjs. */
export function linkView(pathname, view, kindOf) {
  if (!view) return "";
  pathname = (pathname || "").replace(/(.)\/$/, "$1");
  const own = PAGE_VIEW[pathname];
  if (own) return view === "os26" ? own : "";
  const product = /\/products\/([^/?#]+)\/?$/.exec(pathname || "");
  if (product) {
    const kind = view === "os26" ? kindOf(decodeURIComponent(product[1])) : "";
    return kind ? `os26-${kind}` : "";
  }
  const newPage = pathname === "/" || pathname.startsWith("/collections/") || pathname === "/pages/sales-consultation" || pathname === "/blogs/topic" || pathname.startsWith("/blogs/topic/tagged/");
  return newPage ? view : "";
}
