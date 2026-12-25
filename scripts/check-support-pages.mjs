/* The Support pages (contact, community, testimonials, rewards, partners: src/pages/Contact.jsx, Community.jsx,
   Stories.jsx, Rewards.jsx, Partners.jsx) keep what the live pages offer. Checked in the pages the theme build draws
   ahead of time (shopify-theme/snippets/os26-pre-<page>.liquid, so run after scripts/shopify-theme.mjs):
   - every phone number, mailbox, link, picture and video of the live pages listed in KEEP is on the new page;
   - the SMS consent wording of the message form is the live form's, word for word (it is what the visitor agrees to
     and is sent along as the record), and the form sends the same fields to the same address;
   - the testimonials template still carries the store's own story form (the form app's block);
   - the rewards template still carries the loyalty app's page block (a signed-in customer's balance, rewards and
     check-in are the app's), the theme shows the new page only to visitors who are not signed in, and every rule and
     reward of the programme (EARN, REDEEM, REWARDS_FAQ in src/data/supportPages.js) is on the new page.
   With --live the rules, rewards and questions are also compared with the loyalty app's data on the live rewards page.
   With --live the consent wording, the form's address and its topics are also compared with www.1laser.com today.
   Fix: something of KEEP is missing → put it back on the page (src/data/supportPages.js), or take it out of KEEP when
        the team removed it from the live page;
        the consent wording differs → copy the live wording into SMS_CONSENT (src/data/supportPages.js) and LIVE_CONSENT
        here; never reword it. */
import { readFileSync, readdirSync } from "node:fs";
import { noteTicket, ticketBack, ticketJustSent, ticketUnsure, TICKET, TICKET_FORM, TICKET_TYPES, COMMUNITY_HERO, EARN, MESSAGE_HOOK, OWNERS_MADE, PARTNER_SIGNUP, PARTNER_VIDEOS, REDEEM, REWARDS_FAQ, TOPICS, WORKSHOP, smsConsentText } from "../src/data/supportPages.js";

