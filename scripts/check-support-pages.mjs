/* The Support pages (contact, community, testimonials: src/pages/Contact.jsx, Community.jsx, Stories.jsx) keep what the
   live pages offer. Checked in the pages the theme build draws ahead of time (shopify-theme/snippets/os26-pre-contact,
   -community, -stories.liquid, so run after scripts/shopify-theme.mjs):
   - every phone number, mailbox, link, picture and video of the live pages listed in KEEP is on the new page;
   - the SMS consent wording of the message form is the live form's, word for word (it is what the visitor agrees to
     and is sent along as the record), and the form sends the same fields to the same address;
   - the testimonials template still carries the store's own story form (the form app's block).
   With --live the consent wording, the form's address and its topics are also compared with www.1laser.com today.
   Fix: something of KEEP is missing → put it back on the page (src/data/supportPages.js), or take it out of KEEP when
        the team removed it from the live page;
        the consent wording differs → copy the live wording into SMS_CONSENT (src/data/supportPages.js) and LIVE_CONSENT
        here; never reword it. */
import { readFileSync } from "node:fs";
import { MESSAGE_HOOK, TOPICS, smsConsentText } from "../src/data/supportPages.js";

const LIVE_URL = "https://www.1laser.com/pages/contact-us";
// read from the live contact page on 2026-12-13
const LIVE_CONSENT = "Yes, I agree to receive conversational text messages from OneLaser. Message types: one-to-one conversations with OneLaser sales and support staff about my inquiry, including product questions, quote follow-ups, order updates, call scheduling and technical support. No marketing messages. Message frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out. Consent is not a condition of purchase. See our Privacy Policy and SMS Terms.";
const LIVE_HOOK = "https://hooks.zapier.com/hooks/catch/20175189/3Vv3chg5Nb7EoroF/";
const LIVE_TOPICS = ["Sales question", "Quote request", "Order or shipping", "Technical support", "Other"];
const FIELDS = ["name", "email", "phone", "topic", "message", "sms_consent", "consent_text", "page_url", "website"];
const KEEP = {
  contact: ["tel:+16268004130", "626-800-4130", "mailto:cs@1laser.com", "mailto:sales@1laser.com", "mailto:bd@1laser.com", "https://zohodesk.1laser.com/portal/en/newticket",
    "/pages/sales-consultation", "/pages/laser-engraving-community", "/pages/privacy-policy", "/pages/sms-terms"],
  community: ["https://www.facebook.com/groups/onelaserofficial/", "https://www.facebook.com/onelaser.official", "/pages/partners", "/pages/testimonials",
    "One_Laser_Engraved_Wooden_Ornaments.jpg", "One_Laser_Engraved_Phone_Case.jpg", "One_Laser_Engraved_Wooden_Coasters.jpg", "One_Laser_Engraved_Leather.jpg", "One_Laser_Engraved_Leather-1.jpg",
    "One_Laser_Engraved_Logo.jpg", "One_Laser_Engraved_Pokemon_Card.jpg", "One_Laser_Engraved_Wood_Photo.jpg", "One_Laser_Engraved_Wood_Decoration.jpg", "One_Laser_Engraved_Wood_and_Acrylic_Photo.jpg",
    "Thumbnail_YT_OneLaser_the_one_laser_you_need.jpg", "Thumbnail_YT_OneLaser_XRF_Unboxing.jpg", "Thumbnail_YT_Unlock_Capabilities_of_the_XT_XRF.jpg", "Thumbnail_YT_OneLaser_X_Desktop_Laser.jpg",
    "What is the OneLaser Community?", "Is there a space for beginners?", "How can I get started as a OneLaser creator?"],
  stories: ["RxgWwJg5kAk-HD.jpg", "hydra_testimonial1.jpg", "OneLaser_Hydra_16_Gen2_review.jpg", "hydra_testimonial2.jpg", "list=PLs2zh-VtJKZIlNuyOBusoZl9SvN68aLDZ", 'id="share"',
    "5,000 OneLaser Points", "$100 off your next order of $1,000 or more"],
};

