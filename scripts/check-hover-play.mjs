/* A video card plays without sound while the mouse is over it, on every buy page and the home page (the user, 12-23):
   src/hoverPlay.js. Run by npm run theme. */
import { readFileSync } from "node:fs";
import { CARDS, cover, playerUrl } from "../src/hoverPlay.js";
import { toTopRule } from "../src/toTop.js";

const fails = [], read = (f) => readFileSync(f, "utf8");
// the film covers the card, and YouTube's title and logo lie outside of it
for (const [w, h, x] of [[390, 219, 0.5], [292, 409, 0.62], [140, 79, 0.5], [1200, 500, 0.5], [343, 480, 0.3]]) {
  const p = cover(w, h, x), film = [p.width * p.scale, ((p.width * 9) / 16) * p.scale], bar = (p.height * p.scale - film[1]) / 2;
  if (p.left > 0.01 || p.left + film[0] < w - 0.01 || p.top + bar > 0.01 || p.top + bar + film[1] < h - 0.01) fails.push(`cover(${w}, ${h}, ${x}): the film leaves a part of the card empty`);
  if (p.top > -60 * p.scale || p.top + p.height * p.scale < h + 60 * p.scale) fails.push(`cover(${w}, ${h}, ${x}): the player's title or logo is inside the card`);
  if (p.width < 480) fails.push(`cover(${w}, ${h}, ${x}): the player is drawn too small`);
}
/* "Back to top" on a phone (src/toTop.js): with a slow finger, 4 px an event, it never came and never went (gpt-review 12-23, blocked). */
{
  const rule = toTopRule(0); let on = false; const go = (from, to, step, phone = true) => { for (let y = from; step > 0 ? y <= to : y >= to; y += step) { const s = rule(y, phone); if (s !== null) on = s; } return on; };
  for (const [name, got, want] of [["reading down, fast", go(0, 1500, 60), false], ["slowly back up", go(1500, 1460, -4), true], ["slowly down again", go(1460, 1500, 4), false], ["a tremble of 2 px", (go(1500, 1498, -2), go(1498, 1500, 2)), false], ["up, one pixel an event", go(1500, 1480, -1), true], ["near the top", go(1480, 600, -40), false], ["a computer, reading down", go(600, 1500, 60, false), true]]) if (got !== want) fails.push(`"Back to top", ${name}: ${got ? "shown" : "hidden"}`);
}
const url = playerUrl("CwMCGw1aPTA", 25);
for (const x of ["youtube-nocookie.com/embed/CwMCGw1aPTA", "mute=1", "autoplay=1", "controls=0", "start=25", "enablejsapi=1"]) if (!url.includes(x)) fails.push(`the preview's address lacks ${x}`);
if (/playlist=/.test(url)) fails.push("the preview's address has a playlist: YouTube then lays previous/next marks over the film");
if (!/x\.box\.style\.borderRadius = round/.test(read("src/hoverPlay.js"))) fails.push("src/hoverPlay.js: the film must take the rounded corners of the picture under it");
// the team's kinds of video cards on buy pages, and the accessory pages' own
const known = CARDS.map((c) => `${c.card} ${c.host || ""}`).join(" ");
for (const x of [".Slide-introduction-absolute .video-popup-trigger", ".featured-media-video__card", ".video-local-ugc .video-item", ".su-video li", "[data-peek]"]) if (!known.includes(x)) fails.push(`src/hoverPlay.js: CARDS must know ${x}`);
// the play marks are named one by one: "> span" also caught the film's own box (span.os26-peek), which then was round, small and invisible
const marks = /const MARKS = "([^"]+)"/.exec(read("src/hoverPlay.js"))?.[1] || "";
for (const x of marks.split(",")) if (!/\.[\w-]+( i)?$/.test(x.trim())) fails.push(`src/hoverPlay.js: the mark "${x.trim()}" must be a class of its own`);
if (/\.is-video > span|\.is-video span/.test(read("src/styles.css") + marks) || !read("src/components/Story.jsx").includes('className="is-video-play"')) fails.push("the play mark of a story's video is .is-video-play: a rule for every span in .is-video also changes the film's box");
// a card of ours with a YouTube still names its video (the dialog's own list switches the player above it: no preview there)
for (const f of ["src/pages/Home.jsx", "src/components/Story.jsx"]) for (const [b] of read(f).matchAll(/<button\b(?:(?!<\/button>)[^])*?(?:i\.ytimg\.com|thumb\()[^]*?<\/button>/g)) if (!/data-peek=/.test(b) && !/setClip\(c\)/.test(b)) fails.push(`${f}: a video card without data-peek does not play under the mouse: ${b.slice(0, 90)}…`);
for (const f of ["src/main.jsx", "src/shopify/entry.jsx"]) if (!/^\s*hoverPlay\(\);/m.test(read(f))) fails.push(`${f} must start hoverPlay()`);
const code = read("src/hoverPlay.js");
if (!/pointerType !== "mouse"/.test(code) || !/prefers-reduced-motion/.test(code) || !/saveData/.test(code)) fails.push("src/hoverPlay.js: only for a mouse, and not for visitors who asked for less motion or data");
if (!/\.iown-card\.os26-peeking::after \{/.test(read("src/styles.css"))) fails.push("src/styles.css: the owners' cards need a darker foot while the film runs (.iown-card.os26-peeking::after): its captions run through our words");
// the working area in the comparison is run over again and again while it is on screen (the user, 12-23: "动画一直循环就行")
const css = read("src/styles.css");
for (const k of ["done", "down", "lit"]) if (!new RegExp(`\\.cm-bed\\.on [^}]*cm-bed-${k} 2\\.4s linear \\.7s infinite`).test(css)) fails.push(`src/styles.css: cm-bed-${k} must loop (infinite)`);
if (fails.length) { console.error(`hover play:\n  ${fails.join("\n  ")}`); process.exit(1); }
console.log(`hover play: ${CARDS.length} kinds of video cards play under the mouse`);