const LIVE_URL = "https://www.1laser.com/pages/contact-us";
// read from the live contact page on 2026-12-13
const LIVE_CONSENT = "Yes, I agree to receive conversational text messages from OneLaser. Message types: one-to-one conversations with OneLaser sales and support staff about my inquiry, including product questions, quote follow-ups, order updates, call scheduling and technical support. No marketing messages. Message frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out. Consent is not a condition of purchase. See our Privacy Policy and SMS Terms.";
const LIVE_HOOK = "https://hooks.zapier.com/hooks/catch/20175189/3Vv3chg5Nb7EoroF/";
const LIVE_TOPICS = ["Sales question", "Quote request", "Order or shipping", "Technical support", "Other"];
const FIELDS = ["name", "email", "phone", "topic", "message", "sms_consent", "consent_text", "page_url", "website"];
const KEEP = {
  contact: ["tel:+16268004130", "(626) 800-4130", "mailto:cs@1laser.com", "mailto:sales@1laser.com", "mailto:bd@1laser.com", "/pages/after-sales-service",
    "/pages/sales-consultation", "/pages/laser-engraving-community", "/pages/privacy-policy", "/pages/sms-terms"],
  // the old page's own links, and the help desk's web form
  ticket: ["https://desk.zoho.com/support/WebToCase", "https://www.1laser.com/blogs/knowledge/faq", "tel:+16268004130", "mailto:cs@1laser.com"].map((x) => x.replace("https://www.1laser.com/blogs", "/blogs")),
  community: ["https://www.facebook.com/groups/onelaserofficial/", "https://www.facebook.com/onelaser.official", "/pages/partners", "/pages/testimonials",
    "One_Laser_Engraved_Wooden_Ornaments.jpg", "One_Laser_Engraved_Phone_Case.jpg", "One_Laser_Engraved_Wooden_Coasters.jpg", "One_Laser_Engraved_Leather.jpg", "One_Laser_Engraved_Leather-1.jpg",
    "One_Laser_Engraved_Logo.jpg", "One_Laser_Engraved_Pokemon_Card.jpg", "One_Laser_Engraved_Wood_Photo.jpg", "One_Laser_Engraved_Wood_Decoration.jpg", "One_Laser_Engraved_Wood_and_Acrylic_Photo.jpg",
    "Thumbnail_YT_OneLaser_the_one_laser_you_need.jpg", "Thumbnail_YT_OneLaser_XRF_Unboxing.jpg", "Thumbnail_YT_Unlock_Capabilities_of_the_XT_XRF.jpg", "Thumbnail_YT_OneLaser_X_Desktop_Laser.jpg",
    "What is the OneLaser Community?", "Is there a space for beginners?", "How can I get started as a OneLaser creator?"],
  stories: ["RxgWwJg5kAk-HD.jpg", "hydra_testimonial1.jpg", "OneLaser_Hydra_16_Gen2_review.jpg", "hydra_testimonial2.jpg", "list=PLs2zh-VtJKZIlNuyOBusoZl9SvN68aLDZ", 'id="share"',
    "5,000 OneLaser Points", "$100 off your next order of $1,000 or more"],
  // read from the live pages/partners on 2026-12-13 (its stock photos are left out on purpose)
  partners: ["https://af.uppromote.com/OneLaser/register", "/pages/laser-engraving-community", "What is OneLaser Partners?", "Who can join?",
    "b359fca95dc54780a117d9f85304768a", "203ce8a9168c45119a69845986bde53d", "50efec1ce107465891020f040c215d78", "CraftyKari", "Handcrafted by Trey", "MAKINGATHOME"],
  // pages/onelaser-rewards: sign-up and sign-in come back to the page; the programme's figures are checked below
  rewards: ["/account/register?return_url=%2Fpages%2Fonelaser-rewards", "/account/login?return_url=%2Fpages%2Fonelaser-rewards"],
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
/* Submit a ticket: a page of ours whose form is the help desk's web form, and no link to a ticket leads out of the store (the
   user, 12-23: "提交工单 怎么跳转了"). The copy in scripts/fixtures is the team's section with Zoho's form as it was generated. */
{
  const zoho = unescape(readFileSync("scripts/fixtures/zoho-after-sale.liquid", "utf8")).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
  const drawn = unescape(readFileSync("shopify-theme/snippets/os26-pre-ticket.liquid", "utf8"));
  if (!zoho.includes(`action="${TICKET_FORM.action}"`)) fails.push("TICKET_FORM.action is not the address of Zoho's form");
  for (const [k, v] of Object.entries(TICKET_FORM.hidden)) if (!zoho.includes(`name="${k}" value="${v}"`)) fails.push(`TICKET_FORM.hidden.${k} (src/data/supportPages.js) is not what Zoho's form sends: tickets would be refused`);
  for (const { value } of TICKET_TYPES) if (!zoho.includes(`<option value="${value}">`)) fails.push(`TICKET_TYPES: "${value}" is not a classification of Zoho's form`);
  const named = [...new Set([...zoho.slice(zoho.indexOf("<form")).matchAll(/\sname="([^"]+)"/g)].map((m) => m[1]))].filter((n) => n !== "zsCaptchaImage" && !/^zsWebToCase_/.test(n));
  if (named.length < 15) fails.push("the fields of Zoho's form were not found in scripts/fixtures/zoho-after-sale.liquid");
  for (const n of named) if (!drawn.includes(` name="${n}"`)) fails.push(`ticket page: Zoho's field "${n}" is missing (src/pages/Ticket.jsx)`);
  if (!/<form[^>]*enctype="multipart\/form-data"/i.test(drawn) || !/<form[^>]*method="post"/.test(drawn)) fails.push("ticket page: the form must be sent as multipart/form-data by post, or the files are lost");
  if (!/<button[^>]*type="submit"[^>]*disabled=""/.test(drawn) && !/<button[^>]*disabled=""[^>]*type="submit"/.test(drawn)) fails.push("ticket page as drawn ahead of time: the send button is off until the script is in charge");
  /* gpt-review 12-23 (blocked): what was filled in before the script came was lost, a refused code request counted as a code,
     "#123456789" lost its last digit, and a wrong code still said "we got your ticket". */
  if (!/<fieldset[^>]*class="tk-all"[^>]*disabled=""|<fieldset[^>]*disabled=""[^>]*class="tk-all"/.test(drawn)) fails.push("ticket page as drawn ahead of time: every field is off until the script is in charge (<fieldset className=\"tk-all\" disabled={!ready}>)");
  if (/name="Order Number"[^>]*maxlength|maxlength[^>]*name="Order Number"/i.test(drawn)) fails.push("ticket page: no maxLength on the order number: a pasted \"#123456789\" loses its last digit; count the digits instead");
  const page = readFileSync("src/pages/Ticket.jsx", "utf8");
  if (!/r\.ok \? r\.json\(\) : null/.test(page) || !/c\?\.captchaUrl && c\.captchaDigest \?/.test(page) || !/onError=\{\(\) => setCode\(false\)\}/.test(page)) fails.push("src/pages/Ticket.jsx: a code counts only when the answer is ok, has picture and digest, and the picture loads");
  if (!/if \(bad \|\| \(SHOP && !code\)\)/.test(page) || !/\{SHOP && <div className="sup-wide tk-code">/.test(page)) fails.push("src/pages/Ticket.jsx: the design preview has no code to type and must not ask for one");
  const kept = new Map(), said = { type: "hardware", machine: "XRF", said: "x", files: false, fields: {} }, at = (ref, host = "1laser.com") => { globalThis.document = { referrer: ref }; globalThis.window = { location: { hostname: host } }; };
  globalThis.sessionStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) };
  let opened = "navigate"; Object.defineProperty(globalThis, "performance", { value: { getEntriesByType: () => [{ type: opened }] }, configurable: true });
  /* Through Zoho the browser tells only our address; a link of ours tells the whole address of the ticket page (gpt-review 12-23:
     the logo pressed while the files were going out said "we got your ticket" and threw the draft away). */
  const TICKET_PAGE = "https://www.1laser.com/pages/after-sales-service";
  for (const [name, ref, want, how] of [["straight from our form", "https://www.1laser.com/", true], ["by a link on the ticket page", TICKET_PAGE, false], ["from Zoho's error page", "https://desk.zoho.com/", false], ["typed in or without a word", "", false], ["with the Back button", "https://www.1laser.com/", false, "back_forward"]]) {
    kept.clear(); at(ref); opened = how || "navigate"; noteTicket(said);
    if (ticketJustSent() !== want) fails.push(`home page after a ticket, reached ${name}: it must ${want ? "" : "not "}say that the ticket is in`);
    at("https://www.1laser.com/"); opened = "navigate"; if (ticketJustSent()) fails.push(`home page after a ticket (${name}): said twice, or on the second visit`);
    const back = ticketBack();
    if (want ? !back?.done || back.draft : back?.draft?.said !== "x" || !back.unsure) fails.push(`ticket page after that (${name}): ${want ? "the ticket is in, nothing to send again" : "what was filled in is kept, and nobody knows whether it was sent"}`);
    if (ticketBack()) fails.push("ticketBack answers once");
  }
  at("https://www.1laser.com/"); if (ticketJustSent()) fails.push("home page without a ticket must not say that one is in");
  noteTicket(said); ticketUnsure(); if (ticketJustSent()) fails.push("a ticket whose sending was left or stopped must not be said to be in");
  kept.clear(); noteTicket(said); if (ticketBack()?.draft?.said !== "x" || ticketBack()) fails.push("back on the ticket page after a wrong code, what was filled in comes back, once");
  { const real = Date.now; noteTicket(said); Date.now = () => real() + 3700000; if (ticketBack()) fails.push("a draft holds a name and a phone number: it is not kept longer than an hour"); Date.now = real; }
  if (!/if \(!e\.persisted \|\| !sent\.current\) return;/.test(page) || !/if \(now\?\.done\)/.test(page)) fails.push("src/pages/Ticket.jsx: the Back button says something only about a ticket that was on its way, and never \"not sent\" about one that is in");
  if (!/onClick=\{stop\}/.test(page) || !/e\.key === "Escape"\) stop\(\)/.test(page) || !/addEventListener\("click", leave\)/.test(page) || !/inert=\{busy\}/.test(page)) fails.push("src/pages/Ticket.jsx: while a ticket is going out the fields rest (inert), there is a way back (Stop and edit, Escape), and following a link makes it unsure");
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
  for (const f of [...walk("src"), ...walk("shopify-theme/snippets"), ...walk("shopify-theme/sections")]) if (readFileSync(f, "utf8").includes("zohodesk.1laser.com")) fails.push(`${f}: a link leads out to the help desk's site: use TICKET ("${TICKET}")`);
}
/* Community: every project picture is on the page as drawn, owners' projects carry their maker's name, the hero
   only uses the team's own pictures, and no machine is named that is not one of ours. */
{
  const drawn = unescape(readFileSync("shopify-theme/snippets/os26-pre-community.liquid", "utf8"));
  // card by card (the hero's pictures are not cards: they cannot stand in for a missing one)
  const cards = [...drawn.matchAll(/<li[^>]*>\s*<figure>[\s\S]*?<\/figure>\s*<\/li>/g)].map((m) => m[0]);
  const card = (file) => cards.find((c) => c.includes(`/${file}?`)) || "";
  for (const [file, maker] of OWNERS_MADE) if (!card(file).includes(`by ${maker}<`)) fails.push(`community page: no card shows ${file} with "by ${maker}" under it`);
  for (const [file, , machine, shape] of WORKSHOP) {
    if (!card(file)) fails.push(`community page: no card shows ${file}`);
    else if (machine && !card(file).includes(`OneLaser ${machine}<`)) fails.push(`community page: the card of ${file} does not name its machine "OneLaser ${machine}"`);
    if (machine && !["XRF", "Hydra", "VertiGo", "Cobra"].includes(machine)) fails.push(`community page: ${file} names an unknown machine "${machine}"`);
    if (shape && shape !== "square") fails.push(`community page: ${file} has shape "${shape}" (only "square" or none)`);
  }
  for (const file of COMMUNITY_HERO) if (!WORKSHOP.some(([f]) => f === file)) fails.push(`community page: hero picture ${file} is not one of the team's own (WORKSHOP)`);
}
/* Rewards: every rule, reward and question of the programme is on the page as drawn, in the app's figures. */
{
  const drawn = text(readFileSync("shopify-theme/snippets/os26-pre-rewards.liquid", "utf8"));
  const n = (x) => x.toLocaleString("en-US");
  for (const [rule, points] of EARN) if (rule !== "Complete an order" && !drawn.includes(`+${n(points)} points`)) fails.push(`rewards page: "${rule}" (+${n(points)} points) is not shown`);
  if (!drawn.includes("1 point per $1")) fails.push('rewards page: "Complete an order" (1 point per $1) is not shown');
  for (const [points, off, min] of REDEEM) if (!drawn.includes(`$${n(off)}off`) || !drawn.includes(`on orders of $${n(min)}+`) || !drawn.includes(`${n(points)} points`)) fails.push(`rewards page: the reward of ${n(points)} points ($${n(off)} off orders of $${n(min)}+) is not shown`);
  for (const [q, a] of REWARDS_FAQ) if (!drawn.includes(text(q)) || !drawn.includes(text(a))) fails.push(`rewards page: the programme's question "${q}" or its answer is missing or reworded`);
  const rtpl = readFileSync("shopify-theme/templates/page.os26-rewards.json", "utf8");
  if (!rtpl.includes("shopify://apps/bon-loyalty/blocks/loyalty-page-block/")) fails.push("templates/page.os26-rewards.json lost the loyalty app's page block: signed-in customers would no longer see their points");
  const info = readFileSync("shopify-theme/sections/os26-info.liquid", "utf8");
  if (!/when 'os26-rewards'[\s\S]*?unless customer[\s\S]*?os26-pre-rewards[\s\S]*?endunless/.test(info)) fails.push("sections/os26-info.liquid: the new rewards page must be drawn only for visitors who are not signed in ({%- unless customer -%}): a customer gets the app's own page");
  /* the rule hiding the app's block for visitors stays outside #os26-page: the page script replaces what is inside it
     (a review finding of 2026-12-14: inside, the block showed under the new page once the script ran) */
  const outside = info.split(/<\/div>\s*$/m)[1] || info.slice(info.lastIndexOf("</div>"));
  if (!/unless customer[\s\S]*?\.tt_os26-rewards #MainContent > \.shopify-section ~ \.shopify-section \{ display: none; \}/.test(outside)) fails.push("sections/os26-info.liquid: the rule that hides the loyalty app's block for visitors must sit after the closing </div> of #os26-page (the page script replaces what is inside it)");
  const data = readFileSync("shopify-theme/snippets/os26-data.liquid", "utf8");
  if (!/'os26-rewards'[\s\S]*?unless customer[\s\S]*?assign os26_page = 'rewards'/.test(data)) fails.push("snippets/os26-data.liquid: the page script may take over the rewards page only when no customer is signed in");
}
if (PARTNER_SIGNUP !== "https://af.uppromote.com/OneLaser/register" || PARTNER_VIDEOS.length !== 3) fails.push("partners page: the sign-up address or the creators' videos changed (src/data/supportPages.js)");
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
  /* the loyalty app's own data on the live rewards page */
  const rw = await (await fetch("https://www.1laser.com/pages/onelaser-rewards")).text();
  const appData = (name) => {
    const at = rw.indexOf(`var ${name} = `);
    if (at < 0) return null;
    const start = at + `var ${name} = `.length;
    let depth = 0, quoted = false;
    for (let j = start; j < rw.length; j++) {
      const c = rw[j];
      if (quoted) { if (c === "\\") j++; else if (c === '"') quoted = false; }
      else if (c === '"') quoted = true;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) return JSON.parse(rw.slice(start, j + 1));
    }
    return null;
  };
  const lp = appData("bonLpInfo"), page = appData("bonLoyaltyPageInfo");
  if (!lp || !page) fails.push("the live rewards page no longer carries the loyalty app's data (bonLpInfo, bonLoyaltyPageInfo): read the page again");
  else {
    const earn = lp.earningBeforeLogin.data.map((r) => [r.name, r.type === 1 ? r.extension?.extension?.point : r.reward_value]);
    const ours = EARN.map(([rule, points]) => [rule, points]);
    if (JSON.stringify([...earn].sort()) !== JSON.stringify([...ours].sort())) fails.push(`the loyalty app's ways to earn changed:\n    app:  ${JSON.stringify(earn)}\n    ours: ${JSON.stringify(ours)}`);
    const redeem = lp.redeemBeforeLogin.data.filter((r) => r.is_active).map((r) => [r.reward_value, r.money_value, r.min_purchase]);
    if (JSON.stringify(redeem) !== JSON.stringify(REDEEM)) fails.push(`the loyalty app's rewards changed:\n    app:  ${JSON.stringify(redeem)}\n    ours: ${JSON.stringify(REDEEM)}`);
    const faq = page.data[0].displayed_text_configs_json.faqs.list.map((f) => [f.question.trim(), f.answer.trim()]);
    if (JSON.stringify(faq) !== JSON.stringify(REWARDS_FAQ)) fails.push("the loyalty app's questions and answers changed: copy them into REWARDS_FAQ (src/data/supportPages.js) and translate them");
  }
  if (!fails.length) console.log(`support pages: consent wording, form address and topics equal ${LIVE_URL} today; the rewards rules, rewards and questions equal the loyalty app's`);
}
/* The form app lays its fields on a layer of 100; the menu bar is on 40. Wherever one of its forms is drawn, its box keeps
   those layers to itself (isolation), or the fields show through the bar while scrolling and take its taps (seen on the
   testimonials page on a phone, 12-24; on the old pages before). */
for (const [f, where] of [["src/support.css", ".tt_os26-stories"], ["src/shopify/pages.css", "#MainContent"]]) {
  const rule = readFileSync(f, "utf8").split("\n").find((l) => l.startsWith(where) && /\.globo-formbuilder \{/.test(l)) || "";
  if (!/position: relative; z-index: 0; isolation: isolate;/.test(rule)) fails.push(`${f}: the form app's box (${where} … .globo-formbuilder) must keep its layers to itself: "position: relative; z-index: 0; isolation: isolate;"`);
}
if (fails.length) { console.error(`\n[support pages] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-support-pages.mjs for the fix)`); process.exit(1); }
console.log(`support pages: ${Object.values(KEEP).flat().length} items of the live pages kept, consent wording word for word, story form in the template`);
