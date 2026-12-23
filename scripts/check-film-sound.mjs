/* The sound button of the film on a machine page (the user, 12-23: "这个视频是有声音的，看看能不能给一个声音的播放按钮"). The film's own block
   of src/shopify/pdp.js is run here with a stand-in page: silent at first, sound only on a press, and silent again when the
   film leaves the view, the tab is left or something else is pressed. Run by npm run theme. */
import { readFileSync } from "node:fs";

const fails = [], read = (f) => readFileSync(f, "utf8"), wait = () => new Promise((r) => setTimeout(r));
const js = read("src/shopify/pdp.js"), from = js.indexOf("  function filmSound("), to = js.indexOf('  document.addEventListener("click", (e) => {\n    const card', from);
const node = (more = {}) => {
  const on = {}, classes = new Set();
  return { on, classes, dataset: {}, style: { setProperty() {} }, setAttribute() {}, removeAttribute() {}, hidden: true,
    classList: { add: (c) => classes.add(c), toggle: (c, yes) => (yes ? classes.add(c) : classes.delete(c)) },
    addEventListener: (k, f) => (on[k] ||= []).push(f), fire: (k, e = {}) => (on[k] || []).forEach((f) => f(e)), ...more };
};
function page({ refuse = false, button = true } = {}) {
  const b = node(), part = node({ dataset: { os26Span: "5-9" } }), seen = [];
  let muted = true;
  const v = node({ dataset: { os26Film: "film.mp4" }, src: "", readyState: 1, currentTime: 0, paused: true,
    play() { if (refuse && !muted) return Promise.reject(Object.assign(new Error(), { name: "NotAllowedError" })); v.paused = false; return Promise.resolve(); }, pause() { v.paused = true; } });
  Object.defineProperty(v, "muted", { get: () => muted, set: (x) => { if (x !== muted) { muted = x; v.fire("volumechange"); } } });
  const box = node({ querySelector: (s) => (s === ".os26-hl-sound" ? (button ? b : null) : v), querySelectorAll: () => [part], contains: (x) => x === b || x === part || x === v });
  const doc = node({ hidden: false, querySelectorAll: () => [box] });
  const Observer = class { constructor(f) { seen.push(f); } observe() {} disconnect() {} };
  new Function("document", "window", "matchMedia", "IntersectionObserver", js.slice(from, to))(doc, { IntersectionObserver: Observer }, () => ({ matches: false }), Observer);
  const view = (yes) => seen[1]([{ isIntersecting: yes, intersectionRatio: yes ? 1 : 0 }], { disconnect() {} });
  const press = (x) => { doc.fire("click", { target: x }); x.fire?.("click", { target: x }); };
  return { v, b, part, doc, view, press };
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
  p = await loud({ refuse: true }); await wait(); is("a browser that refuses sound", p, false);
  p = page({ refuse: true }); p.press(p.b); await wait(); await wait(); is("refused at the very first press", p, false);
  p = await loud(); p.v.fire("error"); is("a film that did not load", p, false);
  p = page({ button: false }); p.view(true); await wait(); if (p.v.paused || !p.v.muted) fails.push("a film without a sound button does not run silently");
}
const liquid = read("shopify-theme/sections/os26-pdp-highlights.liquid"), button = /\{%- if section\.settings\.film_sound %\}([^]*?)\{%- endif %\}/.exec(liquid)?.[1] || "";
const words = [...button.matchAll(/<span[^>]*>([^<]+)<\/span>/g)].map((m) => m[1]);
if (words.length !== 2) fails.push("os26-pdp-highlights.liquid: the sound button needs its two texts, on and off");
if (!/<video data-os26-film=[^>]* muted /.test(liquid)) fails.push("os26-pdp-highlights.liquid: the film has to start without sound (muted), or browsers do not start it at all");
for (const code of ["zh", "ja", "es", "fr", "de"]) { const has = JSON.parse(read(`src/locales/pages/xrf-gen2/${code}.json`)); for (const w of words) if (!has[w]) fails.push(`src/locales/pages/xrf-gen2/${code}.json: "${w}" is missing`); }
if (/\.os26-hl-film button/.test(read("src/shopify/pdp.css"))) fails.push("src/shopify/pdp.css: the parts' buttons are .os26-hl-film li button; without the li the sound button takes their look");
if (fails.length) { console.error(fails.map((f) => "  " + f).join("\n")); process.exit(1); }
console.log("the film's sound button: silent at first, on by a press, never follows the reader");
