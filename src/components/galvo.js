/* What the assistant says about the Cobra Galvo, a fiber laser: nothing it knows of the other machines (CO₂ light, glass and RF tubes,
   beds) holds for it. It only answers the questions below, word for word as they are offered (or in the few wordings of "also": the whole question, its name read as "it").
   Whatever else is typed on its page, about this machine or another, its price included, goes to our team; so does any other question that names it elsewhere (the user, 12-24,
   after keywords kept giving wrong answers: "60W MOPA" got the F30's price, "the 90W Cobra" this machine's). The buttons work as on every page.
   So: a new answer is a new question here, never a keyword. Every sentence stands on its page too (scripts/pdp-faq.py). */
export const GALVO = "cobra-galvo-fiber-laser-marking-machine";
/* The machine's names, and MOPA, which only it is ("60瓦MOPA" is read as "60wmopa"). The PiBurn Galvo Grip is an accessory we sell, and "galvo" is also a part of a laser. */
export const GALVO_NAMED = /\bcobra[\s-]+galvo\b|(?<!piburn[\s-]+)\bgalvo\b(?![\s-]*(?:grip|chuck|rotary|controller|head|lens|mirror|motor))|\bf30\b|\bm60\b|(?:(?<![a-z])|\dw)mopa(?![a-z])/;
/* "a fiber laser", as a kind of machine: asked for its price, it is this one, never the machine of the page; and "fibra" in it is no material. "láser de fibra de vidrio" is: glass fiber. */
export const FIBER_LASER = /\bfib(?:er|re)[\s-]lasers?\b|\bl[aá]ser(?:es)?(?: \S+)? de fibra\b(?!\s+de\s+(?:vidrio|carbono|aram|k[eé]vlar|basalt|poli|n[iy]lon|cer[aá]m|coco|madera|lino|algod))|\blasers?(?: \S+)? (?:à|a) (?:la )?fibre\b(?!\s+de\s+(?:verre|carbone|aram|k[eé]vlar|basalt|poly|nylon|c[eé]ram|coco|bois|lin|coton))|faserlaser|光纤激光|ファイバーレーザー/g;
export const GALVO_SALE = "It isn't on sale yet, and its price isn't set. Book a free call and we'll share the latest.";
/** Anything that is not one of the questions: typed on its page, and naming it on another one. */
export const GALVO_TEAM = "On this page I can answer the questions below. For anything else, our team can help.";
export const GALVO_AWAY = "Our team can answer that about the Cobra Galvo. Its page has the price and the full specs.";
const PICK = ["F30: a 30W fiber laser for logos, serial numbers and drawings in one tone.", "M60: a 60W MOPA laser. It does the same work with more power and finer control, and adds color on certain metals."];
const FACTS = "It marks up to 6.9 × 6.9 in (175 × 175 mm) at a time. Both models are air-cooled and work with LightBurn or BSL, on Windows or macOS.";
export const GALVO_QUESTIONS = [
  { q: "F30 or M60: which one do I need?", a: PICK, also: /^(?:whats? (?:is )?the difference between (?:the )?)?f30 (?:or|and|vs) (?:the )?m60$/ },
  { q: "What materials can it mark?", a: ["Metal first of all: steel, brass, aluminum and more. It also marks ceramic. Results change with the alloy and the finish, so test a scrap first."], also: /^what (?:metals? )?can it (?:mark|engrave)$|^can it (?:mark|engrave) metal$/ },
  { q: "Which metals take color?", a: ["Color marking needs the M60 and a suitable metal, such as stainless steel. The colors depend on the alloy and the settings, so run a sample before you promise one to a customer."], also: /^can (?:it|the m60) mark in colou?r$/ },
  { q: "How large can one mark be?", a: ["Up to 6.9 × 6.9 in (175 × 175 mm). For a larger piece, move it or the laser and mark the next area."], also: /^(?:what is|whats|how (?:big|large) is) (?:the|its) marking area$/ },
  { q: "Can I mark tumblers and rings?", a: ["Yes, with a rotary. The port is on the machine and the rotary is sold separately. Ask us which model fits."] },
  { q: "What software does it use?", a: ["LightBurn or BSL, on Windows or macOS."], also: /^what software does it (?:use|work with)$/ },
  { q: "Does it need a water chiller?", a: ["No. Both models are air-cooled."], also: /^do(?:es it| i) need a (?:water )?chiller$/ },
  { q: "What do I need to work safely?", a: ["It's a Class 4 laser. Everyone in the room needs goggles rated for a 1064 nm fiber laser, and the fumes need to be vented or filtered. A protective cover and an exhaust fan are sold separately."] },
  { q: "Key specs", a: [...PICK, FACTS], also: /^(?:what are (?:the|its) )?(?:key |full )?(?:specs|specifications)(?: (?:of|for) it)?$|^it$/ }, // "it": only its name was typed
];
export const GALVO_ORDER = "When can I order one?";
export const GALVO_OPEN = "You can order it on this page now.";
/** The questions offered in the chat on its page. */
export const GALVO_CHIPS = [...GALVO_QUESTIONS.slice(0, 4).map((x) => x.q), GALVO_ORDER, "Talk to a person"];
/** On its page only these may follow an answer: "What materials can it engrave or cut?" or "Do I need a chiller?" under it would be read as this machine's (gpt-review 12-24). */
export const galvoNext = (next) => { const may = next.filter((q) => GALVO_CHIPS.includes(q) || q === "Which laser fits me?"); return may.length > 1 ? may : [GALVO_CHIPS[0], "Which laser fits me?", "Talk to a person"]; };
/** The quick answers of its page once it is in the catalog (answers.js). */
export const GALVO_QA = GALVO_QUESTIONS.filter((x) => x.a.length === 1).map((x) => [x.q, x.a[0]]);
