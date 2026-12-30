// Editable store content: promo, navigation, homepage sections.
// Copy and offers follow www.1laser.com as of 2026-11-16.
import { SHOP, SHOP_COPY, SHOP_PROMO } from "../shopify/shop.js";
import { REFURB_URL } from "../shopify/view.js";
import { TICKET } from "./supportPages.js";

const blackFriday = {
  label: "Black Friday deals · Ends Cyber Monday, Nov 30",
  headline: "Save up to $3,000",
  image: "https://www.1laser.com/cdn/shop/files/exec-051cb678-d9c0-4c36-b080-528914f5f413.png?v=1794186467",
  endsAt: "2026-12-01T07:59:59Z", // Nov 30, 11:59 PM PT
  link: "/collections/deals", // the store's own Black Friday deals, so visitors stay in the store (official page: 1laser.com/pages/bfcm26)
};
/* Inside the 1laser.com theme the running campaign is the store's own (Christmas & Year-End 2026): SHOP_PROMO in shopify/shop.js. */
export const promo = SHOP ? SHOP_PROMO : blackFriday;

/* Black Friday runs until promo.endsAt (checked when the page loads). Afterwards the store shows regular prices only
   (lib.js swaps every sale price back to its compare-at price) and every Black Friday banner, link and line disappears.
   Local check (dev server only, ignored on the published site): add ?now=2026-12-02 before the # to see the store on that date. */
const nowParam = import.meta.env?.DEV && typeof location !== "undefined" ? new URLSearchParams(location.search).get("now") : null;
export const now = () => (nowParam && !Number.isNaN(Date.parse(nowParam)) ? Date.parse(nowParam) : Date.now());
export const saleOn = now() < Date.parse(promo.endsAt);
/** Black Friday wording only (never inside the 1laser.com theme). */
const bf = saleOn && !SHOP;

/* Official series copy, supplied by the team: use it word for word wherever a series is introduced. XRF's and XRF Gen2's were
   settled on 12-29. Gen2's whole line is "XRF Gen2. The Best RF Desktop Laser Just Got Better.": `slogan` leaves the name out,
   it stands right above on the cards; where it does not, write the whole line. */
export const SERIES_COPY = {
  xrf: { slogan: "The King of RF Desktop Lasers.", line: "Exceptional efficiency and category-leading capability — all in a desktop size, built for profitable businesses and passionate makers alike." },
  xrfGen2: { slogan: "The Best RF Desktop Laser Just Got Better." },
  vertigo: { slogan: "World’s First Rotary Laser for Drinkware.", line: "A space-saving vertical design that turns tumblers and bottles into finished products in minutes — engineered for retail spaces and high-volume, high ROI personalization." },
  cobra: { slogan: "Peak Glass Laser Within Reach." },
  hydra: { slogan: "The Endgame of Industrial CO₂ Lasers.", sub: "Two lasers. One investment. Zero compromise.", line: "Built for nonstop, repeatable output. For shops where downtime costs money — and businesses that have outgrown everything else." },
};

export const collections = {
  machines: { title: "Laser Machines", intro: "Engraving, cutting and marking machines for makers, workshops and production floors.", filter: (p) => p.kind === "machine" },
  "xrf-series": { title: "XRF Series", intro: "All-in-one RF desktop lasers.", filter: (p) => p.series === "xrf" },
  "cobra-series": { title: "Cobra Series", intro: "Workshop-essential glass CO₂ engravers and cutters.", filter: (p) => p.series === "cobra" },
  "hydra-gen2": { title: "Hydra Gen2", intro: "Industrial RF and hybrid dual-laser systems.", filter: (p) => p.series === "hydra" },
  vertigo: { title: "VertiGo", intro: "Vertical rotary laser built for drinkware.", filter: (p) => p.series === "vertigo" },
  clearance: { title: "Clearance", intro: "", filter: (p) => p.series === "legacy" }, // in the store: the products tagged "clear" (src/pages/Clearance.jsx)
  "previous-generation": { title: "Previous Generation", intro: "Proven performance. Exceptional value. Very limited inventory.", filter: (p) => p.series === "legacy" },
  accessories: { title: "Laser Accessories", intro: "Rotaries, fume extraction, optics, cooling and expansion for your OneLaser.", filter: (p) => p.kind === "accessory" },
  rotary: { title: "Rotary Attachments", intro: "Engrave tumblers, mugs, bottles and more.", filter: (p) => p.category === "rotary" },
  fume: { title: "Fume Extractors", intro: "FiltraBox filtration systems and replacement filters.", filter: (p) => p.category === "fume" },
  optics: { title: "Lens, Mirrors & Tubes", intro: "Focus lenses, mirrors, beam optics and laser tubes.", filter: (p) => p.category === "optics" },
  cooling: { title: "Chillers", intro: "Water chillers for glass-tube systems.", filter: (p) => p.category === "cooling" },
  expansion: { title: "Expansion", intro: "Riser bases, conveyor feeders and air assist.", filter: (p) => p.category === "expansion" || p.category === "air" },
  software: { title: "Software & Training", intro: "LightBurn licenses and 1-on-1 engineer training.", filter: (p) => p.category === "software" },
  materials: { title: "Materials", intro: "Laser-ready acrylic and leatherette sheets from MakerDepot.", filter: (p) => p.kind === "material" },
  acrylic: { title: "Acrylic Sheets", intro: "Frosted, translucent, glitter and mirror acrylic.", filter: (p) => p.category === "acrylic" },
  leatherette: { title: "Leatherette", intro: "Heat-activated adhesive leatherette sheets.", filter: (p) => p.category === "leatherette" },
  deals: saleOn ? { title: "Black Friday Deals", intro: "Every product currently on sale.", filter: (p) => p.compareAt } : { title: "Black Friday has ended", intro: "Black Friday has ended. Here are all our laser machines at today's prices.", filter: (p) => p.kind === "machine" },
};

