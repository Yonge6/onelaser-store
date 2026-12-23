// The store's live chat (Tidio) has one way in, the shopping assistant (the team asked: one button in the corner, and
// "Talk to a person" opens the chat). Fails the build when:
//  - src/shopify/livechat.js no longer hides Tidio's own bubble, or no longer hides it again when the chat is closed;
//  - Tidio's automatic greeting brings its bubble back over the assistant (tried out here with a stand-in for Tidio),
//    or an answer to a visitor who wrote no longer opens the chat;
//  - the assistant's "Talk to a person" button stops opening the chat directly;
//  - a reply about reaching a person (sales, support, "didn't catch that") loses the "Chat with our team now" button.
// Fix: keep api.hide() / on("close") in livechat.js, the openLiveChat() line at the top of ask() and withChat([...])
// around the links of those replies in src/components/Assistant.jsx.
// Usage: node scripts/check-live-chat.mjs [path to Assistant.jsx, for testing this check on a copy]
import fs from "fs";
const bad = [];
const chat = fs.readFileSync("src/shopify/livechat.js", "utf8");
if (!/api\.hide\(\)/.test(chat)) bad.push("src/shopify/livechat.js: Tidio's own bubble is no longer hidden (api.hide())");
if (!/on\("close",\s*\(\)\s*=>\s*\{?\s*api\.hide\(\)/.test(chat)) bad.push('src/shopify/livechat.js: closing the chat no longer hides it again (api.on("close", () => api.hide()))');
/* livechat.js run with a stand-in for Tidio: which messages bring the chat on screen. */
{
  const on = {}, store = {}; let shown = 0;
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  globalThis.document = { documentElement: { classList: { add() {}, remove() {} } }, addEventListener() {}, getElementById: () => null };
  globalThis.window = { tidioChatApi: { readyEventWasFired: true, on: (n, f) => { on[n] = f; }, hide() {}, show() { shown++; }, open() {} } };
  await import("../src/shopify/livechat.js");
  on.messageFromOperator?.("Hi there! We are currently offline");
  if (shown) bad.push("src/shopify/livechat.js: Tidio's automatic greeting shows its bubble in place of the assistant; open the chat on messageFromOperator only when wroteLately()");
  on.messageFromVisitor?.("hello"); on.messageFromOperator?.("an answer");
  if (!shown) bad.push("src/shopify/livechat.js: a team answer to a visitor who wrote in the chat no longer opens it");
}
const file = process.argv[2] || "src/components/Assistant.jsx";
const as = fs.readFileSync(file, "utf8");
const askFn = (as.match(/const ask = \(q, typed = false\) => \{[\s\S]*?\n  \};/) || [""])[0];
if (!/q === "Talk to a person" && liveChatOn\(\)\) \{[^}]*openLiveChat\(\)/.test(askFn)) bad.push(`${file}: the "Talk to a person" button must open the live chat directly (top of ask())`);
const need = [
  ["the sales reply (person, human, call…)", /const personReply = \(\) => [^\n]*withChat\(\[[\s\S]*has\(s, \["person", "human"[^\n]*\n[^\n]*personReply\(\)/],
  ["the support reply", /faq\("How does support"\), links: withChat\(/],
  ['the "didn\'t catch that" reply', /Sorry, I didn't catch that[^\n]*links: withChat\(/],
  ["the Knowledge Base support reply", /Our U\.S\. support team can help[^\n]*links: withChat\(/],
];
for (const [name, re] of need) if (!re.test(as)) bad.push(`${file}: ${name} lost the live chat button; wrap its links in withChat([...])`);
if (!/u === CHAT \?[^:]*openLiveChat\(\)/.test(as)) bad.push(`${file}: the CHAT link is no longer drawn as a button that opens the live chat`);
if (bad.length) { console.error("[live chat] The assistant is the one way into the store's live chat:\n  " + bad.join("\n  ")); process.exit(1); }
console.log('live chat: one way in, through the assistant (bubble hidden, "Talk to a person" opens it, 4 replies offer it).');
process.exit(0); // livechat.js keeps looking for the open chat for up to 3 s
