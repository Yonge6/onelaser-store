/* XRF Gen1 (onelaser-xrf-desktop-laser-machine): its story under the buy box, in the same layout as XRF Gen2
   (src/components/ProductStory.jsx). Words and pictures from the live Gen1 listing (src/data/stories.json, scraped
   from 1laser.com), with these changes on purpose:
   - Gen1's own figures: 38W RF only, True 3G (Gen2 is 3.5G);
   - no YouTube walls (the site plays its own footage only) and no money-back block (the buy box carries the store's
     returns wording);
   - the second "One size fits most materials." card takes the Gen2 page's title for the same picture, so two cards
     don't share one title;
   - the comparison table loses "Watch this first" (its video is not on the page) and the P2 wording in a column about
     a typical glass-tube laser;
   - owner quotes and the real power calculator are shared with the Gen2 page (the quotes are from Gen1 owners). */
import { XRF_GEN2 } from "./xrfGen2.js";

export const XRF_GEN1_HANDLE = "onelaser-xrf-desktop-laser-machine";

const cdn = (file, v) => `https://www.1laser.com/cdn/shop/files/${file}?v=${v}`;

export const XRF_GEN1 = {
  rfNote: XRF_GEN2.rfNote,
  calc: XRF_GEN2.calc,
  stats: [
    ["1,200 mm/s", "Working speed"],
    ["True 3G", "Working acceleration"],
    ["2,000 DPI", "0.07 mm laser dot"],
    ["30,000 h", "Rated RF source life"],
  ],
  featured: {
    id: "featured",
    eyebrow: "As seen on TV",
    title: "Featured on FOX & Friends Weekend.",
    intro: "Discover why OneLaser was featured as a standout tool for makers, creators and small businesses.",
    main: { img: cdn("OneLaser_XRFGen2_Product_Image_FoxFriendsOneLaserHD_EN_v3.webp", 1786525662) },
  },
  rf: {
    eyebrow: "Why RF tube",
    title: "Why makers choose RF tube.",
    intro: "Cleaner detail, faster response, and up to 30,000 hours of source life—built for products worth making and selling.",
    tabs: [
      { tab: "Cleaner Detail", title: "Keep small details sharp—not scorched.", text: "Fine RF pulse control reduces overburn around small text, logos, photos and linework, so every finished piece looks closer to the design on screen.", proof: "Up to 30,000 hours · Air-cooled", img: cdn("OneLaser_XRFGen2_Product_Image_XRFDetailProof_EN_v3.webp", 1786527930) },
      { tab: "Faster Response", title: "Move faster without leaving quality behind.", text: "RF energy switches on and off quickly, helping XRF hold clean edges and consistent contrast through real engraving work at up to 1,200 mm/s.", proof: "1,200 mm/s · True 3G", img: cdn("ChatGPT_Image_2026_8_4_17_53_03_1_1.jpg", 1788855320) },
      { tab: "Longer Lifespan", title: "Make more before the source needs attention.", text: "An air-cooled RF source rated for up to 30,000 hours keeps daily production simpler, with no water chiller and more time for the work makers want to ship.", proof: "Up to 30,000 hours · Air-cooled", img: cdn("OneLaser_XRFGen2_Product_Image_RFLongerLifespan_EN_v3.webp", 1787016170) },
    ],
  },
  power: {
    eyebrow: "38W RF metal tube",
    title: "Professional RF Precision in a Desktop-Class Laser",
    tabs: [
      { tab: "38W RF", title: "Fine detail for everyday production.", text: "The XRF delivers the precision and consistency of RF laser technology through a 38W metal tube. Its finely focused beam produces crisp details, smooth grayscale transitions, and highly detailed engraving with consistent performance from project to project.", proof: "2,000 DPI detail · Air-cooled · Up to 30,000 hours", img: cdn("OneLaser_XRFGen2_Product_Image_Power38WResult_EN_v2.webp", 1786290941) },
    ],
  },
  speed: {
    eyebrow: "Speed & motion",
    title: "Turn speed into finished output.",
    intro: "High-speed Leadshine Motors and all-steel, Hydra-derived axes keep the XRF fast, precise, and under control.",
    tabs: [
      { tab: "Wood", title: "XRF control for detailed woodwork.", text: "Leadshine motors keep the XRF toolpath on course through detailed engraving and repeatable passes on wood.", img: cdn("Speed_Motion-wood.webp", 1788492022) },
      { tab: "Acrylic", title: "XRF speed for acrylic work.", text: "Leadshine Motors and all-steel, Hydra-derived axes keep XRF acrylic engraving and cutting fast and controlled.", img: cdn("Speed_Motion-acrylic.webp", 1788492039) },
      { tab: "Slate", title: "XRF motion for crisp slate detail.", text: "Leadshine motors keep the XRF path on course while the RF source marks detailed slate surfaces.", img: cdn("Speed_Motion-slate.webp", 1788492052) },
      { tab: "Leather", title: "XRF speed for personalized leather.", text: "Leadshine Motors and a 20% lighter laser head keep XRF leather engraving and cutting responsive across personalized runs.", img: cdn("Speed_Motion-leather.webp", 1788492069) },
    ],
  },
  chapters: [
    {
      id: "workflow",
      eyebrow: "Smart workflow",
      title: "Make every setup decision clearer.",
      intro: "Vision, autofocus and direct machine control reduce the guesswork between an idea and a finished job.",
      cards: [
        { title: "Precision in every position.", text: "The 12MP high-precision camera gives you a clear view of your material, making it easier to position artwork accurately and get the placement right before engraving.", img: cdn("OneLaser_XRFGen2_Product_Image_SmartWorkflowSeeFullBed_EN_v2.jpg", 1788492606) },
        { title: "\"One\" Touch of Innovation.", text: "More than just a control panel — the intuitive OneLaser touchscreen puts machine controls, parameter adjustments, and real-time status information right at your fingertips.", img: cdn("OneLaser_XRFGen2_Product_Image_SmartWorkflowControlMachine_EN_v2.webp", 1786369913) },
      ],
      proofs: [["12MP", "Top-cover camera · XFocus™ autofocus"], ["Touchscreen", "Direct machine control"], ["3 ways", "WiFi / USB / Ethernet"], ["Resume", "After power returns"]],
      more: ["Sub-1 mW RedDot™ alignment", "Real-time status and alerts", "Remote operation and monitoring"],
    },
    {
      id: "expansion",
      eyebrow: "Business expansion",
      title: "A desktop built to grow with your business.",
      intro: "A universal bed, optional height and automatic material handling let the same platform follow a wider product catalog.",
      main: { title: "Turn long-format work into one continuous job.", text: "The optional automatic conveyor feeds material in sync with the job, stitching sections into one continuous result for signs, boards and repeating patterns.", img: cdn("38B27E42-A9F1-4939-A9C1-29590E0826CB.jpg", 1788503785), chips: ["Optional Conveyor", "Automatic feed", "Unlimited project length"] },
      cards: [
        { title: "One size fits most materials.", text: "The 25.59\" × 13.78\" (650 × 350 mm) honeycomb table gives you a true 24\" × 12\" (610 × 305 mm) engraving area — the most universal material size there is, so full sheets load and run without trimming.", img: cdn("OneLaser_XRFGen2_Product_Image_BusinessExpansionMainstreamStock_EN_v3.webp", 1787016322) },
        { title: "Desktop footprint. Big-project capability.", text: "Any object within 24 × 12 × 8.5 inches — paired with the rotary attachment — can be engraved on the XRF: a class-leading working envelope for a desktop machine. The optional Base Boost™ add-on unlocks the full 8.5 inches of height for tall workpieces, 40 oz tumblers and rotary jobs, and opens straight-through access for stock up to 8.5 inches thick — long boards and oversized sheets simply slide through, with no length limit. All while improving airflow, debris management, visibility and access.", img: cdn("OneLaser_XRFGen2_Product_Image_BusinessExpansionOptionalHeightVariant2_EN_v2.webp", 1786368466) },
      ],
      proofs: [["24 × 12 in", "True work area"], ["8.5 in", "With optional Riser"], ["Unlimited", "Pass-through length"], ["Optional", "Rotary workflow"]],
      more: ["Optional Riser Base", "Optional Rotary", "Optional Conveyor", "Optional Fume Extractor"],
    },
    {
      id: "protection",
      eyebrow: "Reliability & safety",
      title: "Run cleaner. Stay protected.",
      intro: "Airflow, containment and protected critical systems work together to reduce residue, maintenance and production risk.",
      main: { title: "Smart Air Assist™: Right pressure. Every mode. Automatically.", text: "The optional Smart Air Assist automatically switches between high-pressure cutting and low-pressure engraving. It delivers clean, char-free cuts on thick stock and crisp, high-contrast engravings on delicate surfaces—including leather, wood and acrylic—with no manual adjustment needed.", img: cdn("OneLaser_XRFGen2_Product_Image_ReliabilitySafetyRunCleanerVariant2_EN_v2.jpg", 1788492730), chips: ["Optional accessory", "Cut / engrave modes", "Automatic switching"] },
      proofs: [["3×", "Extraction architecture"], ["Class 1", "Enclosed operation"], ["< 65 dB", "Load-following cooling"], ["Auto stop", "Thermal response"]],
      more: ["Isolated electronics", "Protected focus path", "Debris drawer", "Dual-anchor laser mount", "Zero field alignment"],
    },
  ],
  software: [
    { eyebrow: "MakerBoost AI software", title: "Out of the box, into creation.", text: "MakerBoost AI is deeply integrated with the XRF platform — one-click AI vector generation and a material-matched parameter library take first-time users from unboxing to finished work in minutes.", img: cdn("OneLaser_XRFGen2_Product_Image_SoftwareMakerboost_EN_v3.webp", 1787023192) },
    { eyebrow: "Software", title: "Your software. Your way.", text: "Works with LightBurn, RDWorks, and MakerBoost AI — supporting formats including AI, PDF, DXF, HPGL, PLT, RD, SVG, LBRN, BMP, JPG, PNG, GIF, TIFF and more.", img: cdn("OneLaser_XRFGen2_Product_Image_SoftwareCompatibility_EN_v3.webp", 1787023252) },
  ],
  gallery: {
    eyebrow: "Product opportunities",
    title: "What could you sell with XRF?",
    intro: "Explore product categories designed for one-offs, repeat orders and small-batch production.",
    items: [
      { title: "Engraved Jewelry Box", img: cdn("OneLaser_XRFGen2_Product_Image_ProductEngravedJewelryBox_EN_v3.webp", 1786586644) },
      { title: "Leather Wallet", img: cdn("OneLaser_XRFGen2_Product_Image_ProductLeatherWallet_EN_v3.webp", 1786586658) },
      { title: "Custom Keychains", img: cdn("OneLaser_XRFGen2_Product_Image_ProductCustomKeychains_EN_v3.webp", 1786586658) },
      { title: "Photo Wall Panel", img: cdn("OneLaser_XRFGen2_Product_Image_ProductPhotoWallPanel_EN_v3.webp", 1786587884) },
      { title: "Custom Estate Sign", img: cdn("OneLaser_XRFGen2_Product_Image_ProductOutdoorEstateSign_EN_v3.webp", 1786587884) },
      { title: "Walnut Serving Board", img: cdn("OneLaser_XRFGen2_Product_Image_ProductWalnutServingBoard_EN_v3.webp", 1786587884) },
      { title: "Custom Tumbler", img: cdn("OneLaser_XRFGen2_Product_Image_ProductCustomTumbler_EN_v3.webp", 1786589070) },
      { title: "Rocks Glass", img: cdn("OneLaser_XRFGen2_Product_Image_ProductRocksGlass_EN_v3.webp", 1786589071) },
      { title: "Wine Bottle", img: cdn("OneLaser_XRFGen2_Product_Image_ProductWineBottle_EN_v3.webp", 1786589068) },
      { title: "Leather Patch Cap", img: cdn("OneLaser_XRFGen2_Product_Image_ProductLeatherPatchCap_EN_v3.webp", 1786589984) },
      { title: "Coated Metal Tags", img: cdn("OneLaser_XRFGen2_Product_Image_ProductCoatedMetalTags_EN_v3.webp", 1786589985) },
      { title: "Acrylic Counter Sign", img: cdn("OneLaser_XRFGen2_Product_Image_ProductAcrylicCounterSign_EN_v3.webp", 1786589981) },
    ],
  },
  materials: {
    eyebrow: "Materials that become businesses",
    title: "From material choice to sellable work.",
    intro: "Explore material-led product categories through the orders, pricing potential and repeatable workflows they can support.",
    tabs: [
      { tab: "Acrylic", title: "Polished edges. Dimensional color.", text: "Build layered signage, displays, organizers and decorative objects with clean contours and premium edge quality.", img: cdn("OneLaser_XRFGen2_Product_Image_MaterialAcrylic_EN_v3.webp", 1786590447) },
      { tab: "Wood", title: "From photo detail to repeatable batches.", text: "Turn natural wood into photo-real engraving, deep relief, architectural parts and products made to sell again and again.", img: cdn("OneLaser_XRFGen2_Product_Image_MaterialWood_EN_v3.webp", 1786593069) },
      { tab: "Leather", title: "Personalization that feels permanent.", text: "Create refined wallets, notebooks, straps and tags with consistent tonal contrast and precise cut edges.", img: cdn("OneLaser_XRFGen2_Product_Image_MaterialLeather_EN_v3.webp", 1786593049) },
      { tab: "Glass & Stone", title: "Fine marks on hard, high-value surfaces.", text: "Add crisp frosted artwork and detailed personalization to awards, slate, glassware, coasters and polished stone.", img: cdn("OneLaser_XRFGen2_Product_Image_MaterialGlassStone_EN_v3.webp", 1786593108) },
      { tab: "Coated Metal", title: "High contrast for everyday production.", text: "Produce detailed tumblers, anodized cards, tags and identification plates with clean, repeatable contrast.", img: cdn("OneLaser_XRFGen2_Product_Image_MaterialCoatedMetal_EN_v3.webp", 1786593031) },
    ],
  },
  rival: {
    eyebrow: "A fair side-by-side",
    title: "Considering a CO2 Laser? Compare first.",
    intro: "Published specifications side by side: source, speed, acceleration, detail, cooling and warranty.",
    head: ["Published specification", "OneLaser XRF", "Typical 55W Glass-tube Desktop Laser"],
    rows: [
      ["Laser source", "38W RF metal tube", "55W CO₂ glass tube"],
      ["Max engraving speed", "1,200 mm/s", "600 mm/s"],
      ["Acceleration", "True 3G", "Not published"],
      ["Detail", "Up to 2,000 DPI · 0.07 mm laser dot", "0.01 mm processing precision"],
      ["Cooling & source life", "Air-cooled · up to 30,000 hours", "Water-cooled · 6,000–8,000 hours"],
      ["Warranty", "3-year mechanical parts · 2-year electrical components · 1-year optical & power-source-related parts", "12-month coverage on main components · 6-month coverage on the laser tube"],
    ],
  },
  owners: XRF_GEN2.owners,
};
