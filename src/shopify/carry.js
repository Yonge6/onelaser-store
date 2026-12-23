/* What a visitor already filled in on a page drawn ahead of time, carried over when the script takes the page over
   (entry.jsx, mount). Text is put back as text; a choice (a ticked box, a picked option) is made again the way a
   visitor makes it (a click, a change event), so the page's own state follows. Review finding of 2026-12-13: the
   contact form lost the topic and the SMS box picked before the script arrived. A field the page came with filled (the
   search page's words) counts as typed in only when it was changed, also when it was emptied (12-21). Checked by scripts/check-carry.mjs. */
const FIELDS = "input[name]:not([type=hidden]):not([type=file]), textarea[name], select[name]"; // a chosen file cannot be put back by a script: the browser refuses (the ticket page keeps its fields off until the script is there)
const isBox = (f) => f.type === "checkbox";
const isList = (f) => f.tagName === "SELECT";
const startIndex = (f) => Math.max(0, [...f.options].findIndex((o) => o.defaultSelected));

/* Read before the page is drawn again. */
export function filled(el) {
  const fields = [...el.querySelectorAll(FIELDS)].filter((f) => f.type !== "radio" && f.type !== "file" && !f.matches?.(":disabled"));
  return {
    typed: fields.filter((f) => !isBox(f) && !isList(f) && f.value !== (f.defaultValue || "")).map((f) => [f.name, f.value]),
    boxes: fields.filter((f) => isBox(f) && f.checked !== f.defaultChecked).map((f) => [f.name, f.value, f.checked]),
    lists: fields.filter((f) => isList(f) && f.selectedIndex !== startIndex(f)).map((f) => [f.name, f.value]),
  };
}

/* Put back after the page is drawn again. `change` builds the event a list gets when the visitor picks an option. */
export function refill(el, { typed, boxes, lists }, change = () => new Event("change", { bubbles: true })) {
  const fields = [...el.querySelectorAll(FIELDS)];
  const named = (name) => fields.filter((f) => f.name === name);
  for (const [name, value] of typed) { const f = named(name).find((x) => !isBox(x) && !isList(x)); if (f && (!f.value || f.value === f.defaultValue)) f.value = value; }
  for (const [name, value, checked] of boxes) { const f = named(name).find((x) => isBox(x) && x.value === value); if (f && f.checked !== checked) f.click(); }
  for (const [name, value] of lists) {
    const f = named(name).find(isList);
    if (!f || f.value === value || ![...f.options].some((o) => o.value === value)) continue;
    f.value = value;
    f.dispatchEvent(change());
  }
}
