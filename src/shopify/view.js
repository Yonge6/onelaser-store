/* Which alternate view ("?view=os26") links between the new pages carry, so the whole new flow can be clicked through in
   a theme preview. Only an explicit preview counts: the address asked for the view and the page really is drawn with
   it. A page that has the new template as its own (assigned in the admin, or the default after launch) is a normal
   visit: it carries nothing and ends a preview remembered earlier in this tab, so links never put "?view=" over the
   template the admin chose for the next page. A page of the old theme (only the new menu and footer) keeps the view
   for a visitor who is in a preview in this tab. Kept by scripts/check-view-links.mjs. */
export function previewView({ search, suffix, oldPage, remembered }) {
  if (oldPage) return { view: remembered || "", keep: remembered || "" };
  const asked = new URLSearchParams(search || "").get("view") || "";
  const view = asked && asked === suffix ? asked : "";
  return { view, keep: view };
}
