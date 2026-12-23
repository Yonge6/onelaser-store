/* What a visitor filled in before the script took a page over must still be there afterwards (src/shopify/carry.js):
   typed text, a ticked box and a picked option. Review finding of 2026-12-13: the contact form came back with the
   topic "Sales question" and the SMS box empty. Run: node scripts/check-carry.mjs */
import { readFileSync } from "node:fs";
import { filled, refill } from "../src/shopify/carry.js";

const fails = [];
const text = (name, value = "") => ({ tagName: "INPUT", type: "text", name, value });
const box = (name, value, checked = false) => { const f = { tagName: "INPUT", type: "checkbox", name, value, checked, defaultChecked: false, clicks: 0 }; f.click = () => { f.checked = !f.checked; f.clicks += 1; }; return f; };
const list = (name, values, picked = 0) => {
  const f = { tagName: "SELECT", type: "select-one", name, options: values.map((value) => ({ value, defaultSelected: false })), selectedIndex: picked, changes: 0 };
  Object.defineProperty(f, "value", { get: () => f.options[f.selectedIndex].value, set: (v) => { f.selectedIndex = f.options.findIndex((o) => o.value === v); } });
  f.dispatchEvent = () => { f.changes += 1; };
  return f;
};
const page = (fields) => ({ querySelectorAll: () => fields });
const TOPICS = ["Sales question", "Quote request", "Technical support"];

/* The contact form: name typed, topic picked, SMS box ticked, all before the script arrived. */
const old = [text("name", "Pat"), text("email"), list("topic", TOPICS, 2), box("sms_consent", "yes", true), box("colour", "red"), box("colour", "blue", true)];
const kept = filled(page(old));
const fresh = [text("name"), text("email"), list("topic", TOPICS), box("sms_consent", "yes"), box("colour", "red"), box("colour", "blue")];
refill(page(fresh), kept, () => ({}));
const [name, email, topic, sms, red, blue] = fresh;
if (name.value !== "Pat") fails.push("typed text was not carried over");
if (email.value !== "") fails.push("an empty field must stay empty");
if (topic.value !== "Technical support" || topic.changes !== 1) fails.push("a picked option must be picked again, with one change event (so the page's own state follows)");
if (!sms.checked || sms.clicks !== 1) fails.push("a ticked box must be ticked again with one click (so the page's own state follows)");
if (red.checked || !blue.checked) fails.push("of several boxes with one name, only the ticked one must be ticked again");

/* The search page comes with the words searched for: new words typed (or the field emptied) before the script stay. */
for (const now of ["rotary", ""]) {
  const was = { ...text("q", now), defaultValue: "laser" }, next = { ...text("q", "laser"), defaultValue: "laser" };
  refill(page([next]), filled(page([was])), () => ({}));
  if (next.value !== now) fails.push(`search words changed to "${now}" before the script came back as "${next.value}"`);
}
if (filled(page([{ ...text("q", "laser"), defaultValue: "laser" }])).typed.length) fails.push("a field nobody changed must carry nothing over");

/* Nothing touched: nothing to do, and no event may fire (a click would tick a box the visitor never ticked). */
const untouched = [text("name"), list("topic", TOPICS), box("sms_consent", "yes")];
const none = filled(page(untouched));
if (none.typed.length || none.boxes.length || none.lists.length) fails.push("an untouched form must carry nothing over");
refill(page(untouched), none, () => ({}));
if (untouched[1].changes || untouched[2].clicks) fails.push("an untouched form must get no event");

/* An option that is gone on the live page, and a field the live page already filled, are left alone. */
const gone = [list("topic", ["Sales question"]), text("name", "Sam")];
refill(page(gone), { typed: [["name", "Pat"]], boxes: [], lists: [["topic", "Technical support"]] }, () => ({}));
if (gone[0].value !== "Sales question" || gone[0].changes) fails.push("an option the live page does not have must not be picked");
if (gone[1].value !== "Sam") fails.push("a field the live page filled itself must keep its value");

/* A chosen file cannot be put back by a script (the browser throws), and a field that was off had nothing typed in. */
const file = { ...text("attachment_1", "C:\\fakepath\\a.jpg"), type: "file" }, off = { ...text("said", "x"), matches: (q) => q === ":disabled" };
if (filled(page([file, off])).typed.length) fails.push("a chosen file and a field that is switched off must not be carried over");
const fileNow = { ...text("attachment_1"), type: "file", get value() { return ""; }, set value(v) { throw new Error("InvalidStateError"); } };
try { refill(page([fileNow]), filled(page([file])), () => ({})); } catch { fails.push("putting the page back must never write into a file field"); }

const entry = readFileSync("src/shopify/entry.jsx", "utf8");
if (!/const before = filled\(el\);[\s\S]*createRoot\(el\)\.render[\s\S]*refill\(el, before\);/.test(entry)) fails.push("src/shopify/entry.jsx: mount() must read with filled(el) before drawing and put back with refill(el, before) after it");

if (fails.length) { console.error("carry-over check failed:\n  " + fails.join("\n  ")); process.exit(1); }
console.log("carry-over: typed text, ticked boxes and picked options survive the takeover");
