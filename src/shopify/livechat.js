/* The store's live chat (Tidio, a Shopify app) has one way in: the shopping assistant. Its own round bubble is hidden;
   "Chat with our team now" in the assistant's replies shows and opens it, and closing the chat hides it again. A reply
   from the team while it is hidden opens it, so no answer goes unseen, but only for a visitor who wrote in the chat
   lately: Tidio reports its own automatic greeting ("We are currently offline…") as a team message too, and that must
   never bring its bubble back in place of the assistant. Without Tidio (the GitHub preview, or the app
   switched off) nothing changes: the assistant offers phone, booking and a support ticket only. While the bubble is
   hidden, the assistant pill and "back to top" take their usual places (html.os26-chat-in-assistant, shop.css). */
const W = typeof window !== "undefined";
let ready = false;
/* When the visitor last wrote in the live chat. Remembered across pages for 14 days, long enough for an answer after a weekend. */
const WROTE_KEY = "os26-live-chat-wrote";
const KEEP = 14 * 24 * 3600 * 1000;
let wrote = 0;
function noteWrote() {
  wrote = Date.now();
  try { localStorage.setItem(WROTE_KEY, String(wrote)); } catch { /* private mode: remembered for this page only */ }
}
function wroteLately() {
  let at = wrote;
  try { at = Math.max(at, Number(localStorage.getItem(WROTE_KEY)) || 0); } catch { /* private mode */ }
  return Date.now() - at < KEEP;
}
function setup() {
  const api = W && window.tidioChatApi;
  if (!api || ready) return;
  ready = true;
  api.hide();
  document.documentElement.classList.add("os26-chat-in-assistant");
  api.on("close", () => { api.hide(); document.documentElement.classList.remove("os26-chat-showing"); });
  api.on("messageFromVisitor", noteWrote);
  api.on("messageFromOperator", () => { if (wroteLately()) showAndOpen(api); });
}
/* Tidio's script may arrive before or after ours, and may be on the page before it is ready for commands. */
if (W) {
  const api = window.tidioChatApi;
  if (api && api.readyEventWasFired) setup();
  else if (api && api.on) api.on("ready", setup);
  document.addEventListener("tidioChat-ready", setup);
}
/* Tidio ignores open() until the widget it was asked to show is on screen, so open() is repeated (every 150 ms, for up
   to 3 s) until its chat window reports itself open. */
function isOpen() {
  const b = document.getElementById("tidio-chat")?.shadowRoot?.getElementById("button");
  return !!b && /\bchat-open\b/.test(b.className);
}
function showAndOpen(api) {
  document.documentElement.classList.add("os26-chat-showing"); // the assistant pill steps aside meanwhile (shop.css)
  api.show();
  let tries = 0;
  const step = () => { if (isOpen() || tries++ > 20) return; api.open(); setTimeout(step, 150); };
  setTimeout(step, 50);
}
/** True once the store's live chat is on the page and ready to open. */
export const liveChatOn = () => ready;
/** Opens the live chat window; false when there is none. */
export function openLiveChat() {
  const api = W && window.tidioChatApi;
  if (!ready || !api) return false;
  showAndOpen(api);
  return true;
}