const fails = [];
const unescape = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const text = (html) => unescape(html.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
for (const [page, list] of Object.entries(KEEP)) {
  let drawn = "";
  try { drawn = unescape(readFileSync(`shopify-theme/snippets/os26-pre-${page}.liquid`, "utf8")); } catch { fails.push(`shopify-theme/snippets/os26-pre-${page}.liquid is missing: run node scripts/shopify-theme.mjs first`); continue; }
  for (const item of list) if (!drawn.includes(item)) fails.push(`${page} page: "${item}" of the live page is no longer on the new page`);
  if ((drawn.match(/<h1[\s>]/g) || []).length !== 1) fails.push(`${page} page: must have exactly one <h1>`);
  if (page === "contact" && !text(drawn).includes(LIVE_CONSENT)) fails.push("contact page: the SMS consent wording drawn on the page is not the live form's, word for word");
}
if (smsConsentText !== LIVE_CONSENT) fails.push("SMS_CONSENT (src/data/supportPages.js) differs from the live form's wording (LIVE_CONSENT in this check)");
if (MESSAGE_HOOK !== LIVE_HOOK) fails.push("MESSAGE_HOOK (src/data/supportPages.js) is not the live form's address: messages would not reach the team");
if (JSON.stringify(TOPICS) !== JSON.stringify(LIVE_TOPICS)) fails.push("TOPICS (src/data/supportPages.js) differ from the live form's topics (the team's inbox rules read them in English)");
const form = readFileSync("src/pages/Contact.jsx", "utf8");
for (const f of FIELDS) if (!form.includes(`body.append("${f}"`)) fails.push(`src/pages/Contact.jsx no longer sends the field "${f}" the live form sends`);
if (!/SHOP \? fetch\(MESSAGE_HOOK, \{ method: "POST", body \}\)\.then\(received\)/.test(form)) fails.push("src/pages/Contact.jsx must post to MESSAGE_HOOK only in the store, and read the answer (SHOP ? fetch(MESSAGE_HOOK, { method: \"POST\", body }).then(received)): the design preview sends nothing");
/* Two review findings of 2026-12-13, kept from coming back. */
if (form.includes("no-cors")) fails.push('src/pages/Contact.jsx: do not send with mode "no-cors": the answer cannot be read then, and a refused message would be shown as sent. Leave the mode out and check res.ok');
if (!/const received = \(res\) => \{ if \(!res\.ok\) throw/.test(form)) fails.push("src/pages/Contact.jsx: `received` must throw when the answer is not ok, so the form keeps what was typed and shows the failure");
const drawnForm = /<form[^>]*id="send-message"[\s\S]*?<\/form>/.exec(readFileSync("shopify-theme/snippets/os26-pre-contact.liquid", "utf8"))?.[0] || "";
if (!/<form[^>]*method="post"/.test(drawnForm)) fails.push('contact page as drawn ahead of time: the message form needs method="post" (src/pages/Contact.jsx), or a browser sending it before the script loads puts the name, email and message into the address');
if (!/<button[^>]*type="submit"[^>]*disabled=""/.test(drawnForm) && !/<button[^>]*disabled=""[^>]*type="submit"/.test(drawnForm)) fails.push("contact page as drawn ahead of time: the send button must be off until the script is in charge (`disabled={!ready || …}` in src/pages/Contact.jsx)");
if (!/<fieldset className="sup-lock" disabled=\{state\.kind === "busy"\}>/.test(form)) fails.push('src/pages/Contact.jsx: the fields must be locked while a message is on its way (<fieldset className="sup-lock" disabled={state.kind === "busy"}>): text added after the click would be cleared without having been sent');
const tpl = readFileSync("shopify-theme/templates/page.os26-stories.json", "utf8");
if (!tpl.includes("powerful-form-builder") || !tpl.includes('data-id=\\"OTU0OTY=\\"')) fails.push("templates/page.os26-stories.json lost the store's story form (the form app's block with data-id OTU0OTY=)");

if (process.argv.includes("--live")) {
  const html = await (await fetch(LIVE_URL)).text();
  const liveConsent = text(/id="olf-sms-text">([\s\S]*?)<\/span>/.exec(html)?.[1] || "");
  if (!liveConsent) fails.push(`${LIVE_URL}: the message form's consent text (#olf-sms-text) was not found: the live form changed, read the page again`);
  else if (liveConsent !== LIVE_CONSENT) fails.push(`the live consent wording changed:\n    live: ${liveConsent}\n    ours: ${LIVE_CONSENT}`);
  if (!html.includes(LIVE_HOOK)) fails.push(`${LIVE_URL} no longer posts to ${LIVE_HOOK}: read the live form's address again`);
  const liveTopics = [...(/<select id="olf-topic"[^>]*>([\s\S]*?)<\/select>/.exec(html)?.[1] || "").matchAll(/<option>([^<]+)<\/option>/g)].map((m) => unescape(m[1]));
  if (JSON.stringify(liveTopics) !== JSON.stringify(LIVE_TOPICS)) fails.push(`the live form's topics changed: ${JSON.stringify(liveTopics)}`);
  if (!fails.length) console.log(`support pages: consent wording, form address and topics equal ${LIVE_URL} today`);
}
if (fails.length) { console.error(`\n[support pages] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-support-pages.mjs for the fix)`); process.exit(1); }
console.log(`support pages: ${Object.values(KEEP).flat().length} items of the live pages kept, consent wording word for word, story form in the template`);
