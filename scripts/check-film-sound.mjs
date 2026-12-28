/* The full-screen button (the user, 12-23: "左边做一个按钮 可以全屏播放这个视频") and the sound button of the film on a machine page (the user, 12-23: "这个视频是有声音的，看看能不能给一个声音的播放按钮"). The film's own block
   of src/shopify/pdp.js is run here with a stand-in page: silent at first, sound only on a press, and silent again when the
   film leaves the view, the tab is left or something else is pressed. Run by npm run theme. */
import { readFileSync } from "node:fs";

const fails = [], read = (f) => readFileSync(f, "utf8"), wait = () => new Promise((r) => setTimeout(r));
const js = read("src/shopify/pdp.js"), from = js.indexOf("  function filmSound("), to = js.indexOf('  document.addEventListener("click", (e) => {\n    const card', from);
const node = (more = {}) => {
  const on = {}, classes = new Set();
  return { on, classes, dataset: {}, style: { setProperty() {} }, setAttribute() {}, removeAttribute() {}, hidden: true,
    classList: { add: (c) => classes.add(c), toggle: (c, yes) => (yes ? classes.add(c) : classes.delete(c)) },
    addEventListener: (k, f) => (on[k] ||= []).push(f), removeEventListener: (k, f) => { on[k] = (on[k] || []).filter((x) => x !== f); }, fire: (k, e = {}) => (on[k] || []).forEach((f) => f(e)), ...more };
};
function page({ refuse = false, button = true, full = "" } = {}) {
  const b = node(), w = node(), part = node({ dataset: { os26Span: "5-9" } }), seen = [];
  let muted = true, volume = 1, inView = null;
  const v = node({ dataset: { os26Film: "film.mp4" }, src: "", readyState: 1, currentTime: 0, paused: true,
    play() { if (refuse && !muted) return Promise.reject(Object.assign(new Error(), { name: "NotAllowedError" })); if (v.paused) { v.paused = false; v.fire("play"); } return Promise.resolve(); }, pause() { if (!v.paused) { v.paused = true; v.fire("pause"); } } });
  Object.defineProperty(v, "volume", { get: () => volume, set: (x) => { if (x !== volume) { volume = x; v.fire("volumechange"); } } });
  Object.defineProperty(v, "muted", { get: () => muted, set: (x) => { if (x !== muted) { muted = x; v.fire("volumechange"); } } });
  if (full === "all") v.requestFullscreen = function () { doc.fullscreenElement = this; v.fire("fullscreenchange"); return Promise.resolve(); };
  if (full === "no") v.requestFullscreen = () => Promise.reject(new Error());
  if (full === "iphone") v.webkitEnterFullscreen = () => { if (!v.readyState) throw new Error("InvalidStateError"); v.webkitDisplayingFullscreen = true; v.fire("webkitbeginfullscreen"); };
  const back = () => { doc.fullscreenElement = null; if (full === "iphone") v.pause(); v.webkitDisplayingFullscreen = false; v.fire(full === "iphone" ? "webkitendfullscreen" : "fullscreenchange"); };
  const box = node({ querySelector: (s) => (s === ".os26-hl-sound" ? (button ? b : null) : s === ".os26-hl-full" ? w : v), querySelectorAll: () => [part], contains: (x) => x === b || x === w || x === part || x === v });
  const doc = node({ hidden: false, querySelectorAll: () => [box] });
  const Observer = class { constructor(f) { this.f = f; seen.push(f); } observe() { if (inView !== null) this.f([{ isIntersecting: inView, intersectionRatio: inView ? 1 : 0 }], this); } unobserve() {} disconnect() {} };
  new Function("document", "window", "matchMedia", "IntersectionObserver", js.slice(from, to))(doc, { IntersectionObserver: Observer }, () => ({ matches: false }), Observer);
  const view = (yes) => { inView = yes; seen[1]([{ isIntersecting: yes, intersectionRatio: yes ? 1 : 0 }], { disconnect() {} }); };
  const press = (x) => { doc.fire("click", { target: x }); x.fire?.("click", { target: x }); };
  return { v, b, w, part, doc, view, press, back };
}
if (from < 0 || to < 0) fails.push("the film's block is not found in src/shopify/pdp.js (function filmSound … the page's click listener)");
else {
  const is = (name, p, loud, playing = true) => { if (p.v.muted === loud) fails.push(`${name}: the film should be ${loud ? "heard" : "silent"}`); if (p.v.paused === playing) fails.push(`${name}: the film should ${playing ? "run" : "stand still"}`); if (p.b.classes.has("os26-loud") !== loud) fails.push(`${name}: the button says the opposite`); };
  const loud = async (o) => { const p = page(o); p.view(true); await wait(); is("in view", p, false); p.press(p.b); await wait(); return p; };
  let p = page(); if (p.b.hidden) fails.push("the sound button stays hidden");
  p.press(p.b); await wait(); is("pressed before the film ran", p, true);
  p = await loud(); is("sound on", p, true); p.press(p.part); await wait(); is("a jump to a part", p, true); p.press(p.b); await wait(); is("sound off", p, false);
  p = await loud(); p.view(false); is("out of view", p, false, false); p.view(true); await wait(); is("back in view", p, false);
  p = await loud(); p.press(node()); is("something else pressed", p, false);
  p = await loud(); p.doc.hidden = true; p.doc.fire("visibilitychange"); is("another tab", p, false);
  p = await loud(); p.v.isConnected = false; p.press(node()); if (!p.v.muted || p.doc.on.click.length || p.doc.on.visibilitychange.length) fails.push("a popup's film that is gone with its popup is still heard, or still listens to the page");
  p = await loud({ refuse: true }); await wait(); is("a browser that refuses sound", p, false);
  p = page({ refuse: true }); p.press(p.b); await wait(); await wait(); is("refused at the very first press", p, false);
  p = await loud(); p.v.fire("error"); is("a film that did not load", p, false);
  if (!page().w.hidden) fails.push("no way to the whole screen in this browser: its button must stay away");
  for (const full of ["all", "iphone"]) {
    p = await loud({ full }); if (p.w.hidden) fails.push(`${full}: the full-screen button stays hidden`);
    p.press(p.w); await wait(); if (!p.v.controls) fails.push(`${full}: on the whole screen the film needs the browser's controls`); is(`${full}: whole screen`, p, true);
    p.view(false); is(`${full}: the page behind turned with the phone`, p, true); p.view(true); is(`${full}: and turned back`, p, true); p.back(); await wait(); if (p.v.controls) fails.push(`${full}: back in the page the controls go`);
    // an iPhone stops the film on the way out: it stands, the button says so, and one press starts it with sound
    if (full === "iphone") { if (!p.v.paused || p.b.classes.has("os26-loud")) fails.push("iphone: back in the page the film stands and the sound button must not say it is heard"); p.press(p.b); await wait(); }
    is(`${full}: back in the page`, p, true);
    p = await loud({ full }); p.press(p.w); await wait(); p.view(false); p.back(); await wait(); is(`${full}: back in a page that shows another part`, p, false, false);
    p = await loud({ full }); p.press(p.w); await wait(); p.v.volume = 0; p.back(); await wait(); if (p.b.classes.has("os26-loud")) fails.push(`${full}: turned down to nothing, the sound button still says it is on`);
    p.press(p.b); await wait(); if (p.v.muted || !p.v.volume) fails.push(`${full}: turned down to nothing, the sound button does not bring the sound back`);
    p = await loud({ full }); p.press(p.w); await wait(); p.v.pause(); p.back(); await wait(); if (!p.v.paused) fails.push(`${full}: the reader stopped the film there, and leaving at once starts it again`); p.view(true); await wait(); if (!p.v.paused) fails.push(`${full}: a film stopped there starts again while it is still in view`);
    p.view(false); p.view(true); await wait(); if (p.v.paused) fails.push(`${full}: a film stopped there has to start again when it comes back into view`);
    p = page({ full }); p.v.readyState = 0; p.press(p.w); await wait(); p.v.readyState = 1; p.v.fire("loadedmetadata"); await wait(); if (!p.v.controls || p.v.paused) fails.push(`${full}: pressed before the film arrived: it opens as soon as it can`);
  }
  for (const full of ["all", "iphone"]) { // no sound button: the browser's controls can still turn the film up
    const up = async () => { const q = page({ full, button: false }); q.view(true); await wait(); q.press(q.w); await wait(); q.v.muted = false; q.back(); await wait(); return q; };
    p = await up(); p.doc.hidden = true; p.doc.fire("visibilitychange"); if (!p.v.muted) fails.push(`${full}: without a sound button, turned up on the whole screen: still heard in another tab`);
    p = await up(); p.view(false); if (!p.v.muted) fails.push(`${full}: without a sound button, turned up on the whole screen: still loud once it is out of view`);
    p = await up(); p.press(node()); if (!p.v.muted) fails.push(`${full}: without a sound button, turned up on the whole screen: still loud when something else is pressed`);
  }
  p = page({ full: "no" }); p.press(p.w); await wait(); if (p.v.controls || p.v.paused) fails.push("a browser that refuses the whole screen: the film runs on in its place");
  p = page({ button: false }); p.view(true); await wait(); if (p.v.paused || !p.v.muted) fails.push("a film without a sound button does not run silently");
}
const liquid = read("shopify-theme/snippets/os26-film.liquid"), button = /\{%- if sound %\}([^]*?)\{%- endif %\}/.exec(liquid)?.[1] || "";
const keys = /<div class="os26-hl-keys">([^]*?)<\/div>/.exec(liquid)?.[1] || "";
if (!(keys.indexOf("os26-hl-full") > 0 && keys.indexOf("os26-hl-full") < keys.indexOf("os26-hl-sound"))) fails.push("os26-film.liquid: the full-screen button stands left of the sound button");
const words = [...button.matchAll(/<span[^>]*>([^<]+)<\/span>/g)].map((m) => m[1]);
if (words.length !== 2) fails.push("os26-film.liquid: the sound button needs its two texts, on and off");
if (!/<video data-os26-film=[^>]* muted /.test(liquid)) fails.push("os26-film.liquid: the film has to start without sound (muted), or browsers do not start it at all");
for (const page of ["xrf-gen2", "vertigo", "cobra-galvo", "hydra-gen2"]) for (const code of ["zh", "ja", "es", "fr", "de"]) { const has = JSON.parse(read(`src/locales/pages/${page}/${code}.json`)); for (const w of ["Full screen", ...words]) if (!has[w]) fails.push(`src/locales/pages/${page}/${code}.json: "${w}" is missing`); }
if (/\.os26-hl-film button/.test(read("src/shopify/pdp.css"))) fails.push("src/shopify/pdp.css: the parts' buttons are .os26-hl-film li button; without the li the sound button takes their look");
if (!/^:is\(\.os26-group-film, \.os26-answer\) > \.os26-hl-film-pic \{ display: block;/m.test(read("src/shopify/pdp.css"))) fails.push("src/shopify/pdp.css: :is(.os26-group-film, .os26-answer) > .os26-hl-film-pic needs display: block, or it takes the two columns of a popup's words (.os26-group-item > div) and the film is squashed");
// whatever is handed to runFilm in a popup is what open() moves: a box left behind makes the sound button turn the sound off and on again (gpt-review 12-27, blocked)
const moves = /const film = body\.querySelector\("([^"]+)"\);\s*if \(film && head\)/.exec(js)?.[1], runs = /box\.querySelectorAll\("([^"]+)"\)\) runFilm\(film\)/.exec(js)?.[1];
if (!moves || moves !== runs) fails.push(`src/shopify/pdp.js: a popup's film is run with "${runs}" and moved as "${moves}": both have to be the player itself, or its own buttons count as outside and the sound cannot be turned off`);
if (!/if \(film && head\) head\.prepend\(film\);\s*sheet\.showModal\(\)/.test(js)) fails.push("src/shopify/pdp.js: a popup with a film has to open on the film (open(), before showModal), or the film begins below the edge of the screen");
if (fails.length) { console.error(fails.map((f) => "  " + f).join("\n")); process.exit(1); }
console.log("the film's keys: the whole screen and back, and sound: silent at first, on by a press, never follows the reader");
