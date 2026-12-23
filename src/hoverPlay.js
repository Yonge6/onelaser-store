/* A video card plays without sound while the mouse is over it (the user, 12-23: "鼠标放上去 可以预览播放。所有产品购买页和首页的视频都可以
   这么展示"). One file for every kind of card, so all of them behave alike:
   - cards of a YouTube video: ours say so themselves (data-peek="<video id>", data-peek-start, data-peek-x: which part of a
     tall card's film shows), the team's sections are known by their own markup (CARDS);
   - cards that hold a video file: that file plays.
   Nothing is fetched before the mouse rests on a card for a moment. The cover stays until the film really moves, and stays
   for good where it cannot play. A click does what it did before. Not on touch screens, not for visitors who asked for
   less motion or less data. Kept by scripts/check-hover-play.mjs. */
const REST = 220; // ms the mouse has to stay: a pass over the row starts nothing
const EDGE = 90; // px above and under the film where YouTube writes its title and logo: outside the card
const WIDE = 640; // the player is drawn at least this wide and scaled down: a small one shows a big play mark
const ID = /(?:embed\/|[?&]v=|youtu\.be\/)([\w-]{11})/;

/* card: where the mouse is; host: where the film is drawn (the card itself when left out) */
export const CARDS = [
  { card: "[data-peek]", host: "[data-peek-in]", id: (c) => c.dataset.peek },
  { card: ".Slide-introduction-absolute", host: ".video-popup-trigger", id: (c, h) => ID.exec(h.dataset.videoSrc || "")?.[1] },
  { card: ".featured-media-video__card", id: (c) => ID.exec(c.closest("featured-media-video-player")?.querySelector("template")?.innerHTML || "")?.[1] },
  { card: ".video-local-ugc .video-item" },
  { card: ".su-video li" },
];
const MARKS = ".play-icon-overlay, .featured-media-video__play-btn, .ugc-poster .icon, .iown-play, .icv-play, .icv-thumb i, .is-video > span"; // the play marks: away while the film runs
export const PEEK_CSS = `.os26-peek{position:absolute!important;inset:0;overflow:hidden;border-radius:inherit;opacity:0;transition:opacity .3s;pointer-events:none}
.os26-peek.on{opacity:1}
.os26-peek iframe{position:absolute!important;left:0;top:0;max-width:none!important;border:0!important;border-radius:0!important;transform-origin:0 0}
.os26-peeking :is(${MARKS}){opacity:0!important;transition:opacity .2s}`;

/** Where the player goes so that the film (16:9) covers a card of w by h: x (0-1) says which part of a too wide film shows. */
export function cover(w, h, x = 0.5) {
  const film = Math.max(w, (h * 16) / 9);
  const wide = Math.max(film, WIDE), scale = film / wide;
  return { width: wide, height: (wide * 9) / 16 + 2 * EDGE, scale, left: -(film - w) * x, top: -((film * 9) / 16 - h) / 2 - EDGE * scale };
}
/* No playlist in the address: with one, YouTube lays "previous" and "next" over the film for its first seconds. (Its pause mark in
   the middle cannot be turned off; it takes the place of our play mark.) So the film is sent back to its start from here (again). */