// Top navigation: labels, order and grouping follow www.1laser.com (read 2026-11-18). Shop links point to this store's pages;
// service links go to the official site.
const SITE = "https://www.1laser.com";
const FILES = "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/"; // pictures uploaded to the store (Content → Files)
export const nav = [
  {
    label: "Lasers", to: "/collections/machines",
    // Series cards as in the new 1laser.com theme preview (render, name, one-line description, starting price) plus a "More" column.
    // Added here: each card lists its models as direct links, and "Help me choose" opens the machine finder on the home page.
    // crop = where the machine sits inside its front-view photo (frontImg): [left, top, right, bottom] as fractions, then the photo's width ÷ height.
    // The menu tile uses it to show every machine at the same visual size (the photos have very different margins).
    series: [
      { title: "X Series", crop: [0.083, 0.405, 0.917, 0.611, 1], to: "/products/onelaser-xrf-desktop-laser-machine", desc: SERIES_COPY.xrf.slogan, items: ["onelaser-xrf-desktop-laser-machine"] },
      { title: "Cobra Series", crop: [0.028, 0.028, 0.972, 0.972, 1.724], to: "/products/cobra-10-100w-co2-laser-engraver-cutter", desc: SERIES_COPY.cobra.slogan, items: ["cobra-8-90w-co2-laser-engraver-cutter", "cobra-10-100w-co2-laser-engraver-cutter", "cobra-14-130w-co2-laser-engraver-cutter"], also: ["cobra-galvo-fiber-laser-marking-machine"] },
      { title: "Hydra Series", crop: [0.028, 0.028, 0.972, 0.972, 1.418], to: "/products/hydra-9-gen-2-70w-rf-co2-dual-laser-machine", desc: SERIES_COPY.hydra.slogan, items: ["hydra-7-gen-2-70w-rf-co2-dual-laser-machine", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", "hydra-13-gen-2-70w-rf-co2-dual-laser-machine", "hydra-16-gen-2-70w-rf-co2-dual-laser-machine"] },
      { title: "VertiGo", crop: [0.191, 0.152, 0.806, 0.855, 1], to: "/products/vertigo-vertical-laser-engraver", desc: SERIES_COPY.vertigo.slogan, items: ["vertigo-vertical-laser-engraver"] },
    ],
    // No Accessories here, and no knowledge base under Accessories and Materials (the user, 12-22; scripts/check-header-fit.mjs): both have their own place in the bar.
    // Refurbished stands right under "All laser machines", then Clearance; each is hidden while none is on sale (snippets/os26-data.liquid)
    more: [["All laser machines", "/collections/machines"], ...(SHOP ? [["Refurbished", REFURB_URL]] : []), ["Clearance", "/collections/clearance"], ...(SHOP ? [] : [["Compare machines", "/compare"]])], // the comparison page is not in the theme yet
  },
  /* Accessories, Materials and Support use the same menu as Lasers: a row of cards (picture or icon, title, one line,
     "From $" worked out from the collection) and a "More" column with links and one action. A tile shows a product's own
     photo (product), a store image (image) or an icon (icon); "from" names the collection whose lowest price is shown. */
  {
    label: "Accessories", to: "/collections/accessories",
    tiles: [
      { title: "Rotary Attachments", to: "/collections/rotary", desc: "Tumblers, mugs and bottles", product: "piburn-omni-for-onelaser", from: "rotary" },
      { title: "Fume Extractors", to: "/collections/fume", desc: "FiltraBox filters and systems", product: "filtrabox-compact-x", from: "fume" },
      { title: "Lens, Mirrors & Tubes", to: "/collections/optics", desc: "Spare optics and replacement laser tubes", product: "2-inch-focal-lens-laser-engraver", from: "optics" },
      { title: "Chillers", to: "/collections/cooling", desc: "Cooling for glass-tube lasers", product: "onelaser-industrial-chiller-for-hydra-laser-engraver", from: "cooling" },
      { title: "Expansion", to: "/collections/expansion", desc: "Riser base, conveyor and air assist", product: "onelaser-automatic-conveyor-feeder", from: "expansion" },
      { title: "Software & Training", to: "/collections/software", desc: "LightBurn and 1-on-1 training", product: "lightburn-software-pro-license-key", from: "software" },
    ],
    more: [["All accessories", "/collections/accessories"], ["Materials", "/collections/materials"]],
    action: ["Not sure what fits? Ask an engineer", "book"],
  },
  {
    label: "Materials", to: "/collections/materials",
    tiles: [
      { title: "Acrylic Sheets", to: "/collections/acrylic", desc: "Frosted, translucent, glitter and mirror", image: "material-acrylic.webp", from: "acrylic" },
      { title: "Leatherette", to: "/collections/leatherette", desc: "Heat-activated sheets for patches and gifts", image: "material-leather.webp", from: "leatherette" },
      { title: "Material settings", to: "/wiki/materials", desc: "Speed and power guides for each material", image: "material-settings.webp" },
    ],
    more: [["All materials", "/collections/materials"], ["Accessories", "/collections/accessories"]],
    action: ["Shop all materials", "/collections/materials"],
  },
  ...(saleOn ? [{ label: promo.nav || "Black Friday", to: "/collections/deals", hot: true, mark: promo.navMark }] : []),
  {
    label: "Support", to: "/pages/sales-consultation",
    /* One menu for everything the live store keeps under Support, Community and Contact (www.1laser.com, read 2026-12-08):
       titles, one-line descriptions and addresses are the live store's own. Pictures: 1-on-1 Support, Submit a Ticket and
       Testimonials keep the live store's; the other seven were made for this menu (ChatGPT, from the XRF / Hydra 9 photos;
       originals in references/incoming/support-menu), files megamenu-support-*.webp. Nothing of those three menus may be
       missing here (the theme build checks the addresses: LIVE_MENU in scripts/shopify-theme.mjs).
       kind "rows" = small picture with title and one line; kind "cards" = picture card with the title on it. */
    groups: [
      { title: "Support", kind: "rows", tiles: [
        { title: "Financing", to: "/pages/financing", desc: "Flexible monthly payment plans", photo: `${FILES}megamenu-support-financing.webp?v=1796867688` },
        { title: "Tech Blog", to: `${SITE}/blogs/topic`, desc: "Laser tips, project ideas and how-tos", photo: `${FILES}megamenu-support-blog.webp?v=1796867688` },
        { title: "Knowledge Center", to: "/wiki", desc: "Guides, fixes and manuals", photo: `${FILES}megamenu-support-knowledge.webp?v=1796867688` },
        { title: "Policy", to: `${SITE}/pages/policies`, desc: "Shipping, returns and warranty terms", photo: `${FILES}megamenu-support-policy-3.webp?v=1796868789` },
        { title: "1-on-1 Support", to: `${SITE}/products/engineer-1-on-1-training-support`, desc: "Live training with a OneLaser engineer", photo: `${FILES}1-on-1_training.png?v=1764920272` },
        { title: "Submit a Ticket", to: TICKET, desc: "Get help from our U.S. support team", photo: `${FILES}Consultation_Call_Session_f357d165-c36d-445e-8589-cd76cb193639.png?v=1764916744` },
      ] },
      { title: "Community", kind: "cards", tiles: [
        { title: "Join Community", to: `${SITE}/pages/laser-engraving-community`, photo: `${FILES}megamenu-support-community-3.webp?v=1796868788` },
        { title: "Testimonials", to: `${SITE}/pages/testimonials`, photo: `${FILES}Vertigo_machine_customer_2.jpg?v=1753286697` },
        { title: "Purchase Rewards", to: `${SITE}/pages/onelaser-rewards`, photo: `${FILES}megamenu-support-rewards.webp?v=1796867688` },
        { title: "Become Affiliate", to: `${SITE}/pages/partners`, photo: `${FILES}megamenu-support-affiliate.webp?v=1796867688` },
      ] },
    ],
    // the third column, "Contact": the contact page, then the phone number and the booking button (drawn by the menu itself)
    contact: [["Contact us", `${SITE}/pages/contact-us`]],
    action: ["Book a free call", "book"],
  },
];
export const contact = { phone: "(626) 800-4130", tel: "+16268004130", call: "/pages/sales-consultation" };

// Footer: columns, links, contact lines and social accounts as on www.1laser.com (read 2026-11-18).
export const footer = {
  groups: [
    ["Community", [["Purchase Rewards", `${SITE}/pages/onelaser-rewards`], ["Become Affiliate", "https://af.uppromote.com/OneLaser/register"], ["Join Community", `${SITE}/pages/laser-engraving-community`], ["Testimonials", `${SITE}/pages/testimonials`]]],
    ["Machines", [["OneLaser Machines", "/collections/machines"], ["X Series", "/collections/xrf-series"], ["Cobra Series", "/collections/cobra-series"], ["Hydra Gen2 Series", "/collections/hydra-gen2"], ["Hydra Series", "/collections/previous-generation"], ["VertiGo", "/products/vertigo-vertical-laser-engraver"], ["Laser Accessories", "/collections/accessories"]]],
    ["Support", [["About Us", `${SITE}/pages/about-us`], ["Contact Us", `${SITE}/pages/contact-us`], ["Financing", "/pages/financing"], ["Blog Center", `${SITE}/blogs/topic`], ["Payment Methods", `${SITE}/pages/payment-methods`], ["Common FAQ", `${SITE}/pages/knowledge`], ["Product Knowledge Base", "/wiki"], ["Laser Engraving & Cutting Chart", `${SITE}/pages/laser-cutter-engraving-settings-for-different-materials`]]],
    ["Policy", [["Shipping Policy", `${SITE}/policies/shipping-policy`], ["Privacy Policy", `${SITE}/policies/privacy-policy`], ["Refund Policy", `${SITE}/policies/refund-policy`], ["Terms of Service", `${SITE}/policies/terms-of-service`], ["Warranty Policy", `${SITE}/pages/warranty-policy`], ["Pre & Backorder Policy", `${SITE}/policies/shipping-policy#pre-order-backorder`], ["Giveaway General Terms & Conditions", `${SITE}/pages/onelaser-giveaway-general-terms-conditions`]]],
  ],
  contact: [["Phone", "(626) 800-4130", "tel:+16268004130"], ["Tech Support", "ts@1laser.com", "mailto:ts@1laser.com"], ["Customer Support", "cs@1laser.com", "mailto:cs@1laser.com"], ["Sales Consultation", "sales@1laser.com", "mailto:sales@1laser.com"]],
  address: "20472 Crescent Bay Dr, STE 104, Lake Forest, CA 92630",
  social: [["Facebook", "https://www.facebook.com/onelaser.official"], ["Instagram", "https://www.instagram.com/onelaser.official/"], ["YouTube", "https://www.youtube.com/@OneLaser.Official"], ["TikTok", "https://www.tiktok.com/@onelaser.official"], ["X (Twitter)", "https://x.com/OneLaserHQ"]],
  legal: [["Privacy Policy", `${SITE}/policies/privacy-policy`], ["Terms of Service", `${SITE}/policies/terms-of-service`]],
};

// Home "The OneLaser Standard" block with the headquarters photo, copied from www.1laser.com (read 2026-11-18).
export const homeStandard = {
  image: `${SITE}/cdn/shop/files/onelaser-us-headquarters.webp?v=1788363337`,
  kicker: "The OneLaser Standard", title: "Make better with one.",
  text: "A U.S. company stands behind every machine: training to get you started, a written warranty, 30-day returns and technical support after delivery.",
  points: [
    ["U.S. company and team", "Sales, service and product advice from a OneLaser team in the U.S."],
    ["Training to get you started", "1-on-1 training and how-to guides take you from setup to your first real job."],
    ["Warranty and 30-day returns", "A written warranty and a 30-day return policy, so you know what's covered."],
    ["Support after delivery", "Real technicians, service guides and spare parts when you need them."],
  ],
  cta: ["Explore OneLaser support", `${SITE}/products/sales-consultation-call`],
};

// Hero slides. `video` plays muted, once, behind the copy, like the hero on insta360.com; `image` shows first and is the fallback.
// Each clip is cut from OneLaser's own footage (machine, the machine at work, a finished piece; no talking heads, no captions,
// no other creators' videos), 1920x880 H.264 without sound, kept in the store's Files (os26-hero-*.mp4): `video` is the file as
// uploaded, `videoSmall` Shopify's 480p copy for phones, `ms` the clip's length. The slide itself changes when its clip ends (Home.jsx, HeroVideo), so slide and clip always match; `ms`
// only times the slide for visitors who turn motion off. YouTube is not used here: its player always shows its own buttons and notices.
// XRF (style B "warm documentary", chosen 12-10): cut from OneLaser's own film "Behind The Maker Ep. 001 | Holly Whiteside"
// (RxgWwJg5kAk; her machine checked against the XRF photos: white body, black lid window, red stripe, "1" emblem on the side,
// black block head): she opens her XRF in her garage, the head engraves wood, then the team's own XRF shoot (head
// "XRF Powered by RF Laser" engraving a family portrait on a wooden heart), her star-cut box, a layered birthday box and a
// unicorn box (v2, 12-10: the cut letter and the cutting board were dropped as not good-looking). The film's burned-in
// subtitles are cropped off. Desktop 2048x882 and an upright phone cut (`videoPhone`), both in Files as
// os26-hero-xrf-v3-*.mp4.
// Made with scratchpad xrf/cut.py.
// Hydra Gen2 (12-10, the user's order for every machine banner: the machine first, then making it, then only beautiful
// finished work): opens on the Hydra 9 Gen2's studio shot (Gen2 badge) from OneLaser's Stitchcraft film (vf5KO_kGgmU), then
// close-ups and finished pieces from OneLaser's own Hydra 16 testimonial (HdP62cQVzs0, Nate Dittmar's layered lake maps): the
// head cutting an eagle, a fish and an owl in hand, a layered map, his clock, the Lake Minnetonka map, a wall of ornaments.
// The user asked for no whole first-generation machine after the opening and not the car-shop scenes. Subtitles cropped off.
// Desktop 2048x882 and upright phone cut in Files as os26-hero-hydra-v4-*.mp4.
// Made with scratchpad hydra/cut.py.
// Cobra (12-22, the user: the official film as the material, our cut): all of it from OneLaser's own "Meet the COBRA: Official Product Tour"
// (F1ZJvoeANgk, the host beside a Cobra 10): the host and the whole machine ("COBRA 10" on its side), the head over the bed, the touch
// screen, engraving leatherette, a patch being engraved, and last the finished national-park patches. Its subtitles are cropped off, no shot
// with a caption box is used. In the first shot only the empty wall at the left is drawn wider (desktop) or the top is dark (phone), so the headline stands clear of the host. Desktop
// 2048x882 and upright phone cut in Files as os26-hero-cobra-v3-desktop.mp4 and -v4-phone.mp4. Made with scripts/media/cobra-cut.py.
// VertiGo (12-10, same order): opens on the whole VertiGo in OneLaser's setup guide (qAn4HhGjRDs), its door opening, then the
// trade-show film "Vertigo is the World's BEST Tumbler Machine" (CwMCGw1aPTA, OneLaser x LensDigital): the VertiGo at the
// booth, loading a tumbler, engraving a black tumbler, the finished sunglasses and VERTIGO tumblers; then the "B BROOKLYN"
// bottle from a phone clip at the booth (vt1) and, last, the VERTIGO-logo tumbler in hand. The user turned down the setup
// guide's green mountain tumbler as the ending. Subtitles cropped off. Desktop 2048x882 and upright phone cut in Files as
// os26-hero-vertigo-v3-*.mp4. Made with scratchpad vertigo/cut.py.
// All four cut scripts run scratchpad cutcheck.py first: no shot may start or end on frames of the neighbouring source shot
// (Hydra's first cut opened on two frames of the car-shop interview, and those frames became its poster).
// `image` (hero-still-*.webp) is the still shown until the clip plays, and on its own for visitors who turn motion off: made in
// ChatGPT from the team's white-background photos of exactly that model (style "real workshop", chosen 12-09), machine on the
// right, left side calm for the headline, no people. Checked against the reference photo for logo, lettering and panels.
// Redrawn 12-13 (the user: one size for all, machines not oversized on wide screens): each machine pulled back to a moderate
// size on the right, at true scale (Hydra/Cobra waist-high on the floor, XRF on a bench, VertiGo on a counter with 7 in
// tumblers). Every still is a 1536x640 strip (`image`), a 1200x667 tablet cut (`imageTablet`, 600-860px) and a 750x938
// upright phone cut (`imagePhone`), all from one generation; scripts/check-home-media.mjs keeps those sizes. The strip never stretches past its shape (styles.css .ih-band).
// The user wants these workshop stills kept under the clips (12-10), not the clips' first frames.
// scripts/check-home-media.mjs keeps the banner and the cards on the store's own files.
export const heroSlides = [
  ...(SHOP && saleOn ? [SHOP_PROMO.slide] : []), // the campaign's own slide comes first
  { eyebrow: bf ? "Black Friday · Ends Nov 30" : "XRF 38W", title: SERIES_COPY.xrf.slogan, text: bf ? "Desktop RF laser, now $1,000 off." : SERIES_COPY.xrf.line, long: !bf, image: "hero-still-xrf.webp", imagePhone: "hero-still-xrf-phone.webp", imageTablet: "hero-still-xrf-tablet.webp", ms: 15050, video: "https://cdn.shopify.com/videos/c/o/v/e6d156544ed24afab9984669ebdc60fe.mp4", videoPhone: "https://cdn.shopify.com/videos/c/o/v/a56d026578e1404ebd7761ba30252dae.mp4", to: "/products/onelaser-xrf-desktop-laser-machine", dark: true, countdown: !SHOP },
  { eyebrow: "Hydra Gen2", title: SERIES_COPY.hydra.slogan, text: SERIES_COPY.hydra.sub, image: "hero-still-hydra9-gen2.webp", imagePhone: "hero-still-hydra9-gen2-phone.webp", imageTablet: "hero-still-hydra9-gen2-tablet.webp", ms: 15200, video: "https://cdn.shopify.com/videos/c/o/v/f8965ac041144494b735dc1ecd2562ff.mp4", videoPhone: "https://cdn.shopify.com/videos/c/o/v/daabfee619c0438693be3b078eca2caf.mp4", to: "/collections/hydra-gen2", dark: true },
  { eyebrow: "Cobra Series", title: SERIES_COPY.cobra.slogan, text: bf ? "90–130W CO₂ cutting from $3,999." : "90–130W CO₂ glass-tube cutting for wood and acrylic.", image: "hero-still-cobra10.webp", imagePhone: "hero-still-cobra10-phone.webp", imageTablet: "hero-still-cobra10-tablet.webp", ms: 15800, video: "https://cdn.shopify.com/videos/c/o/v/6ea3de3035834e8e949049c60402f067.mp4", videoPhone: "https://cdn.shopify.com/videos/c/o/v/8fbffcbdb5c34f44a6dcd87e75f56b5c.mp4", to: "/collections/cobra-series", dark: true },
  { eyebrow: "VertiGo", title: SERIES_COPY.vertigo.slogan, text: SERIES_COPY.vertigo.line, long: true, image: "hero-still-vertigo.webp", imagePhone: "hero-still-vertigo-phone.webp", imageTablet: "hero-still-vertigo-tablet.webp", ms: 15250, video: "https://cdn.shopify.com/videos/c/o/v/cbb929675f1442aa8daad8f588fc70aa.mp4", videoPhone: "https://cdn.shopify.com/videos/c/o/v/7298191b377f4a4b8eacd80d4dfe9b0d.mp4", to: "/products/vertigo-vertical-laser-engraver", dark: true },
];

export const categoryRail = [
  ["XRF Series", "/collections/xrf-series", "onelaser-xrf-desktop-laser-machine"],
  ["Cobra Series", "/collections/cobra-series", "cobra-10-100w-co2-laser-engraver-cutter"],
  ["Hydra Gen2", "/collections/hydra-gen2", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine"],
  ["VertiGo", "/collections/vertigo", "vertigo-vertical-laser-engraver"],
  ["Rotary", "/collections/rotary", "piburn-omni-for-onelaser"],
  ["Fume Extractors", "/collections/fume", "filtrabox-compact-x"],
  ["Lens & Optics", "/collections/optics", "2-inch-focal-lens-laser-engraver"],
  ["Chillers", "/collections/cooling", "onelaser-industrial-chiller-for-hydra-laser-engraver"],
  ["Materials", "/collections/materials", "1-8-glitter-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting"],
];

// One flagship per machine line, so the home page does not repeat the same machines module after module.
export const hot = [
  "onelaser-xrf-desktop-laser-machine", "hydra-7-gen-2-70w-rf-co2-dual-laser-machine", "cobra-8-90w-co2-laser-engraver-cutter",
  "vertigo-vertical-laser-engraver",
];

// Lifestyle backgrounds for the What's Hot tiles: generated with ChatGPT from the official 1laser.com renders (2026-11-16).
export const hotImages = {
  "onelaser-xrf-desktop-laser-machine": "hot-xrf.jpg", "hydra-7-gen-2-70w-rf-co2-dual-laser-machine": "hot-hydra7.jpg",
  "cobra-8-90w-co2-laser-engraver-cutter": "hot-cobra8.jpg", "vertigo-vertical-laser-engraver": "hot-vertigo.jpg",
  "piburn-omni-for-onelaser": "hot-piburn.jpg", "onelaser-x-series-riser-base": "hot-riser.jpg", "filtrabox-micro": "hot-filtrabox.jpg",
};

export const bestSellers = [
  "onelaser-xrf-desktop-laser-machine", "cobra-10-100w-co2-laser-engraver-cutter", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine",
  "vertigo-vertical-laser-engraver", "hydra-7-gen-2-70w-rf-co2-dual-laser-machine",
];

export const promoBanner = { kicker: "OneLaser Store Picks", title: "Black Friday: save up to $3,000", text: "Every machine and accessory currently on sale, in one place.", product: "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", image: "promo-hydra9.jpg", to: "/collections/deals" };

export const seriesBlocks = [
  { kicker: "Create anywhere", title: "Desktop", name: "XRF 38W", text: "Air-cooled RF, true 3G acceleration and a 0.07 mm laser spot in an all-in-one desktop machine.", image: "home-product-xrf-scene.webp", to: "/products/onelaser-xrf-desktop-laser-machine", view: "/collections/machines", viewLabel: "Explore Desktop Machines and Accessories",
    picks: ["onelaser-xrf-desktop-laser-machine", "vertigo-vertical-laser-engraver", "onelaser-x-series-riser-base", "onelaser-automatic-conveyor-feeder"] },
  { kicker: "For production", title: "Workshop", name: "Cobra Series", text: "90W to 130W glass CO₂ power with Smart Dual Air-Assist for wood, acrylic and leather.", image: "home-product-cobra-scene.webp", to: "/collections/cobra-series", view: "/collections/cobra-series", viewLabel: "Explore Cobra Machines and Accessories",
    picks: ["cobra-8-90w-co2-laser-engraver-cutter", "cobra-10-100w-co2-laser-engraver-cutter", "cobra-14-130w-co2-laser-engraver-cutter", "onelaser-industrial-chiller-for-hydra-laser-engraver"] },
  { kicker: "Scale up", title: "Industrial", name: "Hydra Gen2", text: "70W RF Pro or 38W RF + glass-tube Hybrid configurations for precision, speed and scale.", image: "home-product-hydra-gen2-scene.webp", to: "/collections/hydra-gen2", view: "/collections/hydra-gen2", viewLabel: "Explore Hydra Gen2 Machines and Accessories",
    picks: ["hydra-7-gen-2-70w-rf-co2-dual-laser-machine", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", "hydra-13-gen-2-70w-rf-co2-dual-laser-machine", "hydra-16-gen-2-70w-rf-co2-dual-laser-machine"] },
  { kicker: "Complete your setup", title: "Accessories & Materials", name: "Built for OneLaser", text: "Rotaries, fume extraction, optics and laser-ready materials tested for OneLaser machines.", image: "home-product-vertigo-scene.webp", to: "/collections/accessories", view: "/collections/accessories", viewLabel: "Explore Accessories and Materials",
    picks: ["piburn-omni-for-onelaser", "filtrabox-micro", "1-8-glitter-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting", "makerdepot-1-0mm-no-foam-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting"] },
];

// TODO(team): confirm each promise with the boss before launch.
export const benefits = [
  ["30-Day Easy Returns", "Changed your mind? Conditions apply."],
  ["3-2-1 Warranty", "3-year mechanical, 2-year electrical, 1-year optics on X Series and Hydra."],
  ["U.S.-Based Support", "Talk to real laser engineers."],
  ["Official Accessories", "Tested for OneLaser machines."],
  ["Secure Payment", "Encrypted checkout."],
];

export const faq = [
  ["What is the return policy?", SHOP ? SHOP_COPY.returnsAnswer : "OneLaser offers 30-day easy returns. See the Refund Policy on 1laser.com for conditions."],
  ["What warranty is included?", "X Series (XRF, XT) and Hydra: 3-year mechanical parts, 2-year electrical components, 1-year optics and laser source. Cobra: 1-year mechanical and electrical (optical lenses not covered). VertiGo: 1-year mechanical and electrical, 6-month laser source, 1-month lens and mirror."],
  ["Where can I get help choosing?", "Book a free sales consultation call or contact U.S.-based support from the Support page."],
];

/* Which machines each accessory fits, for the accessories list's "Fits my machine" filter (Collection.jsx).
   Taken from each accessory's own store page (title, version names, its "Compatible with…" lines), read 2026-12-10.
   Machines as an owner knows them: X Series (XRF, and the earlier XT), VertiGo, Cobra (8/10/14), Hydra Gen2 RF only
   (Hydra 7, and 9/13/16 bought as RF), Hydra Gen2 Hybrid (9/13/16 with RF + glass tube), Hydra Gen1 (the earlier Hydra).
   "glass" = every machine with a glass CO2 tube (Cobra, Hydra Gen2 Hybrid, Hydra Gen1).
   An accessory missing here, or with [], is not shown once a machine is picked (scripts/check-fits.mjs: every accessory
   in the catalog must be listed). ASK = the store page names no machine, or only says "OneLaser engravers": mapped as
   noted and waiting for the team to confirm (docs/pre-launch-list.md). */
export const MACHINE_FITS = [
  ["x", "X Series (XRF, XT)"],
  ["vertigo", "VertiGo"],
  ["cobra", "Cobra"],
  ["hg2rf", "Hydra Gen2, RF only"],
  ["hg2hy", "Hydra Gen2 Hybrid (RF + glass tube)"],
  ["hg1", "Hydra Gen1"],
];
const RF_GLASS_HYDRA = ["x", "hg2rf", "hg2hy", "hg1"]; // "X Series & Hydra", "Hydra Series, Hydra Gen2, X Series"
const GLASS = ["cobra", "hg2hy", "hg1"];
const FLOOR_AND_DESKTOP = ["x", "cobra", "hg2rf", "hg2hy", "hg1"]; // "XRF, Hydra, and Cobra series"
const ALL = ["x", "vertigo", "cobra", "hg2rf", "hg2hy", "hg1"];
export const fits = {
  "multi-function-rotary-axis-57-motor": FLOOR_AND_DESKTOP, // "Compatible with all OneLaser laser engravers, including the XRF, Hydra, and Cobra series"
  "piburn-omni-for-onelaser": FLOOR_AND_DESKTOP, // versions "X Series (XRF)" and "Hydra/Cobra Series"
  "piburn-v-for-onelaser": FLOOR_AND_DESKTOP, // ASK: "designed to work with OneLaser laser engravers"; mapped like the rotary axis (VertiGo has its own rotary)
  "piburn-lite-for-onelaser": FLOOR_AND_DESKTOP, // ASK: "designed to work with OneLaser laser engravers", the PiBurn V's slimmer version
  "piburn-grip-for-onelaser": FLOOR_AND_DESKTOP, // ASK: same wording as the PiBurn V
  "piburn-grip-lite-for-onelaser": FLOOR_AND_DESKTOP, // ASK: "ideal for smaller laser machines", no model named
  "piburn-galvo-grip-a-chuck-rotary-for-onelaser": [], // "for Fiber and UV Lasers": none of the CO2 machines above
  "onelaser-industrial-chiller-for-hydra-laser-engraver": GLASS, // "Chiller For Hydra & Cobra Glass Tube Laser System"
  "cw-5200-industrial-water-chiller": GLASS, // "for CO2 glass laser tubes", "up to 150W CO2"
  "co2-glass-laser-tube": ["hg2hy", "hg1"], // versions "For Hydra 9 / 13 / 16 Gen1/2 Dual Laser System"
  "co2-rf-metal-laser-tube": ["x"], // "for OneLaser XRF"
  "3x-laser-beam-expander": RF_GLASS_HYDRA, // "Compatible Models: OneLaser Hydra Series, Hydra Gen2, X Series"
  "25mm-co2-laser-beam-combiner-lens": RF_GLASS_HYDRA, // same list
  "mirror-mounting-bracket-replacement-kit": RF_GLASS_HYDRA, // versions "For X Series Only" and "For Hydra & X Series"
  "2-inch-focal-lens-laser-engraver": RF_GLASS_HYDRA, // ASK (Gen2): "Compatible with: X Series and HYDRA Series"
  "magswitch-lens-holder-replacement-kit": ["x"], // "for X Series laser heads"
  "hydra-focal-lens-tube": ["hg1"], // "for Hydra Gen1 Series"
  "onelaser-automatic-conveyor-feeder": ["x"], // "for OneLaser XRF" (needs the riser base)
  "onelaser-x-series-riser-base": ["x"], // "X" Series Base Booster
  "air-assist-for-laser-engraver-cutter": FLOOR_AND_DESKTOP, // ASK: "works with the OneLaser engraving cutting machines"; VertiGo left out until confirmed
  "filtrabox-micro": ALL, // ASK: fume extractor, no machine named
  "filtrabox-compact-x": ALL, // ASK: "CO2, RF, and diode laser systems"
  "filtrabox-expand-x-2": ALL, // ASK: "Ideal for Hydra series CO2 and hybrid lasers"
  "filtrabox-expand-x-3": ALL, // ASK: no machine named
  "micro-filtrabox-replacement-filters": [], // fit a FiltraBox, not a machine
  "compact-x-filtrabox-replacement-filters": [],
  "expand-x-2-filtrabox-replacement-filters": [],
  "expand-x-3-filtrabox-replacement-filters": [],
  "lightburn-software-pro-license-key": ALL, // ASK (VertiGo): software, no machine named
  "engineer-1-on-1-training-support": ALL, // training for any OneLaser machine
};
/* Marked ASK above: the product pages say "check with us" for these instead of "fits" (src/pages/Supply.jsx). Take a
   handle out once the team has confirmed its machines. */
export const FITS_ASK = ["piburn-v-for-onelaser", "piburn-lite-for-onelaser", "piburn-grip-for-onelaser", "piburn-grip-lite-for-onelaser", "2-inch-focal-lens-laser-engraver", "air-assist-for-laser-engraver-cutter", "filtrabox-micro", "filtrabox-compact-x", "filtrabox-expand-x-2", "filtrabox-expand-x-3"];

// Product-page "Don't Miss Top Accessories", by machine family. TODO(team): confirm compatibility per model.
const common = ["lightburn-software-pro-license-key", "engineer-1-on-1-training-support"];
export const addOns = {
  xrf: ["onelaser-x-series-riser-base", "onelaser-automatic-conveyor-feeder", "multi-function-rotary-axis-57-motor", "filtrabox-micro", ...common],
  vertigo: ["filtrabox-micro", ...common],
  cobra: ["onelaser-industrial-chiller-for-hydra-laser-engraver", "multi-function-rotary-axis-57-motor", "piburn-omni-for-onelaser", "filtrabox-compact-x", ...common],
  hydra: ["multi-function-rotary-axis-57-motor", "piburn-omni-for-onelaser", "filtrabox-compact-x", "2-inch-focal-lens-laser-engraver", ...common],
};
/* "Frequently bought together" on the page of a machine the add-ons app has no list for: our own, three at a time with "Show others"
   (snippets/os26-picks.liquid, ownAddons() in src/shopify/swap.js). The rotary is PiBurn's for fiber and UV galvo lasers. */
export const OWN_PICKS = { "cobra-galvo-fiber-laser-marking-machine": ["piburn-galvo-grip-a-chuck-rotary-for-onelaser", "lightburn-software-pro-license-key", "filtrabox-micro", "micro-filtrabox-replacement-filters", "filtrabox-compact-x", "compact-x-filtrabox-replacement-filters"] };
/* The cart drawer's "Pairs well with it" (snippets/os26-cart-pairs.liquid, written by scripts/shopify-theme.mjs; after the
   cart drawer design the user chose 2026-12-11): for each machine in the cart, its family's add-ons above, the rotary,
   LightBurn and training first, then the rest; up to three that are in stock and not in the cart yet. Machines the
   catalog does not list yet are named here with their family. Any other product of type "Laser" gets LightBurn and training. */
/* Sold as final sale (Refund Policy: "Software and other related services purchases are final and non-refundable"):
   the cart drawer leaves them out of its 30-day returns line. Products of type "Consultation" (training, demo hosts,
   calls) count as services too. */
export const DRAWER_FINAL_SALE = ["lightburn-software-pro-license-key", "onelaser-online-machine-guidance", "laser-training-courses"];
export const DRAWER_FIRST = ["multi-function-rotary-axis-57-motor", "lightburn-software-pro-license-key", "engineer-1-on-1-training-support"];
/* After the add-ons, the same list offers sheets to work with, next to every machine (the user, 12-22: "所有机器 都可以搭配材料来卖"):
   up to three that are in stock and not in the cart yet. VertiGo turns round pieces, so it gets the leatherettes (they wrap
   around a cup); the Cobra Galvo, a fiber laser for metal, gets none (gpt-review 12-24: clear acrylic was offered, which it can't mark); the others get leatherette and acrylic. Names and pack sizes: MATERIALS in src/data/supplies.js. */
const HERITAGE = "makerdepot-1-5mm-heritage-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting", NO_FOAM = "makerdepot-1-0mm-no-foam-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting";
const SHEETS = [HERITAGE, "1-8-frosted-matte-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting", "1-8-glitter-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting", NO_FOAM, "1-8-translucent-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting"];
export const DRAWER_MATERIALS = { all: SHEETS, vertigo: [NO_FOAM, HERITAGE, "makerdepot-carbon-fiber-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting"], galvo: [] };
/* Machines shown but not for sale yet (the user, 12-22: "XRF gen2 不能加购不能下单 按钮上写敬请期待吧"): every buy button reads
   "Coming soon" and does nothing, on their own page (the build writes snippets/os26-soon.liquid from this list, main-product.liquid
   draws the button) and in the redesign's cards; src/shopify/cart.js refuses them. On sale: take the handle out here. */
export const COMING_SOON = ["xrf-gen2-desktop-laser-38w-70w-rf-metal-tube", "cobra-galvo-fiber-laser-marking-machine"];
export const soon = (handle) => COMING_SOON.includes(handle);
/* Machines the site does not mention at all: no home card, no comparison, no link or price from the assistant, anywhere but on their own page.
   Empty: XRF Gen2 is shown, "Coming soon". The other places to take out with it are listed in docs/launch-steps.md. */
export const HIDDEN = [];
/* "Compare models" on machine pages (src/components/CompareMachines.jsx): the machines a picker offers, by product line,
   in the menu's order. Only machines the store sells right now are offered (prices and stock come from the store).
   COMPARE_NOT_BESIDE: not offered on another machine's page (the user, 12-22: "购买页的机器对比 不要放 XT"), nor is a
   machine that is not for sale yet ("也暂时不出现在产品购买页的机器对比"); its own page and the machines listing keep it. */
export const COMPARE_NOT_BESIDE = ["onelaser-xt-desktop-laser-machine", ...COMING_SOON];
export const COMPARE_LINES = [
  ["X Series", ["xrf-gen2-desktop-laser-38w-70w-rf-metal-tube", "onelaser-xrf-desktop-laser-machine", "onelaser-xt-desktop-laser-machine"]],
  ["VertiGo", ["vertigo-vertical-laser-engraver"]],
  ["Cobra Series", ["cobra-8-90w-co2-laser-engraver-cutter", "cobra-10-100w-co2-laser-engraver-cutter", "cobra-14-130w-co2-laser-engraver-cutter"]],
  ["Hydra Gen2", ["hydra-7-gen-2-70w-rf-co2-dual-laser-machine", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", "hydra-13-gen-2-70w-rf-co2-dual-laser-machine", "hydra-16-gen-2-70w-rf-co2-dual-laser-machine"]],
  ["Hydra Gen1", ["onelaser-hydra-9-laser-engraving-machine", "onelaser-hydra-16-cabinet-dual-laser-system-with150w-glass-tube-and-38w-rf-metal-tube"]],
];
/* Machines the bundled catalog does not hold yet: the short name and "best for" line (specs: src/data/compare.js; none yet for the Cobra Galvo, so it is in no comparison).
   Price and picture come from the store; the GitHub preview has none, so it leaves them out. */
export const COMPARE_EXTRA = {
  "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube": { name: "XRF™ Gen2", bestFor: "Personalized gifts, photos and small spaces" },
  "cobra-galvo-fiber-laser-marking-machine": { name: "Cobra™ Galvo", bestFor: "Metal tags, tools and nameplates" },
};
export const DRAWER_MACHINES = { "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube": "xrf" };


/* ---------- Home, Insta360-style (2026-11-17) ---------- */
// Tabs of the product block. Each tab shows up to six cards; "all" is the View all link.
/* Home product tabs: one per series group, named series + a plain hint, in price order (desktop → value CO₂ → industrial), so
   the tab matches the menu and the banners; previous models stay on their collection page. Each note: the official slogan
   word for word (machine-slogans) + one fact. Not "Best for cutting": the Hydra Hybrid cuts too. */
export const homeTabs = [
  { label: "Most popular", all: "/collections/machines", picks: ["onelaser-xrf-desktop-laser-machine", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", "cobra-10-100w-co2-laser-engraver-cutter", "vertigo-vertical-laser-engraver", "hydra-7-gen-2-70w-rf-co2-dual-laser-machine", "cobra-8-90w-co2-laser-engraver-cutter"] },
  { label: "XRF & VertiGo · Desktop", note: "X Series: The King of RF Desktop Lasers. VertiGo: World’s First Rotary Laser for Drinkware. 38W RF; XRF Gen2 also comes in 70W.", all: "/collections/machines", picks: ["xrf-gen2-desktop-laser-38w-70w-rf-metal-tube", "onelaser-xrf-desktop-laser-machine", "vertigo-vertical-laser-engraver"] },
  { label: "Cobra · Value CO₂", note: "Cobra Series: Peak Glass Laser Within Reach. 90–130W glass-tube CO₂ floor machines for cutting wood and acrylic.", all: "/collections/cobra-series", picks: ["cobra-8-90w-co2-laser-engraver-cutter", "cobra-10-100w-co2-laser-engraver-cutter", "cobra-14-130w-co2-laser-engraver-cutter", "cobra-galvo-fiber-laser-marking-machine"],
    noteWith: ["cobra-galvo-fiber-laser-marking-machine", "Cobra Series: Peak Glass Laser Within Reach. Cobra Galvo marks metal. Cobra 8, 10 and 14 are 90–130W glass-tube CO₂ floor machines for cutting wood and acrylic."] /* said while that card shows */ },
  { label: "Hydra · Industrial", note: "Hydra Gen2: The Endgame of Industrial CO₂ Lasers. 70W RF floor machines; Hydra 9 and up also come as an RF + glass-tube Hybrid that cuts.", all: "/collections/hydra-gen2", picks: ["hydra-7-gen-2-70w-rf-co2-dual-laser-machine", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", "hydra-13-gen-2-70w-rf-co2-dual-laser-machine", "hydra-16-gen-2-70w-rf-co2-dual-laser-machine"] },
];
/* Home product cards: the clip a card plays by itself while it is on screen (Home.jsx, useCardClip). Each clip is one full
   turn of the machine's own 3D model on white (3d-models/<machine>, os26-card-<model>-turn.mp4); the visitor does not
   steer it. The XRF 38W turns its own first-generation model (from the team's "XRF和XT-外壳" file), never the
   XRF Gen2's. One clip per card, of the exact model the card sells;
   scripts/check-home-media.mjs fails the build if two cards share a clip. Upright 3:4 like the card, no sound, in the
   store's Files; the card blends the white into its own colour. The previous models have no clip. */
export const cardVideo = {
  "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube": { src: "https://cdn.shopify.com/videos/c/o/v/2663475159e3483684d409d642336dc0.mp4" },
  "onelaser-xrf-desktop-laser-machine": { src: "https://cdn.shopify.com/videos/c/o/v/478f4b5dce5f4120baa64ffbe6eaa2fd.mp4" },
  "vertigo-vertical-laser-engraver": { src: "https://cdn.shopify.com/videos/c/o/v/359b72eeb3a84e12ba83dc3857561743.mp4" },
  "hydra-7-gen-2-70w-rf-co2-dual-laser-machine": { src: "https://cdn.shopify.com/videos/c/o/v/9f740065e9fa4d7caad61589e13adca6.mp4" },
  "hydra-9-gen-2-70w-rf-co2-dual-laser-machine": { src: "https://cdn.shopify.com/videos/c/o/v/ff50839c5e3948f18beb237be0c6a685.mp4" },
  "hydra-13-gen-2-70w-rf-co2-dual-laser-machine": { src: "https://cdn.shopify.com/videos/c/o/v/289f0a385afd4778bce45312f5124e76.mp4" },
  "hydra-16-gen-2-70w-rf-co2-dual-laser-machine": { src: "https://cdn.shopify.com/videos/c/o/v/71d68b4cd46d43528ac019390489c20d.mp4" },
  "cobra-8-90w-co2-laser-engraver-cutter": { src: "https://cdn.shopify.com/videos/c/o/v/90bc8becf56e4a57b24acb1b05b1bea1.mp4" },
  "cobra-10-100w-co2-laser-engraver-cutter": { src: "https://cdn.shopify.com/videos/c/o/v/1e761f75648c41468538b59c4c1678f1.mp4" },
  "cobra-14-130w-co2-laser-engraver-cutter": { src: "https://cdn.shopify.com/videos/c/o/v/2efbead09b554246beba48d297811164.mp4" },
  "cobra-galvo-fiber-laser-marking-machine": { src: "https://cdn.shopify.com/videos/c/o/v/66b61326bc6e4790bfa8e05228f97c14.mp4" }, // the F30, the option its page opens on
};
export const homeFeature = { title: "Hydra 9 Gen2", text: ["70W RF, or RF + glass-tube hybrid.", SHOP ? "Holiday pricing through Dec 31." : "Save up to $3,000 this Black Friday."], image: "promo-hydra9.jpg", to: "/products/hydra-9-gen-2-70w-rf-co2-dual-laser-machine" };
export const interests = [
  ["Wood décor", "home-project-walnut-mountain-wall.webp", "/collections/hydra-gen2"],
  ["Leather goods", "home-project-batch-leather-gifts.webp", "/collections/xrf-series"],
  ["Acrylic signs", "home-project-large-acrylic-sign.webp", "/collections/cobra-series"],
  ["Drinkware", "home-project-vertigo-corporate-tumbler-batch.webp", "/collections/vertigo"],
  ["Weddings & events", "home-project-etsy-wedding-welcome-suite.webp", "/collections/machines"],
  ["Acrylic sheets", "material-acrylic.webp", "/collections/acrylic"],
  ["Leatherette", "material-leather.webp", "/collections/leatherette"],
];
// TODO(team): replace with real customer stories and links once marketing supplies them.
export const homeStories = [
  ["XRF 38W: an RF laser for the desktop", "Air-cooled RF, true 3G acceleration and a 0.07 mm laser spot.", "hot-xrf.jpg", "/products/onelaser-xrf-desktop-laser-machine"],
  ["Hydra Gen2: RF precision at industrial scale", "70W RF Pro or 38W RF + glass-tube Hybrid configurations.", "hot-hydra7.jpg", "/collections/hydra-gen2"],
  ["Cobra Series: workshop cutting power", "90W to 130W glass CO₂ for wood, acrylic and leather.", "hot-cobra8.jpg", "/collections/cobra-series"],
  ["VertiGo: built for drinkware", "Tumblers stand upright. The rotary is built in.", "hot-vertigo.jpg", "/products/vertigo-vertical-laser-engraver"],
  ["PiBurn OMNI: rotary engraving", "Roller and chuck modes with two drive systems and two motors.", "hot-piburn.jpg", "/products/piburn-omni-for-onelaser"],
];

// One-line card slogans (Insta360 cards carry a single short line). Facts come from the product names and specs.
export const shortSlogans = {
  "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube": SERIES_COPY.xrfGen2.slogan,
  "cobra-galvo-fiber-laser-marking-machine": "30W fiber or 60W MOPA, made for metal.",
  "onelaser-xrf-desktop-laser-machine": SERIES_COPY.xrf.slogan,
  "vertigo-vertical-laser-engraver": SERIES_COPY.vertigo.slogan,
  "cobra-8-90w-co2-laser-engraver-cutter": "90W CO₂, the entry Cobra.",
  "cobra-10-100w-co2-laser-engraver-cutter": SERIES_COPY.cobra.slogan,
  "cobra-14-130w-co2-laser-engraver-cutter": "130W CO₂ with a large bed.",
  "hydra-7-gen-2-70w-rf-co2-dual-laser-machine": "The smallest Hydra, with a 70W RF laser.",
  "hydra-9-gen-2-70w-rf-co2-dual-laser-machine": SERIES_COPY.hydra.slogan,
  "hydra-13-gen-2-70w-rf-co2-dual-laser-machine": "A bigger bed for bigger jobs.",
  "hydra-16-gen-2-70w-rf-co2-dual-laser-machine": "The largest Hydra.",
};

// Home video module. Lists supplied by the team on 2026-11-18; titles and channels read from YouTube. [id, title, channel]
// The brand, TV, news and trade-show videos play in the home credibility block; this module keeps the machine videos.
export const homeVideos = [
  { label: "XRF", items: [
    ["RxgWwJg5kAk", "Behind The Maker Ep. 001 | Holly Whiteside", "OneLaser"],
    ["jNaj50MkKiE", "I Was Wrong About the One Laser X Desktop Laser", "Make or Break Shop"],
    ["zHtW_nGm19U", "Pro Desktop Laser at a Budget Price - OneLaser X Series Review", "Make or Break Shop"],
    ["r5m8As2oOJ4", "Hobby Laser vs. OneLaser XRF: Does Speed Actually Matter?", "OneLaser"],
    ["j0WL-yfH3wE", "OneLaser XRF Overview | The Best Budget Friendly Desktop RF Laser", "ESENTL LASERHYDE"],
  ] },
  { label: "Hydra", items: [
    ["y0YUu-4rx7A", "Should You Get an Industrial Size Laser?", "Make or Break Shop"],
    ["HhpgAgg2ZCs", "My Biggest Regret After a Year With the OneLaser Hydra...", "OneLaser"],
    ["HdP62cQVzs0", "The Machine Behind His Best-Selling Maps | OneLaser Hydra 16 Testimonial", "OneLaser"],
    ["Fqtlsk_NsKM", "Is the OneLaser Hydra 13 Worth It? A Pottery Owner's Honest Review", "OneLaser"],
    ["mUyYcwdeC1g", "Year review ONELaser Hydra 9", "Ash&Ember Woodshop"],
    ["vf5KO_kGgmU", "How We Built The Fast & Furious Supra Interior (And How We Do It Now)", "OneLaser"],
    ["sJx0-QZcXWo", "Onelaser Hydra 9 | Ultimate Setup Guide", "Rise N Grind Workshop"],
  ] },
  { label: "VertiGo", items: [
    ["CwMCGw1aPTA", "Vertigo is the World's BEST Tumbler Machine", "LensDigital"],
    ["G9fXsZAbUXs", "If You Sell Tumblers, Buy This Laser", "Make or Break Shop"],
  ] },
  { label: "Cobra", items: [
    ["fdmr7l_crhI", "Perfecting Leatherette Hat Patches with the OneLaser Cobra 10 & XRF RF Tube", "ESENTL LASERHYDE"],
    ["F1ZJvoeANgk", "Meet the COBRA™: Official Product Tour & Launch Announcement", "OneLaser"],
    ["UxN-bVOpAKg", "I Spent 10 Years Evaluating Lasers—Here's Why I Chose the Cobra", "OneLaser"],
  ] },
];

// The rest of the team's list above, in the home video wall (Home.jsx, Credibility) after the brand, TV, news and show
// films: every video the team sent is on the home page, there or in the owners' band (scripts/check-home-media.mjs).
// [id, tag, title]
export const wallMoreFilms = [
  ["F1ZJvoeANgk", "Product tour", "Meet Cobra: the official tour"],
  ["r5m8As2oOJ4", "Speed test", "Hobby laser vs. XRF: does speed matter?"],
  ["j0WL-yfH3wE", "Creator review", "ESENTL LASERHYDE: an XRF overview"],
  ["y0YUu-4rx7A", "Creator review", "Make or Break Shop: should you get an industrial-size laser?"],
  ["G9fXsZAbUXs", "Creator review", "Make or Break Shop: if you sell tumblers, buy this laser"],
  ["CwMCGw1aPTA", "Creator review", "LensDigital: VertiGo, the best tumbler machine"],
  ["zHtW_nGm19U", "Creator review", "Make or Break Shop reviews the X Series"],
  ["jNaj50MkKiE", "Creator review", "Make or Break Shop: I was wrong about the X"],
];

// Home buying FAQ (after "Questions? Answers." on thunderlaserusa.com). Answers restate the policies and pages on 1laser.com.
export const homeFaq = [
  ["Which machine is right for me?", "Tap “Find my machine” at the top of any page and answer six quick questions, compare every model side by side, or book a call with a OneLaser engineer."],
  ["What warranty is included?", "X Series (XRF, XT) and Hydra: 3-year mechanical parts, 2-year electrical components, 1-year optics and laser source. Cobra: 1-year mechanical and electrical (optical lenses not covered). VertiGo: 1-year mechanical and electrical, 6-month laser source, 1-month lens and mirror."],
  ["Can I return a machine?", SHOP ? SHOP_COPY.returnsAnswer : "OneLaser offers 30-day easy returns. See the Refund Policy on 1laser.com for conditions."],
  ["Is financing available?", "Yes. OneLaser works with Shop Pay Installments, Affirm and ClickLease. Rates and terms depend on the lender's approval."],
  ["Which software does it work with?", "OneLaser machines work with LightBurn, MakerBoost AI and RDWorks on Windows and macOS."],
  ["How does support work after I buy?", "You talk to U.S.-based support engineers by phone, email or a support ticket. Contact them from the Support page."],
  ["How much is shipping?", "Machines ship by freight: the rate and delivery date are confirmed after we review your address. For smaller items, shipping is calculated at checkout. See the Shipping Policy for details."],
];

// Home owner reviews. Real reviews copied word for word (shortened only with "…") from the Judge.me widgets on the 1laser.com
// product pages, read 2026-11-18. verified = Judge.me "verified buyer" flag.
// The rating is not typed in: it is the review-weighted average of the per-machine Judge.me figures below (read 2026-11-24 from
// each product page), so the headline, its count and the per-machine links can never disagree. There is no single 1laser.com page
// with an overall score (the testimonials page has none), so every "see the reviews" link goes to one machine's review section.
// The Gen2, Cobra and VertiGo pages have no reviews yet.
const REVIEWED = [
  ["onelaser-xrf-desktop-laser-machine", "XRF 38W", 4.94, 50],
  ["onelaser-hydra-9-laser-engraving-machine", "Hydra 9", 4.9, 20],
  ["onelaser-xt-desktop-laser-machine", "XT", 4.89, 18],
  ["onelaser-hydra-16-cabinet-dual-laser-system-with150w-glass-tube-and-38w-rf-metal-tube", "Hydra 16", 5, 4],
].map(([handle, name, avg, count]) => ({ handle, name, avg: avg.toFixed(2), count, url: `https://www.1laser.com/products/${handle}#judgeme_product_reviews` }));
const reviewTotal = REVIEWED.reduce((n, m) => n + m.count, 0);
export const homeReviews = {
  machines: REVIEWED,
  count: reviewTotal,
  average: (REVIEWED.reduce((s, m) => s + Number(m.avg) * m.count, 0) / reviewTotal).toFixed(2),
  items: [
    { name: "Thomas M Eichhorn", product: "XRF 38W", date: "May 2026", verified: true, text: "I absolutely love this laser. And for the record, I have four other lasers, none of which are OneLasers. If I had the funds, I would replace several of the other lasers I have with OneLasers. Tech support is fantastic and quick to respond, material quality is great." },
    { name: "Chris Vaughn", product: "Hydra 9", date: "May 2025", verified: false, text: "Finally got to use my glass tube (100w) in my Hydra 9 today! Man what a difference it makes when cutting! So much faster and reliable to cut! Really stoked on my purchase with this machine" },
    { name: "James Kirk", product: "XRF 38W", date: "Jun 2026", verified: true, text: "I started out with a Full Spectrum K40 style, upgraded to a GlowForge, dabbled with some blue diode lasers, but the XRF is amazing. Smooth, solid, relatively quiet, accurate. I love it! Puts the joy back into creating." },
    { name: "Emily R.", product: "Hydra 16", date: "Mar 2025", verified: false, text: "Needed a laser that could keep up with my growing business, and this one delivers. The airflow control makes a huge difference, no more annoying burn marks. Super happy with it!" },
    { name: "Jack Anderson", product: "XT", date: "Mar 2025", verified: false, text: "The magnetic lens assembly is a lifesaver! Cleaning the lens takes seconds, and the autofocus nails precision every time. The 12x24\" bed handles large plywood cuts smoothly. Perfect for small shops needing pro results without the hassle!" },
  ],
};

/* Every Hydra review, for the Hydra pages (the user, 12-20: "只要是Hydra的评价都放上来，不管是1代还是2代，不管7、9、13、16").
   Word for word from the Judge.me widgets, read 2026-12-20: Hydra 9 has 20, Hydra 16 has 4, no other Hydra page has one yet.
   Two signs the widget shows broken are put right (’ and —); "…" marks the one text the widget itself cuts off in a word.
   Not here, because they are not about owning the machine: three written during the presale, before it shipped (Samuel Martin,
   John Taylor, David Johnson), three about a "laser service" (Jonathan Reed, Aaron Collins, Kevin), and the second copy of
   Taran Hooks's. They stay counted in the score, which is the two pages' own figures, weighted, as above. */
const HYDRA_REVIEWS = [
  { name: "Mary Dick", product: "Hydra 9", date: "Nov 2026", verified: true, text: "Really upped my small business game with this machine! Once you material test you are basically setup,burn and assemble in repeat." },
  ...homeReviews.items.filter((r) => /^Hydra/.test(r.product)),
  { name: "Marcus Lane", product: "Hydra 9", date: "Apr 2025", verified: false, text: "The level of detail the Hydra 9 can get with the RF tube is INSANE IN THA MEMBRANE!" },
  { name: "Taran Hooks", product: "Hydra 9", date: "Mar 2025", verified: true, text: "Been loving it so far! It has fit in perfect for my wife's and I's businesses." },
  { name: "Garry C", product: "Hydra 9", date: "Mar 2025", verified: false, text: "The dual-laser system (100W CO2 + 38W RF) is revolutionary! Seamlessly switching between engraving and cutting in one job via LightBurn saves me hours. The massive 900x600mm bed handles full sheets of acrylic effortlessly. Industrial build quality at half the price of competitors!" },
  { name: "Roy Brown", product: "Hydra 9", date: "Feb 2025", rating: 4, verified: false, text: "Hydra’s modular design saved my back—disassembled it through a standard door! Dual-laser engraving (RF for details + CO2 for deep cuts) on uneven materials? Flawless. Only wish the exhaust fan had a quiet mode for late-night projects." },
  { name: "Ben Murphy", product: "Hydra 9", date: "Mar 2025", verified: false, text: "Love the auto-leveling Z-axis and magnetic bed pins—no more alignment headaches for repeat cuts. The touchscreen interface is pro-level, and the pass-through door lets me engrave long boards. Perfect for small-batch production!" },
  { name: "Mark", product: "Hydra 16", date: "Mar 2025", verified: false, text: "Pre-ordered this beast, and it did not disappoint. …" },
  { name: "Tony Lee", product: "Hydra 9", date: "Mar 2025", verified: false, text: "The 3G acceleration and 1200mm/s speed crush intricate designs without blurring. Upgrading later with the RF tube is genius—future-proofing at its best. Way more value than Thunder or OM Tech at this price!" },
  { name: "Eric Dawson", product: "Hydra 9", date: "Apr 2025", verified: false, text: "Alright so the laser is unboxed. No visible damage. It is packaged pretty well. The only suggestion I have for future orders is to pad the void as well…where my fingers are in the picture and also the door edge…the copper colored part. As I said mine looks great but this area I could see causing problems in shipping for some orders and it’s very easy to pad that area. Hope this helps." },
  { name: "Olivia M.", product: "Hydra 9", date: "Mar 2025", verified: false, text: "I usually find 'easy lens switching' a lie, but this? Actually easy." },
  { name: "Brandon Mitchell", product: "Hydra 9", date: "Apr 2025", verified: false, text: "Huge shout out to Sakura Huang for the major help! On the new Hydra 9 I noticed I was getting a lot of debris..." },
  { name: "Megan S.", product: "Hydra 9", date: "Feb 2025", verified: false, text: "The QuickSwitch lens swap is actually as easy as they say." },
  { name: "Chris J.", product: "Hydra 9", date: "Mar 2025", verified: false, text: "Handles everything I throw at it, no hiccups." },
  { name: "Daniel R.", product: "Hydra 9", date: "Feb 2025", verified: false, text: "Love it!" },
  { name: "Tyler B.", product: "Hydra 9", date: "Feb 2025", verified: false, text: "Makes a big difference." },
];
const hydraRated = REVIEWED.filter((m) => /^Hydra/.test(m.name));
const hydraTotal = hydraRated.reduce((n, m) => n + m.count, 0);
/* The large quotes that change by themselves in "What owners say": lines of the reviews above and of Trustpilot, word for word. */
const HOME_QUOTES = [
  { name: "Thomas M Eichhorn", product: "XRF 38W", q: "If I had the funds, I would replace several of the other lasers I have with OneLasers." },
  { name: "James Kirk", product: "XRF 38W", q: "Smooth, solid, relatively quiet, accurate. I love it! Puts the joy back into creating." },
  { name: "Jason Olsen", product: "XRF · Trustpilot", q: "Tech support is not only here in America but the team is dedicated and passionate and it shows!" },
  { name: "Chris Vaughn", product: "Hydra 9", q: "So much faster and reliable to cut! Really stoked on my purchase with this machine." },
  { name: "David F", product: "XRF · Trustpilot", q: "I like having the RF tube because I'm able to run the laser at higher power and not having any water cooling." },
  { name: "Emily R.", product: "Hydra 16", q: "Needed a laser that could keep up with my growing business, and this one delivers." },
  { name: "Guills785", product: "Trustpilot", q: "No doubt this have to be one of the best laser in the market for sure. I don't regret it one second." },
];
/* Every XRF owner's review, for the XRF page (12-21, after the Hydra pages). Word for word from the Judge.me widgets,
   read 2026-12-21: XRF has 50. Signs the widget shows broken are put right (’ and —). Not here, because they are not
   about owning the machine: written before it shipped or before buying (Robert Rankin, Robert R, Daniel Thompson, Andrew
   Wilson, Michael Harris, Robert Brown, Ryan Campbell, Eric Evans, Jason Lee, Joe Mustar's "cannot review"), about a "laser service" (the rest left out), and one with no name. They stay counted in the
   score, which is the page's own figure. */
const XRF_REVIEWS = [
  { name: "Jeff Kerns", product: "XRF 38W", date: "Nov 2026", verified: true, text: "It is a beast! It has done everything promised. The XRF has been very reliable for me. Set up took some time with the shipping getting it out of alignment. But once dialed in it has been easy to use." },
  { name: "J Tanner", product: "XRF 38W", date: "Nov 2026", verified: true, text: "I love this machine, cuts and engraves wood with immense detail." },
  { name: "Todd Speck", product: "XRF 38W", date: "Oct 2026", verified: true, text: "Excellent machine. Thanks One Laser." },
  { name: "Mark Petrilla", product: "XRF 38W", date: "Jul 2026", verified: true, text: "Very solid laser and worth every penny" },
  { name: "James Kirk", product: "XRF 38W", date: "Jun 2026", verified: true, text: "I started out with a Full Spectrum K40 style, upgraded to a GlowForge, dabbled with some blue diode lasers, but the XRF is amazing. Smooth, solid, relatively quiet, accurate. I love it! Puts the joy back into creating. The only downside I've found is that before, it didn't matter if my material was ⅛ inch or 3 mm, the beam diameter and accuracy made all material fit all slots and cut outs. Now that 0.125 mm really matters!" },
  { name: "Thomas M Eichhorn", product: "XRF 38W", date: "May 2026", verified: true, text: "I absolutely love this laser. And for the record, I have four other lasers, none of which are OneLasers. If I had the funds, I would replace several of the other lasers I have with OneLasers. Tech support is fantastic and quick to respond, material quality is great. Murphy in sales and Shawn in tech support are great! Ease of operation is first rate and the machine is fast! Shipping was quick and the laser was extremely well packed. Took two of us to lift the ‘desktop’ laser to the top of the table but that is okay as it confirms the thing is made solid with good quality metal." },
  { name: "Chantal Dowling", product: "XRF 38W", date: "May 2026", verified: false, text: "My husband and I own a tumbler engraving business. We decided to give OneLaser XRF a try. A tumbler that took 2 hours to engrave with the Xtool only took 43 minutes with the XRF. It has been a learning curve but support has been patient and wonderful. I think this machine will help our business thrive!" },
  { name: "Rell Izzy", product: "XRF 38W", date: "Jul 2025", verified: false, text: "Love this Laser got it as a kickstarter there are something I wish it came with such as an air assist straight out the box and maybe a better camera lens buts overall love the machine I love this laser! I got it as a Kickstarter. There are some things I wish it came with, such as an air assist right out of the box and maybe a better camera lens, but overall, I love the machine." },
  { name: "Brent Schaffer", product: "XRF 38W", date: "Jun 2025", verified: true, text: "After considering several Lasers, I settled on 1/One Laser. I picked this for the power, speed, features, and cost. Being a beginner in CO2 Lasers, I will say the customer support was prompt and helpful. Even though it took a while, tech support answered all my questions in a thorough manner. I liked that. The riser was easy to assemble and the machine worked right out of the box. However, documentation could use some help. Insead of a thumb drive with an outdated manual, give me a bar code to scan . . . that takes me to a special \"Newcomers page\" on your website. It felt like I had to root around to find startup information. I would suggest the webpage give me links to videos for: 1) unpacking and turning on the laser, 2) safety briefing video (Is it safe to watch the laser while it's working?), 3) Turning on the camera & reading in the camera file, 4) send me to Lightburn.docs sight. . . make this easy for a beginner. Having said all that, I would recommend 38W RF machine. So far, the tech support is solid." },
  { name: "Brandon", product: "XRF 38W", date: "May 2025", verified: true, text: "I love the new RF tube and the incredible speeds this machine is capable of." },
  { name: "Laura Bennett", product: "XRF 38W", date: "May 2025", verified: false, text: "My xrf has been working nonstop since I got it on Feb 27th! Engraved on 1/8\" acrylic 20x20\" sheet today. Used dish soap instead of masking paper and so amazed!" },
  { name: "Tyler Reed", product: "XRF 38W", date: "Apr 2025", verified: false, text: "Only had the OneLaser XRF for a few days before having to travel …. Was able to knock out a few signs for some of my friends today and back on the road again for a few days. Can’t wait to have more than a day or two in a row to get to know the machine even better. So far this thing amazes me at the intricate cutting ability and incredible detailed edges of engraving." },
  { name: "Anthony Brooks", product: "XRF 38W", date: "Mar 2025", verified: false, text: "The XRF once you have it figured out is honestly the best tabletop unit available! I know some have had problems but all companies have issues with some units. The difference is 1laser has amazing customer support, will own up to the issues, and once fully working, it is the best bang for your buck." },
  { name: "Mike R", product: "XRF 38W", date: "Mar 2025", verified: false, text: "Absolutely love the RF tube on this machine! The engraving precision is next level, especially with the autofocus system that actually touches the material. Plus, the built-in air assist keeps cuts clean without needing extra gear. Worth every penny for pro-level results!" },
  { name: "Rachel Donovan", product: "XRF 38W", date: "Mar 2025", verified: false, text: "This is impressive! I normally have a heck of a time with mirror acrylic but my 1st test cutting it on my xrf with the 1L parameter chart settings and I can't believe how clean it cut! Thank you 1laser!" },
  { name: "Mark Jc", product: "XRF 38W", date: "Mar 2025", verified: false, text: "I've been using the OneLaser XRF for a few months now, and I'm genuinely impressed. The machine’s build quality is outstanding and every cut or engraving comes out with great precision. Even as a beginner, I found the interface easy to navigate, yet it still offers all the advanced features a pro might need. It’s on the pricier side, but I believe the performance and reliability make it a truly worthwhile investment for anyone serious about their craft." },
  { name: "Michael Robert", product: "XRF 38W", date: "Mar 2025", verified: false, text: "The autofocus probe and air quality sensor are genius touches. I’ve never had such consistent focus across uneven materials, and the exhaust system handles smoke like a champ. Wish more lasers had this combo of pro features at this price!" },
  { name: "Cloud", product: "XRF 38W", date: "Mar 2025", verified: false, text: "The removable magnetic lens is a game-changer for maintenance. Paired with the base riser, it’s so easy to switch between materials like acrylic and wood. The inline red laser alignment is spot-on too—no more guessing where the beam hits!" },
  { name: "Ryan Am", product: "XRF 38W", date: "Mar 2025", verified: true, text: "The speed on this thing is insane 1200mm/s is no joke! I can finish detailed engravings in half the time compared to my old CO2. The touchscreen interface is super intuitive, and the air quality sensor gives peace of mind when working indoors. Highly recommend for small businesses!" },
  { name: "Olivia Chen", product: "XRF 38W", date: "Mar 2025", verified: false, text: "This XRF is the first laser I've ever owned, very impressed with the detailed engraving and cutting on 1/8\" cast acrylic. Looks like my CNC and 3d printer may be taking a backseat for awhile. Absolutely lovin' it!" },
  { name: "Scott Ramirez", product: "XRF 38W", date: "Mar 2025", verified: false, text: "First project on the XRF. Made such quick work of this 3 mm wood and came out perfect." },
  { name: "Nao Nishikikawa", product: "XRF 38W", date: "Feb 2025", verified: false, text: "OneLaser customer service is so good, they will help you anyway they can!!! I am super happy with my purchase for sure!!" },
  { name: "Dana Foster", product: "XRF 38W", date: "Jan 2025", verified: false, text: "I'm so glad I figured out how to do kerf on lightburn! I used to waste so much time and materials on the glowforge just trying to get my bases to fit. Thanks to 1laser for not needing to mask, saved time not weeding." },
  { name: "Mari Odette Kanotz", product: "XRF 38W", date: "Jan 2025", verified: false, text: "I personally have received excellent service and so far an excellent machine and experience! Thanks for all the support" },
  { name: "Steve Milburn", product: "XRF 38W", date: "Jan 2025", verified: false, text: "What I saw today as far as customer service was beyond outstanding. Thank you all at OneLaser for taking it to the next level and taking care of your customers. I look forward to growing with this new family and can't wait to create with my new XRF laser!" },
  { name: "Cole Thomas", product: "XRF 38W", date: "Jan 2025", verified: false, text: "I think you guys are doing great as a new company. Of course there's been hiccups, but you've all worked to remedy them. I'm glad I chose this laser over the others I researched. OneLaser Nation" },
  { name: "Kaydee", product: "XRF 38W", date: "Dec 2024", verified: false, text: "I have had my XRF onelaser machine for over a month now, and this machine is incredible. Personally no issues on the machine, and when I needed help as I am a beginner, the support centre was always there on time to give me a hand. Coming from other brands, Onelaser has exceeded my expectations with communication, support and quality in the machine" },
  { name: "Colby Sechelski", product: "XRF 38W", date: "Dec 2024", verified: false, text: "I own the OneLaser XRF desktop series and it has been a great machine so far. I run a laser engraving business as my full time job and this machine has been out through the wringer already. The engravings are crisp and clear and the cuts are precise and have no char marks! We like the XRF so much we’ve ordered a Hydra 9 as well to add to our line up of work horses" },
  { name: "Steve McConnell", product: "XRF 38W", date: "Jun 2026", rating: 4, verified: true, text: "The XRF is a very fine laser. It is my third desktop laser and I did have problems with getting the camera set up. It would not identify the Apriltag at all I had to resort to the manual setup. It seems to work fine now. I also was able to download the Material settings from Thunderlaser for their 30W laser and that seems to be working also. the only remaining issue is getting the ethernet working. When I initially set it up it worked but now I get no link light when plugged into the ethernet switch. I setup the IP address for my netwok." },
];
const own = (name, items, quotes) => { const m = REVIEWED.filter((x) => x.name === name); return { machines: m, count: m[0].count, average: m[0].avg, items, quotes }; };
export const reviewSets = {
  xrf: own("XRF 38W", XRF_REVIEWS, [
    { name: "Thomas M Eichhorn", product: "XRF 38W", q: "If I had the funds, I would replace several of the other lasers I have with OneLasers." },
    { name: "James Kirk", product: "XRF 38W", q: "Smooth, solid, relatively quiet, accurate. I love it! Puts the joy back into creating." },
    { name: "J Tanner", product: "XRF 38W", q: "I love this machine, cuts and engraves wood with immense detail." },
    { name: "Ryan Am", product: "XRF 38W", q: "I can finish detailed engravings in half the time compared to my old CO2." },
    { name: "Mark Petrilla", product: "XRF 38W", q: "Very solid laser and worth every penny" },
  ]),
  hydra: {
    machines: hydraRated, count: hydraTotal, average: (hydraRated.reduce((s, m) => s + Number(m.avg) * m.count, 0) / hydraTotal).toFixed(2), items: HYDRA_REVIEWS,
    quotes: [
      { name: "Mary Dick", product: "Hydra 9", q: "Really upped my small business game with this machine!" },
      { name: "Chris Vaughn", product: "Hydra 9", q: "So much faster and reliable to cut! Really stoked on my purchase with this machine." },
      { name: "Emily R.", product: "Hydra 16", q: "Needed a laser that could keep up with my growing business, and this one delivers." },
      { name: "Marcus Lane", product: "Hydra 9", q: "The level of detail the Hydra 9 can get with the RF tube is INSANE IN THA MEMBRANE!" },
      { name: "Taran Hooks", product: "Hydra 9", q: "Been loving it so far! It has fit in perfect for my wife's and I's businesses." },
    ],
  },
};
/** Whose reviews a page shows: a Hydra page Hydra owners', the XRF page XRF owners', every other place the
    whole store's (a machine's address says "hydra-9"; a lens or chiller for a Hydra is not one). XRF Gen2 has no owners yet. */
export const reviewSeries = (handle) => (/(^|-)hydra-\d/.test(handle || "") ? "hydra" : /^(onelaser-xrf-desktop|xrf-gen2-desktop-laser)/.test(handle || "") ? "xrf" : "");
export const reviewSet = (series) => reviewSets[series] || { ...homeReviews, quotes: HOME_QUOTES };

// Trustpilot snapshot for the "Read all reviews" dialog. Read from https://www.trustpilot.com/review/1laser.com on 2026-11-18.
// score, count and the star distribution are the real profile figures (all ratings). `items` is a selection of the recent 4 and
// 5-star reviews, copied word for word; long ones are cut at a sentence end and marked with "…". Refresh this by hand from time to time.
export const trustpilot = {
  url: "https://www.trustpilot.com/review/1laser.com", score: "4.2", count: 86, asOf: "Nov 18, 2026",
  stars: [[5, 65], [4, 6], [3, 4], [2, 6], [1, 5]],
  items: [
    { name: "Jason Olsen", rating: 5, date: "May 21, 2026", verified: true, title: "Everything from sales (Lex answered all…", text: "Everything from sales (Lex answered all of my questions over the phone before I purchased) to technical support! Tech support is not only here in America but the team is dedicated and passionate and it shows! Tech support either picks up and answers, or calls me right back, typically within an hour. They helped walk me through setting up my new XRF and navigation of LightBurn which helped get me up in running fast! I also absolutely love the new XRF laser too! It runs about 4 times faster than my S1 diode laser while engraving hat patches and also shows up way darker on my leather hat patches. …" },
    { name: "Heather", rating: 5, date: "Sep 17, 2026", verified: true, title: "I had been researching lasers for a few…", text: "I had been researching lasers for a few years and was very impressed with the One Laser XRF when it first appeared on the market. Fast forward to 2026 and I finally decided to take the plunge. One Laser has been nothing short of spectacular with any questions or concerns I have. They are top notch and always make me feel important. I’m still learning and have yet to complete my first project but support has been second to none. Thank you One Laser and Murphy (you are amazing!)." },
    { name: "Greg Nelson", rating: 5, date: "Oct 25, 2026", verified: true, title: "1laser is doing things right. Tech support is awesome!!", text: "I was very pleased when I had a tech call with you guys. The tech “ Sean “ was very helpful as I needed help setting up the conveyor/feeder. He was very knowledgeable, helpful and patient with me as I am a newbie. I’m confident that when I need help again I’ll be sure to ask for him. Thanks for the help Sean. Greg" },
    { name: "Joe Mustar", rating: 5, date: "Jul 4, 2026", verified: true, title: "I looked at a lot of desktop Co2…", text: "I looked at a lot of desktop Co2 machines for maybe 6 months. We run 2 diodes and needed to upgrade which supplied the push needed. I settled on the OneLaser XRF after seeing the LA Hobby Guy and Bearded Builds both talk so highly of it. I ordered it and it came within a reasonable amount of time, delivered right to my garage door. After about an hour of reading and assembly of the base the machine was set on it and running. …" },
    { name: "Steve Griggs", rating: 5, date: "Jul 10, 2026", verified: true, title: "Everything related to my XRF has been…", text: "Everything related to my XRF has been great, the minor bumps have been my oversight, fit and finish are excellent, easy to work with and results have been excellent. Definitely recommend this laser, looking forward to seeing the nxt advancement !" },
    { name: "Robert Parkhill", rating: 5, date: "Aug 18, 2026", verified: false, title: "Solid company - great product", text: "I purchased my XRF in May 2026. It arrived as scheduled with only minor issues that were quickly resolved. … DO NOT EXPECT everything to go smoothly. That's unrealistic. No company is perfect but it's obvious this company is working hard to deliver a top experience. Once everything was assembled and the machine was operative, all has gone well. I recommend the company without hesitation. …" },
    { name: "David F", rating: 4, date: "May 14, 2026", verified: true, title: "Why I bought the XRF and my first experiences", text: "There are a few things that brought me to ordering the OneLaser XRF. 1) the RF CO2 laser 2) Desk top size 3) The bed size 4) Speed. … I like having the RF tube because I'm able to run the laser at higher power and not having any water cooling. The laser dot size is actually better than my diode laser. … There does remain one issue that I am having with the auto focus. … In all, I am pleased with the function of the laser." },
    { name: "Evan Neal", rating: 5, date: "May 14, 2026", verified: true, title: "The team helped me get a replacement…", text: "The team helped me get a replacement part, even through I bought the machine secondhand. I really appreciate it!" },
    { name: "Edoardo DEPINE Poffo", rating: 5, date: "Jun 9, 2026", verified: true, title: "Great customer support.", text: "Great customer support. They provide instructions in videos and photos on how to troubleshoot the issues. Strongly recommend the brand." },
    { name: "Mark Lee", rating: 5, date: "Aug 14, 2026", verified: true, title: "First class experience", text: "First class experience. Not sure what you are paying Murphy, but he deserves a raise!" },
    { name: "Guills785", rating: 5, date: "Nov 2, 2026", verified: true, title: "No doubt this have to be one of the…", text: "No doubt this have to be one of the best laser in the market for sure . I don't regret it one second." },
    { name: "Josia Timothy", rating: 5, date: "Apr 20, 2026", verified: false, title: "Highly recommended", text: "The customer service was great and being able to chat to someone before buying was even better!" },
  ],
};

// Home "Built for every ambition": Makers / Business / Education, as on www.1laser.com (kicker, heading, the three panel texts and
// images are the official ones, read 2026-11-18). Each segment adds YouTube videos found the same day; titles and channels as published.
// videos: [id, title, channel, what it shows, machine]
const IND = "https://www.1laser.com/cdn/shop/files/home-industry-";
export const homeAmbition = {
  kicker: "Who it's for", title: "Pick the one that sounds like you.",
  text: "See what people like you make, and which machine they use.",
  cta: ["Let's Talk with Our Experts", "/pages/sales-consultation"],
  segments: [
    {
      label: "Makers", title: "Gifts, décor and signs at home.", image: `${IND}makers-v3.webp?v=1788447362`,
      text: "Make one-off gifts, home décor and signs. A desktop machine is usually enough to start.",
      videos: [
        ["0gGxQMZZhOs", "How To Make Leather Patch Hats", "Wrico Goods", "Leather patch hats", "Hydra 9"],
        ["vBxXG9vpgIQ", "Laser ideas to make and sell online", "Peachy Creations", "Products to sell online", "XRF"],
        ["27nhcSEJkso", "Laser Engraving Multicam American Flag Patches", "Us2a Apparel", "Flag patches", "XRF"],
        ["LG3wz6y-tOE", "Engraving Bamboo Cutting Board in the OneLaser XRF 38W", "Peachy Creations", "Cutting boards", "XRF"],
        ["RxgWwJg5kAk", "Behind The Maker Ep. 001 | Holly Whiteside", "OneLaser", "Maker story", "XRF"],
        ["yoV9mOGnW-8", "First attempt at a Rubber Stamp on a Laser", "Peachy Creations", "Rubber stamps", "XRF"],
        ["RMR_8i4D5n8", "How to Engrave Tumblers with PiGrip2 on the OneLaser XRF", "NTX Laser Engraving & Prints", "Tumblers", "XRF"],
      ],
    },
    {
      label: "Business", title: "Orders you can repeat every day.", image: `${IND}business-v3.webp?v=1788447362`,
      text: "Personalized products and repeat orders. The right machine depends on your piece size and how many you make a day.",
      videos: [
        ["WD5has9K3IY", "This Firefighter Made A Six Figure Business With A Laser", "OneLaser", "Six-figure laser business", "OneLaser"],
        ["HdP62cQVzs0", "The Machine Behind His Best-Selling Maps", "OneLaser", "Best-selling maps", "Hydra 16"],
        ["Fqtlsk_NsKM", "Is the OneLaser Hydra 13 Worth It? A Pottery Owner's Honest Review", "OneLaser", "Pottery studio", "Hydra 13"],
        ["godnvdc7raE", "Making 5' Store Signs with the OneLaser Hydra 16", "Maker Foundry", "Store signs", "Hydra 16"],
        ["vf5KO_kGgmU", "How We Built The Fast & Furious Supra Interior", "Stitchcraft Interiors", "Car interiors", "OneLaser"],
        ["sk-OcNSGa1o", "Running Small Production of Tumblers on the OneLaser Hydra 7", "Woodwork by Allan", "Tumbler production", "Hydra 7"],
        ["wdxvI3lI0Bg", "How VertiGo™ Pays for Itself — ROI Explained", "LensDigital", "Tumbler business ROI", "VertiGo"],
        ["MHP87JAPBc8", "Why did they buy a Hydra 9??? | Hooks Design Co", "Bearded Builds Co", "Design shop", "Hydra 9"],
      ],
    },
    {
      label: "Education", title: "Hands-on projects in class.", image: `${IND}education-v3.webp?v=1788447362`,
      text: "Prototyping, design and STEM projects for classrooms, labs and maker spaces, with training and support from our team.",
      // No classroom videos featuring OneLaser were found on YouTube; these are the training videos a class would start with.
      videos: [
        ["EszLHwtuEUw", "Why Your Laser Engraving Looks Terrible (And How to Fix It!)", "OneLaser", "Engraving settings", "OneLaser"],
        ["R8uQVpeXr34", "LightBurn Material Test Card | OneLaser XRF Desktop", "OneLaser", "Material testing", "XRF"],
        ["nKiR0tltDNA", "OneLaser XRF Simple Maintenance Guide", "OneLaser", "Maintenance", "XRF"],
        ["bEAKhA2Wjj4", "OneLaser VertiGo: Step by Step Panel Tutorial", "OneLaser", "Control panel", "VertiGo"],
        ["onc1Xx2wrb8", "Perfect Laser Project Alignment Every Time – Score Mark Method in LightBurn", "Wrico Goods", "Alignment", "OneLaser"],
        ["-Xmny42Ubmo", "What's Inside the ONELASER XRF?", "OneLaser", "How it works", "XRF"],
      ],
    },
  ],
};

/* Home "owners" band (Home.jsx, OwnerReel): owners' own videos on the OneLaser channel and owners' channels. Each card
   shows a frame from inside the video (`frame`: YouTube's automatic stills maxres1–3, which carry no title text), the
   owner, the machine and what they make; a click plays the video in a dialog from `start`. `pos` places the frame in
   the tall card. Names, places and machines are the ones the videos themselves give. */
export const ownerVideos = [
  { id: "vf5KO_kGgmU", start: 25, frame: "maxres2", pos: "62%", who: "Stitchcraft Interiors", where: "Corona, CA", machine: "Hydra Gen2", what: "Custom car interiors, from the Fast & Furious Supra to today's builds" },
  { id: "HdP62cQVzs0", frame: "maxres3", pos: "55%", who: "Nate Dittmar", where: "Minneapolis, MN", machine: "Hydra 16", what: "Layered wooden maps for his retail partners" },
  { id: "RxgWwJg5kAk", frame: "maxres3", pos: "68%", who: "Holly Whiteside", where: "Oceano, CA", machine: "OneLaser", what: "Crafts and gifts, made alongside her nursing job" },
  { id: "Fqtlsk_NsKM", frame: "maxres1", pos: "55%", who: "A pottery studio", where: "", machine: "Hydra 13", what: "An honest review from a pottery studio owner" },
  { id: "HhpgAgg2ZCs", frame: "maxres1", pos: "50%", who: "D Miller Designs", where: "Temecula, CA", machine: "Hydra", what: "A year of daily jobs after moving up from diode lasers" },
  { id: "UxN-bVOpAKg", frame: "maxres2", pos: "30%", who: "A Navy veteran and laser tester", where: "", machine: "Cobra 10", what: "Why he chose the Cobra after 10 years of testing lasers" },
  { id: "fdmr7l_crhI", frame: "maxres2", pos: "40%", who: "ESENTL LASERHYDE", where: "", machine: "Cobra 10 and XRF", what: "Leatherette hat patches, from design to finished cap" },
  { id: "mUyYcwdeC1g", frame: "maxres3", pos: "50%", who: "Ash & Ember Woodshop", where: "", machine: "Hydra 9", what: "One year of woodshop work on the Hydra 9" },
  { id: "sJx0-QZcXWo", frame: "maxres3", pos: "42%", who: "Rise N Grind Workshop", where: "", machine: "Hydra 9", what: "Setting up a Hydra 9, start to finish" },
  { id: "WD5has9K3IY", frame: "maxres3", pos: "60%", who: "David Degraaf", where: "", machine: "Hydra 9", what: "A firefighter whose woodshop now hosts a OneLaser demo room" },
  { id: "G9fXsZAbUXs", frame: "maxres2", pos: "55%", who: "Make or Break Shop", where: "", machine: "VertiGo", what: "Selling tumblers, and how fast VertiGo pays for itself" },
  { id: "y0YUu-4rx7A", frame: "maxres3", pos: "45%", who: "Make or Break Shop", where: "", machine: "Hydra", what: "Putting the industrial-size Hydra through its paces" },
  { id: "jNaj50MkKiE", frame: "maxres2", pos: "50%", who: "Make or Break Shop", where: "", machine: "XRF", what: "A second look at the XRF after months of use" },
  { id: "j0WL-yfH3wE", frame: "maxres1", pos: "62%", who: "ESENTL LASERHYDE", where: "", machine: "XRF", what: "Why the XRF joined their hat-patch shop" },
];

/* Home "built to last" block (Home.jsx, BuildQuality): what keeps a OneLaser running, from the product pages' own facts. */
/* The three close-ups are real frames from OneLaser's own videos, as the team asked (no renders): the Hydra touchscreen
   tutorial (dYYZXY_FHXc, 2:11, the head focusing), the brand film (_dv0xXmHSiA, 0:06, an RF tube and its fans) and the
   Hydra lens tutorial (zvYxv-hkKz0, 1:00, a focusing lens), cropped 4:3 clear of subtitles and corner marks. */
const SHOP_FILE = (name) => `https://cdn.shopify.com/s/files/1/0747/8748/7778/files/${name}`;
export const buildQuality = {
  machine: "front/hydra-16-gen2-front.webp",
  points: [
    ["Fewer tube changes.", "The RF laser tube in XRF and Hydra Gen2 is rated for up to 30,000 hours, so you stop for tube changes less often."],
    ["Fewer redos on repeat orders.", "XRF and Hydra Gen2 return to the same spot within 0.01 mm, so second passes and repeat jobs line up."],
    ["Catch heat before it costs you.", "Hydra Gen2 watches lens and rail temperature, alerts you early and cuts the laser output to help prevent damage."],
    ["Help when something breaks.", "XRF and Hydra come with up to 3 years of coverage on mechanical parts, plus U.S.-based laser engineers when you get stuck."],
  ],
  details: [
    [SHOP_FILE("os26-hydra-gen2-autofocus-real.webp?v=1796800707"), "No focusing by hand.", "Hydra Gen2 sets the focus for you, and a red dot shows where the laser will fire."],
    [SHOP_FILE("os26-hydra-gen2-rf-tube-real.webp?v=1796800707"), "No water upkeep on the RF tube.", "Hydra Gen2's RF tube is air-cooled, so it has nothing to fill, drain or flush."],
    [SHOP_FILE("os26-hydra-gen2-lens-real.webp?v=1796800707"), "Help protect your lens.", "Hydra Gen2 watches the lens temperature and warns you early."],
  ],
};
