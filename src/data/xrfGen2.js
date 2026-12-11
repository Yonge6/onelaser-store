/* XRF Gen2 product page: the words and pictures of the team's own listing design (github.com/Yonge6/xrf-gen2-listing,
   yonge6.github.io/xrf-gen2-listing/?page=xrf), laid into the store's product page (src/pages/Product.jsx, XrfGen2Story).
   Prices, options and stock always come from the store; nothing here prints a price.
   Left out of the design on purpose: its prices and "MSRP" (the store sets those), the "XRF & Riser Base" package (the
   store product has only the standalone option; the Riser Base is offered as an accessory), the 3% return fee (the
   store's return wording, SHOP_COPY, names no fee), the illustrative earnings figures, and the YouTube video walls. */

export const XRF_GEN2_HANDLE = "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube";

const CDN = "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/";
const hero = (n, v = "v3") => `${CDN}OneLaser_XRFGen2_Product_Image_XRFHero${n}_EN_${v}.webp?v=1787736904`;

/* The store product (Admin, read 2026-12-10; it is a draft until launch). Once it is on sale the page takes prices,
   options and stock from the store (window.__OS26__.live); before that, this copy lets the draft theme show the page. */
export const XRF_GEN2_PRODUCT = {
  handle: XRF_GEN2_HANDLE,
  title: "OneLaser XRF Gen2 38W / 70W Flagship All-In-One RF Metal Tube CO2 Laser Engraver & Cutter | 24\"×12\" Work Area",
  name: "XRF™ Gen2",
  kind: "machine",
  series: "xrf",
  family: "xrf",
  seriesName: "XRF Series",
  group: "desktop",
  tagline: "The King of RF Desktop Lasers.",
  bestFor: "Detailed engraving, photos and everyday production",
  optionName: "Choose your RF power",
  images: [
    `${CDN}XRF_Gen2-1.png?v=1787736903`,
    ...["01", "02"].map((n) => hero(n)), hero("03", "v2_86210b30-1695-405c-aa9e-107a62cf5e9a"),
    ...["04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "17", "16", "18", "19"].map((n) => hero(n)),
  ],
  variants: [
    { id: "43779212738594", title: "38W / XRF Standalone", price: 5999, compareAt: null, available: true, image: null },
    { id: "46199034478626", title: "70W / XRF Standalone", price: 7999, compareAt: null, available: true, image: null },
  ],
  price: 5999,
  compareAt: null,
  priceVaries: true,
  available: true,
  description: "",
  specs: {
    "Laser source": "38W / 70W RF CO₂",
    "Work area": "24 × 12 in",
    "Max engraving speed": "1,200 mm/s",
    Acceleration: "True 3.5G",
    "Positioning accuracy": "≤0.01 mm",
    "Max resolution": "2,000 DPI",
    "Key capability": "Air-cooled RF · 0.07 mm laser spot",
    "Product line": "XRF™ Series",
  },
};

/* What sets one option apart, by the power at the start of its name ("38W / XRF Standalone"). */
export const powerOf = (title = "") => (title.match(/^\s*(\d+)\s*W/i) || [])[1] || null;

// Picture files in public/assets/xrf-gen2/ (from the listing's public/assets, same names).
const pic = (name) => `xrf-gen2/${name}.webp`;

export const XRF_GEN2 = {
  powers: {
    38: { title: "Fine detail & everyday production", text: "Photos, fine text, personalization and balanced daily output." },
    70: { title: "Deeper relief & higher throughput", text: "Deeper 3D relief, high-DPI grayscale at speed and more cutting headroom." },
  },
  // The team's wording, word for word (2026-12-10).
  rfNote: "Every RF laser source exceeds its rated output at acceptance testing. Expect roughly 10–12% loss through the beam expander, combiner and mirrors.",
  stats: [
    ["1,200 mm/s", "Working speed"],
    ["True 3.5G", "Working acceleration"],
    ["2,000 DPI", "0.07 mm laser dot"],
    ["30,000 h", "Rated RF source life"],
  ],
  rf: {
    eyebrow: "Why RF tube",
    title: "Why makers choose RF tube.",
    intro: "Cleaner detail, faster response, and up to 30,000 hours of source life—built for products worth making and selling.",
    tabs: [
      { tab: "Cleaner Detail", title: "Keep small details sharp—not scorched.", text: "Fine RF pulse control reduces overburn around small text, logos, photos and linework, so every finished piece looks closer to the design on screen.", proof: "0.07 mm spot · Up to 2,000 DPI", img: pic("xrf-detail-proof") },
      { tab: "Faster Response", title: "Move faster without leaving quality behind.", text: "RF energy switches on and off quickly, helping XRF hold clean edges and consistent contrast through real engraving work at up to 1,200 mm/s.", proof: "1,200 mm/s · True 3.5G", img: pic("rf-faster-response-v2") },
      { tab: "Longer Lifespan", title: "Make more before the source needs attention.", text: "An air-cooled RF source rated for up to 30,000 hours keeps daily production simpler, with no water chiller and more time for the work makers want to ship.", proof: "Up to 30,000 hours · Air-cooled", img: pic("rf-longer-lifespan") },
    ],
  },
  power: {
    eyebrow: "Two purpose-built RF options",
    title: "Choose the power that fits your work.",
    intro: "38W and 70W share the same professional platform. Explore the result each RF source is designed to produce.",
    tabs: [
      { tab: "38W RF", title: "Fine detail for everyday production.", text: "A precise RF source for photography, fine text, personalization and balanced daily output.", proof: "2,000 DPI detail · Air-cooled · Up to 30,000 hours", img: pic("power-38w-result") },
      { tab: "70W RF", title: "More headroom for demanding work.", text: "The XRF Gen2 now offers a true 70W RF tube—the most powerful RF source in any desktop-class laser. With nearly double the output of the 38W tube and pulse frequencies up to 50 kHz, it delivers ultra-high-DPI flat engraving without sacrificing speed, visibly deeper 3D relief, sharper grayscale and greater cutting capacity.", proof: "Up to 50 kHz · Deeper relief · More cutting headroom", img: pic("power-70w-result") },
    ],
  },
  calc: {
    eyebrow: "RF laser source",
    title: "Real power calculator",
    intro: "Pick 38 W or 70 W, or enter any RF rating, to see how much power reaches your material and the glass-tube power it matches.",
    input: "Rated RF power",
    rated: "Rated RF power",
    ratedNote: "Guaranteed minimum, measured at factory acceptance testing",
    real: "Real power at the work surface",
    realNote: "88–90% of rated power: 10–12% is lost in the beam expander, combiner and mirrors",
    glass: "Comparable glass-tube power",
    glassNote: "Glass-tube power needed to match this real output",
    jump: "See real power",
    empty: "Choose 38 W or 70 W, or enter watts",
  },
  speed: {
    eyebrow: "Speed & motion",
    title: "Turn speed into finished output.",
    intro: "Measured working performance, Leadshine Motors and all-steel, Hydra-derived axes keep fast jobs under position control.",
    tabs: [
      { tab: "Wood", title: "XRF Gen2 control for detailed woodwork.", text: "Leadshine Motors keeps the XRF Gen2 toolpath on course through detailed engraving and repeatable passes on wood.", img: pic("speed-motion-wood") },
      { tab: "Acrylic", title: "XRF Gen2 speed for acrylic work.", text: "Leadshine Motors and all-steel, Hydra-derived axes keep XRF Gen2 acrylic engraving and cutting fast and controlled.", img: pic("speed-motion-acrylic") },
      { tab: "Slate", title: "XRF Gen2 motion for crisp slate detail.", text: "Leadshine Motors keeps the XRF Gen2 path on course while the RF source marks detailed slate surfaces.", img: pic("speed-motion-slate") },
      { tab: "Leather", title: "XRF Gen2 speed for personalized leather.", text: "Leadshine Motors and a 20% lighter laser head keep XRF Gen2 leather engraving and cutting responsive across personalized runs.", img: pic("speed-motion-leather") },
    ],
    points: [
      ["High speed with its own feedback loop", "Leadshine Motors monitors position while all-steel, Hydra-derived axes carry the toolpath."],
      ["20% lighter laser head", "The lighter head reduces moving mass across the XRF motion platform."],
    ],
  },
  chapters: [
    {
      id: "precision",
      eyebrow: "RF precision",
      title: "More power. More materials. More possibilities.",
      intro: "Nearly double the output of the 38W tube in the 70W option, a factory-locked optical path and tool-free lens swaps.",
      main: { img: pic("capability-precision-main"), chips: ["2,000 DPI", "0.07 mm spot", "Up to 30,000 h"] },
      cards: [],
      proofs: [["Air-cooled", "No water chiller"], ["≤0.01 mm", "Repeat positioning"], ["2.5 in", "Standard focal lens"], ["38W / 70W", "RF options"]],
      more: ["MagSwitch™ tool-free lens swaps", "Optional 2 in lens", "Three-mirror optical path", "3× beam expander"],
    },
    {
      id: "workflow",
      eyebrow: "Smart workflow",
      title: "Make every setup decision clearer.",
      intro: "Vision, autofocus and direct machine control reduce the guesswork between an idea and a finished job.",
      main: { title: "Print and cut, made easy.", text: "An integrated vision camera in the laser head performs real-time Mark-point recognition and cut-path compensation — real-time visual registration that delivers precision contour cutting with minimal manual calibration.", img: pic("smart-workflow-print-cut"), chips: ["Mark detection", "Live compensation", "Less material waste"] },
      cards: [
        { title: "Precision in every pixel.", text: "A high-precision camera captures every detail of the bed — grab contours, position with pinpoint alignment, and monitor your job remotely from anywhere.", img: pic("smart-workflow-see-full-bed") },
        { title: "\"One\" Touch of Innovation.", text: "More than just one giant button — the intuitive OneLaser touchscreen puts precise head movement, parameter adjustment, and real-time machine status at your fingertips, with clear alarm and fault prompts the moment you need them.", img: pic("smart-workflow-control-machine") },
      ],
      proofs: [["12MP", "Top-cover camera · XFocus™ autofocus"], ["Touchscreen", "Direct machine control"], ["3 ways", "WiFi / USB / Ethernet"], ["Resume", "After power returns"]],
      more: ["Sub-1 mW RedDot™ alignment", "Real-time status and alerts", "Remote operation and monitoring"],
    },
    {
      id: "expansion",
      eyebrow: "Business expansion",
      title: "A desktop built to grow with your business.",
      intro: "A universal bed, optional height and automatic material handling let the same platform follow a wider product catalog.",
      main: { title: "Turn long-format work into one continuous job.", text: "The optional automatic conveyor feeds material in sync with the job, stitching sections into one continuous result for signs, boards and repeating patterns.", img: pic("business-expansion-continuous-job"), chips: ["Optional Conveyor", "Automatic feed", "Unlimited project length"] },
      cards: [
        { title: "One size fits most materials.", text: "The 25.59\" × 13.78\" (650 × 350 mm) honeycomb table gives you a true 24\" × 12\" (610 × 305 mm) engraving area — the most universal material size there is, so full sheets load and run without trimming.", img: pic("business-expansion-mainstream-stock") },
        { title: "Desktop footprint. Big-project capability.", text: "Any object within 24 × 12 × 8.5 inches, paired with the rotary attachment, can be engraved on the XRF. The optional Base Boost™ riser unlocks the full 8.5 inches of height for tall workpieces, 40 oz tumblers and rotary jobs, and opens straight-through access for long boards and oversized sheets.", img: pic("business-expansion-optional-height-v2") },
      ],
      proofs: [["24 × 12 in", "True work area"], ["8.5 in", "With optional Riser Base"], ["Unlimited", "Pass-through length"], ["Optional", "Rotary workflow"]],
      more: ["Optional Riser Base", "Optional Rotary", "Optional Conveyor", "Optional Fume Extractor"],
    },
    {
      id: "protection",
      eyebrow: "Reliability & safety",
      title: "Run cleaner. Stay protected.",
      intro: "Airflow, containment and protected critical systems work together to reduce residue, maintenance and production risk.",
      main: { title: "Smart Air Assist™: Right pressure. Every mode. Automatically.", text: "The optional Smart Air Assist automatically switches between high-pressure cutting and low-pressure engraving. It delivers clean, char-free cuts on thick stock and crisp, high-contrast engravings on delicate surfaces—including leather, wood and acrylic—with no manual adjustment needed.", img: pic("reliability-safety-run-cleaner-v2"), chips: ["Optional accessory", "Cut / engrave modes", "Automatic switching"] },
      cards: [
        { title: "Protection isn't a feature. It's the architecture.", text: "Cables stay clear of the head's full motion path, while the focus system sits outside the processing zone in a thermally isolated, semi-enclosed shield.", img: pic("safety-architecture") },
        { title: "Fire protection that acts before you can.", text: "Thermal-sensing suppression responds to flame or 338°F (170°C) heat. Dual nozzles flood the electronics bay to stop fire at the source.", img: pic("safety-fire-protection") },
        { title: "FDA Class 1: top-tier performance, zero exposure.", text: "A fully shielded FDA Class 1 laser design prevents exposure to harmful radiation, supporting use in homes, studios and classrooms.", img: pic("safety-class1") },
      ],
      proofs: [["3×", "Extraction architecture"], ["Class 1", "Enclosed operation"], ["< 65 dB", "Load-following cooling"], ["Auto stop", "Thermal response"]],
      more: ["Isolated electronics", "Protected focus path", "Debris drawer", "Dual-anchor laser mount", "Zero field alignment"],
    },
  ],
  software: [
    { eyebrow: "MakerBoost AI software", title: "Out of the box, into creation.", text: "MakerBoost AI is deeply integrated with the XRF platform — one-click AI vector generation and a material-matched parameter library take first-time users from unboxing to finished work in minutes.", img: pic("software-makerboost") },
    { eyebrow: "Software", title: "Your software. Your way.", text: "Works with LightBurn, RDWorks, and MakerBoost AI — supporting formats including AI, PDF, DXF, HPGL, PLT, RD, SVG, LBRN, BMP, JPG, PNG, GIF, TIFF and more.", img: pic("software-compatibility") },
  ],
  materials: {
    eyebrow: "Materials",
    title: "From material choice to sellable work.",
    tabs: [
      { tab: "Acrylic", title: "Polished edges. Dimensional color.", text: "Build layered signage, displays, organizers and decorative objects with clean contours and premium edge quality.", proof: "Clear · colored · layered · dimensional", img: pic("material-acrylic") },
      { tab: "Wood", title: "From photo detail to repeatable batches.", text: "Turn natural wood into photo-real engraving, deep relief, architectural parts and products made to sell again and again.", proof: "Photo engraving · relief · batch goods · models", img: pic("material-wood") },
      { tab: "Leather", title: "Personalization that feels permanent.", text: "Create refined wallets, notebooks, straps and tags with consistent tonal contrast and precise cut edges.", proof: "Wallets · straps · tags · premium gifts", img: pic("material-leather") },
      { tab: "Glass & Stone", title: "Fine marks on hard, high-value surfaces.", text: "Add crisp frosted artwork and detailed personalization to awards, slate, glassware, coasters and polished stone.", proof: "Awards · slate · glassware · keepsakes", img: pic("material-glass-stone") },
      { tab: "Coated Metal", title: "High contrast for everyday production.", text: "Produce detailed tumblers, anodized cards, tags and identification plates with clean, repeatable contrast.", proof: "Tumblers · cards · tags · nameplates", img: pic("material-coated-metal") },
    ],
  },
  generations: {
    eyebrow: "XRF Gen2 vs. Gen1",
    title: "The XRF's biggest upgrade yet.",
    intro: "More power. Higher precision. Greater reliability.",
    head: ["Feature", "XRF Gen2", "XRF Gen1"],
    rows: [
      ["RF power", "38W or 70W RF option", "38W RF"],
      ["Motion control", "Leadshine Motors system — position feedback at full speed", "—"],
      ["Laser head", "Mass-optimized laser head — 20% lighter", "Original design"],
      ["Print & cut", "IVS mark-dot positioning — camera-guided precision cutting", "Lid camera and RedDot positioning"],
      ["Motion axes", "Fully upgraded motion axes — all-steel, Hydra-derived", "Previous-generation motion system"],
      ["Extraction & optics", "3× extraction + sealed optical protection", "Existing exhaust and optical structure"],
    ],
  },
  rival: {
    eyebrow: "Direct comparison",
    title: "Considering an xTool P2? Compare first.",
    intro: "Published specifications side by side: source, speed, acceleration, detail, cooling and warranty.",
    head: ["Published specification", "OneLaser XRF Gen2", "xTool P2"],
    rows: [
      ["Laser source", "38W / 70W sealed RF metal tube", "55W CO₂ glass tube"],
      ["Max engraving speed", "1,200 mm/s", "600 mm/s"],
      ["Acceleration", "True 3.5G", "Not published on the P2 spec page"],
      ["Detail", "Up to 2,000 DPI · 0.07 mm laser dot", "0.01 mm processing precision"],
      ["Cooling & source life", "Air-cooled · up to 30,000 hours", "Water-cooled · 6,000–8,000 hours"],
      ["Warranty", "3-year frame · 2-year electronics · 1-year source", "12-month coverage on main components · 6-month coverage on the laser tube"],
    ],
    note: "Source: official OneLaser and xTool product and support pages. Published figures may use different test conditions.",
  },
  owners: {
    title: "What XRF owners say.",
    intro: "Feedback from owners of the first-generation XRF, published by OneLaser.",
    quotes: [
      ["Smooth, solid, relatively quiet and accurate—the XRF brought the joy back into creating.", "James Kirk", "XRF owner"],
      ["Fast, easy to operate and built solidly, with sales and technical support that respond quickly.", "Thomas M. Eichhorn", "XRF owner"],
      ["Leather-patch jobs run two to three times faster than my larger laser, and the RF detail is incredible.", "McKael Stapel", "Leather-patch business owner"],
      ["Crisp engravings, precise cuts and clean edges have held up in my full-time engraving business.", "Colby Sechelski", "Full-time engraving business owner"],
      ["The machine feels commercial-grade, repeatable and accurate, with U.S. support that helps solve issues quickly.", "DonInCanada", "XRF owner"],
      ["As a beginner, I could count on timely support; the machine quality and communication exceeded my expectations.", "Kaydee", "First-time laser owner"],
    ],
  },
  specs: [
    { group: "Laser source", rows: [["RF metal tube", "38W / 70W"], ["Cooling", "Air-cooled"], ["Rated lifespan", "Up to 30,000 hours"], ["Laser type", "Sealed CO₂ RF metal tube, 10.6 μm"]] },
    { group: "Performance", rows: [["Real working speed", "1,200 mm/s"], ["Real working acceleration", "3.5G"], ["Positioning accuracy", "≤0.01 mm"], ["Maximum scanning precision", "2,000 DPI"]] },
    { group: "Workspace", rows: [["True engraving area", "24 × 12 in (610 × 305 mm)"], ["Honeycomb table", "650 × 350 mm"], ["Maximum work height", "8.5 in with optional Riser Base"], ["Maximum length", "Unlimited with pass-through workflow"]] },
    { group: "Control & software", rows: [["Connectivity", "WiFi / USB / Ethernet"], ["Software", "LightBurn / MakerBoost AI / RDWorks"], ["Operating systems", "Windows / macOS"], ["Control panel", "Integrated full touchscreen"], ["Autofocus", "Integrated XFocus™ motorized autofocus"]] },
    { group: "Machine & electrical", rows: [["Standalone size", "1085 × 725 × 268 mm"], ["Standalone weight", "127 lb"], ["Voltage / frequency", "110–240V AC, 50/60Hz"], ["Rated power draw", "672.9W at 115V / 653.5W at 225V"]] },
    { group: "Optics & safety", rows: [["Standard focal lens", "2.5 in"], ["Laser safety", "Class 1 design"], ["Protection", "Lid interlock / thermal alarm / electrical-bay suppression"], ["Positioning", "Top-cover camera / IVS camera / RedDot™"]] },
    { group: "Optional expansion", rows: [["Smart Air Assist", "Optional"], ["Riser Base", "Optional · up to 8.5 in work height"], ["Automatic Conveyor", "Optional · unlimited-length workflow"], ["Rotary / Fume Extractor / 2 in lens", "Optional"]] },
  ],
  faq: [
    ["Should I choose 38W or 70W RF?", "Choose 38W for fine-detail engraving, photography, text and balanced everyday production. Choose 70W for heavier workloads, visibly deeper 3D relief, sharper high-DPI grayscale at speed and more cutting headroom."],
    ["How much of the rated power reaches the material?", "Every RF laser source exceeds its rated output at acceptance testing. Expect roughly 10–12% loss through the beam expander, combiner and mirrors, so about 88–90% of the rated power reaches the work surface. The real power calculator on this page shows the numbers."],
    ["Does XRF Gen2 need water cooling or beam alignment?", "No water chiller is required for the air-cooled RF source. The optical path is calibrated and locked at the factory, so routine field beam alignment is not part of the normal workflow."],
    ["Which accessories are included?", "The base machine includes integrated autofocus, air assist, the honeycomb table, pass-through access and connectivity. Smart Air Assist, Riser Base, Conveyor, Rotary, Fume Extractor and optional focal lenses are sold separately unless a bundle explicitly lists them."],
    ["Which software can I use?", "XRF Gen2 supports LightBurn, RDWorks and MakerBoost AI on Windows and macOS, including common vector and bitmap formats such as AI, PDF, DXF, SVG, LBRN, BMP, JPG, PNG and TIFF."],
    ["Does XRF Gen2 plug into a standard outlet?", "Yes. The US configuration is designed for a standard 110V single-phase outlet. Confirm the final regional electrical configuration and circuit capacity before installation."],
  ],
};
