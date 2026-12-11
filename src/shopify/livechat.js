/* The store's live chat (Tidio, a Shopify app) has one way in: the shopping assistant. Its own round bubble is hidden;
   "Chat with our team now" in the assistant's replies shows and opens it, and closing the chat hides it again. A reply
   from the team while it is hidden opens it, so no message goes unseen. Without Tidio (the GitHub preview, or the app
   switched off) nothing changes: the assistant offers phone, booking and a support ticket only. While the bubble is
   hidden, the assistant pill and "back to top" take their usual places (html.os26-chat-in-assistant, shop.css). */
const W = typeof window !== "undefined";
let ready = false;
function setup() {
  const api = W && window.tidioChatApi;
  if (!api || ready) return;
  ready = true;
  api.hide();
  document.documentElement.classList.add("os26-chat-in-assistant");
  api.on("close", () => { api.hide(); document.documentElement.classList.remove("os26-chat-showing"); });
  api.on("messageFromOperator", () => showAndOpen(api));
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