export const playerUrl = (id, start = 0) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&disablekb=1&fs=0&iv_load_policy=3&enablejsapi=1${start ? `&start=${start}` : ""}`;

function find(el) {
  for (const k of CARDS) {
    const card = el.closest?.(k.card);
    if (!card) continue;
    const host = (k.host && card.querySelector(k.host)) || card;
    const id = k.id?.(card, host);
    const file = id ? null : host.querySelector("video") || card.querySelector("video");
    if (id || file) return { card, host, id, file };
  }
  return null;
}

let on = false;
export function hoverPlay() {
  if (on || typeof window === "undefined" || !window.matchMedia) return;
  on = true;
  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData;
  let now = null, timer = 0;
  const stop = () => {
    clearTimeout(timer);
    const was = now;
    now = null;
    if (!was) return;
    was.host.classList.remove("os26-peeking");
    was.box?.remove();
    if (was.file && was.ran) {
      was.file.pause();
      was.file.muted = was.sound;
      if (was.bar) was.file.controls = true;
      was.file.load(); // the cover again
    }
  };
  const run = (x) => {
    if (!document.getElementById("os26-peek-css")) {
      const s = document.createElement("style");
      s.id = "os26-peek-css"; s.textContent = PEEK_CSS;
      document.head.append(s);
    }
    if (x.file) {
      if (!x.file.paused || x.file.currentTime > 0) return; // it runs already, or the visitor is in the middle of it
      x.ran = true; x.sound = x.file.muted; x.bar = x.file.controls;
      x.file.muted = true;
      x.file.controls = false;
      x.file.play().then(() => now === x && x.host.classList.add("os26-peeking"), () => {});
      return;
    }
    const w = x.host.clientWidth, h = x.host.clientHeight;
    if (!w || !h) return;
    const p = cover(w, h, x.card.dataset.peekX ? parseFloat(x.card.dataset.peekX) / 100 : 0.5);
    const f = document.createElement("iframe");
    f.src = playerUrl(x.id, Number(x.card.dataset.peekStart) || 0);
    f.allow = "autoplay; encrypted-media";
    f.tabIndex = -1;
    f.title = "";
    f.style.cssText = `width:${p.width}px;height:${p.height}px;transform:translate(${p.left}px,${p.top}px) scale(${p.scale})`;
    x.box = document.createElement("span");
    x.box.className = "os26-peek";
    x.box.setAttribute("aria-hidden", "true");
    x.box.append(f);
    const pic = [...x.host.children].find((c) => c.matches("img, picture"));
    // the corners of the picture it lies on: a lifted card shows square ones otherwise
    const round = [pic?.matches("picture") ? pic.querySelector("img") : pic, x.host, x.card].filter(Boolean).map((e) => getComputedStyle(e).borderRadius).find((v) => /[1-9]/.test(v));
    if (round) x.box.style.borderRadius = round;
    if (pic) pic.after(x.box); else x.host.prepend(x.box); // over the cover, under the words and the shade
    f.addEventListener("load", () => f.contentWindow?.postMessage('{"event":"listening","id":1,"channel":"widget"}', "*")); // the player then tells what it does
  };
  const again = (f) => {
    const tell = (func, args) => f.contentWindow.postMessage(JSON.stringify({ event: "command", func, args }), "*");
    tell("seekTo", [Number(now.card.dataset.peekStart) || 0, true]);
    tell("playVideo", []);
  };
  window.addEventListener("message", (e) => {
    const f = now?.box?.firstChild;
    if (!f || e.source !== f.contentWindow || typeof e.data !== "string") return;
    let info = null;
    try { info = JSON.parse(e.data).info; } catch { return; }
    if (info?.duration) now.long = info.duration;
    if (info?.playerState === 0 || info === 0 || (now.long > 3 && info?.currentTime > now.long - 1)) return again(f); // before YouTube's end screen
    if (info?.playerState !== 1 && info !== 1) return;
    now.box.classList.add("on");
    now.host.classList.add("os26-peeking");
  });
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const x = find(e.target);
    if (now && x?.card === now.card) return;
    stop();
    if (!x || still()) return;
    now = x;
    timer = setTimeout(() => now === x && x.card.isConnected && run(x), REST);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", stop);
  document.addEventListener("visibilitychange", () => document.hidden && stop());
  /* The click opens the real video, with sound: the preview is gone before that. A file that plays right in its card starts anew. */
  document.addEventListener("click", (e) => {
    const x = now;
    if (!x || !x.card.contains(e.target)) return;
    const here = x.file && x.bar && x.ran;
    if (here) { x.ran = false; x.file.controls = true; x.file.muted = x.sound; x.file.currentTime = 0; e.preventDefault(); x.file.play().catch(() => {}); }
    stop();
    now = { card: x.card, host: x.host }; // still over it: not again until the mouse has been away
  }, true);
}
