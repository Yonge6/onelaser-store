import { useEffect, useRef, useState } from "react";
import { figure, getLang, t, tf, tx as txNodes } from "../i18n.js";
import { lockScroll, byHandle, frontImg, img, money as usdText, openPopup, products, useFocusTrap, isTopDialog, dialogOpen, go } from "../lib.js";
import { SHOP, SHOP_COPY, cur, shopData } from "../shopify/shop.js";
import { liveChatOn, openLiveChat } from "../shopify/livechat.js";
/* In the store every price carries the visitor's currency label, as on the cards and in the finder ("$4,499 USD"). */
const money = (n) => (SHOP ? `${usdText(n)} ${cur()}` : usdText(n));
/* Pages the store does not have yet: their links are left out of replies inside the theme. */
const NOT_IN_STORE = /^\/compare\b/;
import { useCart } from "../cart.jsx";
import { AddButton, Icon, Link } from "./ui.jsx";
import { M, STEPS, rank } from "./finderRules.js";
import { SPECS } from "../data/compare.js";
import { DRAWER_FINAL_SALE, HIDDEN, MACHINE_FITS, contact, faq as storeFaq, fits, homeFaq, homeReviews, promo, saleOn, soon } from "../data/site.js";
import { ACCESSORIES, VERSION_FOR } from "../data/supplies.js";
import { TICKET } from "../data/supportPages.js";
import { GALVO, GALVO_CHIPS, GALVO_NAMED, GALVO_ORDER, GALVO_QUESTIONS, GALVO_REST, GALVO_SALE } from "./galvo.js";
import { productHandle } from "../shopify/handle.js";
import { quickAnswers } from "./answers.js";
import { goToFinder } from "./goToFinder.js";

/* Floating shopping assistant, after the "Shop with AI" agent on poolinstore.com (checked 2026-11-19):
   a black pill at the bottom centre whose label rotates; it opens a dark chat panel at the bottom right
   (full screen on phones) with a welcome line, swipeable category cards, suggested questions and a message box.
   Design draft: this static preview has no AI behind it. Replies come from preset rules over the real catalog,
   the machine finder's matching rules, and the site's own deal, warranty, return, financing and support text. */

/* The sale's wording: Black Friday in the preview, the store's own campaign inside the 1laser.com theme (SHOP_COPY.sale). */
const SALE = SHOP ? SHOP_COPY.sale : {
  deals: "Black Friday deals", ask: "Show me Black Friday deals", line: "Black Friday: save up to $3,000 through Cyber Monday, Nov 30.",
  ends: "Black Friday pricing ends Cyber Monday, Nov 30.", offer: "Black Friday offer",
  ended: "Black Friday has ended, so every price is back to regular. Here are our laser machines at today's prices:",
  endedNote: "Black Friday has ended. Prices earlier in this chat may have changed.",
};
const LABELS = ["Need help choosing?", saleOn ? "See today's deals" : "Talk to a person", "Find my machine"];
const CATS = [
  ["xrf", "XRF desktop", "onelaser-xrf-desktop-laser-machine"],
  ["cobra", "Cobra", "cobra-10-100w-co2-laser-engraver-cutter"],
  ["hydra", "Hydra Gen2", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine"],
  ["vertigo", "VertiGo", "vertigo-vertical-laser-engraver"],
  ...(saleOn ? [["deals", SALE.deals, null]] : []),
  ["rotary", "Rotary attachments", "piburn-v-for-onelaser"],
];
/** Suggestions that lead to the sale are dropped once it is over. */
const liveChips = (list) => (saleOn ? list : list.filter((c) => c !== SALE.ask));
const CHIPS = liveChips(["Which laser fits me?", SALE.ask, "Cobra or Hydra?", "What do owners say?", "Can I pay monthly?", "Talk to a person"]);
/* On the Knowledge Base (#/wiki) the same assistant helps owners instead of shoppers: it is given `guides(question)`,
   which ranks the 236 guides, and answers with links to the best ones, or the support team. */
const GUIDE_LABELS = ["Stuck on something?", "Find the right guide", "Contact support"];
const GUIDE_CHIPS = ["How do I update the firmware?", "Autofocus isn't working", "Air assist won't turn off", "How do I calibrate the camera?", "Contact support"];
const GUIDE_TO = { xrf: "/wiki/x-series", cobra: "/wiki/cobra", hydra: "/wiki/hydra-series", vertigo: "/wiki/vertigo" };
const GUIDE_CATS = CATS.filter((c) => GUIDE_TO[c[0]]).map(([k, name, h]) => [k, name, h, false, GUIDE_TO[k]]);
/* "Talk to a person" opens the store's live chat (Tidio, src/shopify/livechat.js) when it is on the page: CHAT is the
   address of that link, drawn as a button. withChat() puts it first; without the chat the other ways stay. */
const CHAT = "chat:";
const withChat = (links) => (liveChatOn() ? [["Chat with our team now", CHAT], ...links] : links);
const SERIES = {
  xrf: ["onelaser-xrf-desktop-laser-machine"],
  cobra: ["cobra-8-90w-co2-laser-engraver-cutter", "cobra-10-100w-co2-laser-engraver-cutter", "cobra-14-130w-co2-laser-engraver-cutter"],
  hydra: ["hydra-7-gen-2-70w-rf-co2-dual-laser-machine", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", "hydra-13-gen-2-70w-rf-co2-dual-laser-machine", "hydra-16-gen-2-70w-rf-co2-dual-laser-machine"],
  vertigo: ["vertigo-vertical-laser-engraver"],
};
const phone = contact.phone;
const faq = (q) => homeFaq.find(([k]) => k.startsWith(q))?.[1] || "";

/* Plain answers to common questions, so the assistant answers what was asked instead of jumping to a machine.
   Store FAQ plus a few general laser facts; on a product page its spec-based answers (answers.js) come first. */
const GENERAL = [
  ["What is the difference between an RF laser and a glass tube?", "An RF laser (a sealed metal tube) makes a very small, sharp spot, so it's best for fine engraving and photos, and it's air-cooled. A glass tube gives more power for the money, so it's best for cutting thicker wood and acrylic, and it needs a water chiller."],
  ["Do I need ventilation for the smoke and fumes?", "Yes. Laser smoke has to go outside through a window or wall vent. If you can't vent outside, use a fume extractor such as FiltraBox."],
  ["How thick can it cut?", "It depends on the material and the laser's power. Tell a OneLaser engineer what you cut and how thick, and they'll tell you what each machine can do."],
  ["Is it hard to learn? I'm a beginner.", "If it's your first laser, you can book a paid live video session with a OneLaser technician for assembly, software setup and troubleshooting. LightBurn, the usual laser software, also has plenty of free tutorials."],
  ["What materials can it engrave or cut?", "Wood, acrylic, leather, fabric, paper, glass, stone, and coated or anodized metal. CO₂ lasers can't mark bare metal; Cobra takes an optional IR module for that."],
  ["Where is OneLaser based?", "OneLaser is a U.S. company in Lake Forest, California, with U.S.-based support engineers."],
  ["How long does delivery take?", "Machines ship by freight. The delivery date is confirmed after we review your address; smaller items show an estimate at checkout."],
];
const STOP = new Set("laser lasers machine machines onelaser the and for you your are can does what how which this that with will need about any have has get its from much many there their them they just like want would could should into also more most some than then when where who why our out not all one".split(" "));
const words = (x) => (x.toLowerCase().match(/[a-z0-9₂]+/g) || []).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.slice(0, 5));
/** Best matching [question, answer] for the message, or null when nothing matches well. */
function lookup(s, list) {
  const q = new Set(words(s));
  if (!q.size) return null;
  let best = null, top = 0;
  for (const item of list) {
    const inQ = words(en(item[0])).filter((w) => q.has(w)).length;
    const inA = words(en(item[1])).filter((w) => q.has(w)).length;
    const score = inQ * 2 + Math.min(inA, 3);
    if (inQ > 0 && score > top) { top = score; best = item; }
  }
  return top >= 3 ? best : null;
}

/* Translatable text. A reply is built from pieces: a plain English string (looked up with t), a template
   tx("... {name} ...", { name }) whose values can be pieces too, a list { list, sep }, or an array of pieces.
   The same piece renders in English for the matching rules and in the visitor's language on screen. */
const tx = (tpl, v) => ({ tpl, v });
const fill = (str, v) => str.replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? "" : v[k]));
function render(x, tr) {
  if (x == null || x === false) return "";
  if (Array.isArray(x)) return x.map((y) => render(y, tr)).filter(Boolean).join(" ");
  if (typeof x === "object") {
    if (x.list) {
      const cjk = tr === t && ["zh", "ja"].includes(getLang());
      const sep = x.sep || ", ";
      return x.list.map((y) => render(y, tr)).join(cjk ? (sep.startsWith(";") ? "；" : "、") : sep);
    }
    const v = Object.fromEntries(Object.entries(x.v || {}).map(([k, val]) => [k, typeof val === "object" ? render(val, tr) : val]));
    return fill(tr(x.tpl), v);
  }
  return tr(x);
}
const say = (x) => render(x, t); // on screen
const en = (x) => render(x, (y) => y); // for the matching rules
/* Typed questions in the other site languages: map common words onto the English keywords the rules use. */
const WORDS = [
  [/优惠|折扣|打折|黑五|促销|oferta|descuento|rebaja|promo|réduction|soldes|angebot|rabatt|セール|割引|ブラックフライデー/i, " deal "],
  [/分期|月供|贷款|付款方式|financ|mensual|cuota|mensualité|crédit|finanzier|raten|monatlich|分割|ローン|月々|payment plans?\b|\bpay later\b|\bapr\b|interest[- ]free|pagar a plazos|en plusieurs fois/i, " monthly "],
  [/保修|质保|garant|保証/i, " warranty "],
  [/翻新|reacondicionad|reconditionn|generalüberholt|整備済/i, " refurb "],
  [/退货|退款|能退|可退|可以退|想退|要退|退吗|退不退|换货|devoluc|retour|rückgabe|返品/i, " return "],
  [/运费|配送|发货|物流|envío|livraison|versand|lieferung|配送|送料/i, " ship "],
  [/人工|客服|专家|电话|真人|humano|persona|experto|humain|conseiller|mensch|berater|担当者|オペレーター|電話|専門|找人|(?:想|能|可以).{0,3}(?:聊聊|咨询一下)|hablar con alguien|parler à quelqu|(?:mit )?jemande[mn].{0,40}(?:sprechen|reden)|誰かと|話せます|相談した/i, " human "],
  [/评价|口碑|评论|reseña|opinion|avis|bewertung|レビュー|評価|口コミ/i, " review "],
  [/参数|规格|especific|caractéristique|technische daten|スペック|仕様/i, " spec "],
  [/配件|附件|accesorio|accessoire|zubehör|アクセサリー|付属品/i, " accessor "],
  [/对比|比较|区别|compar|vergleich|比較|違い/i, " compare "],
  [/推荐|适合|哪款|哪个|选哪|recomiend|cuál|recommand|quel|empfehl|welche|おすすめ|どれ|選び/i, " which "],
  [/冷水机|enfriador|refroidisseur|kühler|チラー/i, " chiller "],
  [/转轴|旋转轴|旋转配件|rotativo|rotatif|drehvorrichtung|ロータリー/i, " rotary "],
  [/软件|ソフト|logiciel/i, " software "],
  [/管.{0,4}(?:寿命|能用多久|用多久)|寿命/, " tube life "],
  [/(?:激光|射频|玻璃|金属|备用|替换)管(?!.{0,4}(?:寿命|能?用多久))|レーザー管|チューブ|tubo láser|laserröhre|tube laser/i, " laser tube "],
  [/木|亚克力|madera|acrílico|bois|acrylique|holz|acryl|木材|アクリル/i, " wood "],
  [/皮革|皮|cuero|cuir|leder|レザー|革/i, " leather "],
  [/杯|保温杯|vaso|termo|gobelet|becher|タンブラー|マグ/i, " tumbler "],
  [/切割|cortar|corte|découp|schneid|カット|切断/i, " cut "],
  [/雕刻|grabar|grabado|gravure|graver|gravier|彫刻|刻印/i, " engrav "],
  [/价格|多少钱|precio|prix|preis|価格|値段|cu[aá]nto (?:cuest|val)|combien co[uû]t|\bco[uû]tent?\b|\bkostet\b|\bkosten\b|いくら/i, " price "],
  [/(?:机器|整机|设备|激光机|雕刻机)的?(?:外形|整体)?(?:有)?(?:多大|尺寸|大小|多长|多宽|多高|占地)|外形尺寸/, " what are the dimensions "],
  [/镜头|镜片|透镜|聚焦镜|レンズ|\blentes?\b|\blentilles?\b|linsen?\b/i, " lens "],
  [/光斑|焦点(?:大小|直径|尺寸)|スポット(?:径|サイズ)|(?:tamaño|di[aá]metro) del (?:punto|haz|spot)|(?:taille|diam[eè]tre) du (?:point|spot|faisceau)|(?:spot|fokus|brennfleck|strahl)\w*(?:größe|durchmesser)/i, " laser spot size "],
  [/(?<!激光头.{0,6})(?:重量|多重)|\bgewicht\b|\bpoids\b|\bpeso\b|重さ/i, " weigh "],
  [/分辨率|resolución|résolution|auflösung|解像度/i, " what is the resolution "],
  [/(?:工作|加工|雕刻)(?:幅面|区域|面积|范围)|área de trabajo|zone de travail|arbeitsbereich|加工範囲|作業エリア/i, " what is the work area "],
  [/需要|要不要|必须|necesito|hace falta|besoin|brauche|必要/i, " need do i "],
  [/怎么说|好不好|靠谱|值得|vale la pena|ça vaut|lohnt|評判/i, " review "],
  [/切|corta|découpe|schneide|切り/i, " cut "],
  [/雕|graba|grave|graviere|彫/i, " engrav "],
  [/全职|工作室|生意|小店|negocio|taller|entreprise|atelier|betrieb|werkstatt|事業|工房|商売/i, " business "],
  [/新手|入门|刚起步|兴趣|业余|principiante|débutant|anfänger|初心者|趣味/i, " beginner "],
  [/量产|大批量|工厂|producción|production|serienfertigung|量産|大量/i, " production "],
  [/大件|大尺寸|大幅面|grande|großformat|大判|大きい/i, " large "],
  [/小件|杯垫|钥匙扣|吊牌|pequeñ|petit|klein|小物|キーホルダー/i, " small piece "],
];
/* A speed asked for in another language: of cutting, of engraving, or both. Read from the verb wherever it stands ("切割木材的速度"); the
   machine's own name says nothing ("激光切割机的雕刻速度"). */
const SPEED_ABROAD = /速度|スピード|(?<!发货|送货|配送|到货)多快(?!.{0,4}(?:发|送|到))|velocidad|qué tan rápido|vitesse|geschwindigkeit|wie schnell/i;
const TOOL_ABROAD = /(?:激光)?(?:切割|雕刻|切雕|雕切)(?:机|头|设备)|レーザー(?:カッター|彫刻機)|(?:cortadora|grabadora)|(?:découpeuse|graveuse)|(?:laser)?(?:schneider|schneidemaschine|gravierer|graviermaschine|cutter)\b/gi;
const speedWords = (q) => {
  if (!SPEED_ABROAD.test(q)) return "";
  const x = q.replace(TOOL_ABROAD, " "), cut = /切|カット|cort[aeo]|découp|coup[ee]|schn(?:eid|itt)|\bcut/i.test(x), engrave = /雕|刻|彫|grab[ao]|grav|engrav/i.test(x);
  return `${engrave || !cut ? " engraving speed ;" : ""}${cut ? " cutting speed ;" : ""}`;
};
export const normalize = (q) => WORDS.reduce((s, [re, w]) => (re.test(s) ? `${s}${w}` : s), q) + speedWords(q);
const has = (s, words) => words.some((w) => s.includes(w));
/* Metal with nothing on it: a CO₂ laser does not mark it, so no machine is offered for it. A coating that is named
   ("powder-coated steel", "anodized titanium") is the case the machines do handle. Metal with nothing said about it gets
   the note and, for the coated kind, a pick (pickReply): an unusual way of saying "uncoated" can then never lead to a
   machine without the note. */
/* One list of metals for every rule: a name missing in one of them got a machine recommended for it ("bare iron"). */
const METALS = /metals?|metallic|(?:cast |wrought )?iron(?![- ]?ons?\b)|stainless(?:[- ]steel)?|galvani[sz]ed|steel|alumini?um|brass|bronze|copper|titanium|tungsten|nickel|zinc|pewter|\btin\b(?! can)|acero|hierro|aluminio|lat[oó]n|cobre|acier|laiton|cuivre|métal\w*|metall\w*|(?:edel)?stahl\w*|eisen|messing|kupfer/.source;
const METALS_CJK = /金属|钢|铝|铁|铜|钛|鋼|鉄|銅|ステンレス|アルミ|真鍮|チタン/.source;
const NOTHING_ON = /bare|raw|naked|uncoated|unpainted|untreated|unfinished|uncovered|polished|not coated|un-?anodi[sz]ed/.source;
const BARE = new RegExp([
  `\\b(?:${NOTHING_ON})\\b[^.?!]{0,24}\\b(?:${METALS})`, // "bare iron"
  `\\b(?:${METALS})\\b[^.?!]{0,30}\\b(?:${NOTHING_ON})\\b`, // "iron that is still bare"
  `\\b(?:${METALS})\\b[^.?!]{0,30}\\b(?:no|without)(?: any| a)?(?: marking| laser)? (?:spray|coating|paint)`,
  `裸(?:露)?(?:的)?(?:${METALS_CJK}|不锈钢)`, /(?:无|没有|未)涂层/.source, /metal (?:desnudo|sin recubrimiento)|(?:acero|hierro|aluminio) (?:desnudo|sin recubrimiento)/.source, /(?:métal|acier|fer) (?:nu|brut|non revêtu)/.source,
  /(?:blanke[nsmr]?|unbeschichtete[nsmr]?) (?:metall|stahl|edelstahl|eisen)/.source, `(?:無塗装|未塗装|コーティングなし).{0,4}(?:${METALS_CJK})`, `素地の(?:${METALS_CJK})`,
].join("|"), "gi");
const UNCOATED = /\b(?:un|non)[- ]?(?:coat|paint|anodi|finish|treat|plat|lacquer)\w*|\b(?:not|never|no|without|nothing|isn['’]?t|aren['’]?t|wasn['’]?t|hasn['’]?t|haven['’]?t|don['’]?t|doesn['’]?t)\b[^.?!,;]{0,24}\b(?:coat|paint|anodi|spray|finish|treat|plat|lacquer)\w*/gi;
const METAL = new RegExp(`\\b(?:${METALS})\\b|${METALS_CJK}`, "gi");
const NAKED = /\b(brass|bronze|copper|titanium|tungsten|nickel|pewter|zinc)\b|\b(?:gold|silver)\b(?=\W*$| (?:rings?|jewel|coins?|bars?|pendants?|necklaces?|bracelets?))/gi; // sold uncoated unless the question says otherwise
const COATED = /coated|anodi[sz]ed|painted|lacquered|plated/; // read after UNCOATED is taken out
const without = (s, ...res) => res.reduce((x, re) => x.replace(re, " "), s);
const isCoated = (s) => COATED.test(without(s, UNCOATED));
const says = (re, s) => { re.lastIndex = 0; const y = re.test(s); re.lastIndex = 0; return y; };
/* "Brass tags and anodized aluminum": each metal has its own coating or none, so they are read one by one. */
const EACH = /,|;|&|\+|\b(?:and|or|plus|also|as well as)\b|和|与|及|、/;
const isBare = (s) => says(BARE, s) || (says(UNCOATED, s) && (says(METAL, s) || says(NAKED, s))) || (says(NAKED, s) && s.split(EACH).some((x) => says(NAKED, x) && !isCoated(x)));
/* PVC and vinyl give off chlorine gas under a laser. This comes before every other answer, whatever else is asked. */
const PVC = /pvc|\bpvdf\b|vin[iy]l|\bvini?lo\b|ptfe|teflon|t[eé]flon|fluoro?(?:ethylen|carbon|polymer|[eé]thyl[eè]ne|etilen)|\bsintra\b|\bnaugahyde\b|聚氯乙烯|氯乙烯|乙烯基|聚四氟乙烯|特氟龙|铁氟龙|ビニール|ビニル|塩ビ|テフロン|フッ素樹脂/i;
/* Every other plastic, foam or fibre we have no checked answer for: some give off toxic fumes or catch fire, so our team is asked first. */
const PLASTIC = /plasti|kunststoff|\babs\b|\bpla\b|\bpetg\b|\bpet\b(?! ?(?:'s|photo|portrait|picture|image|tag|name|memorial|urn|gift|bowl|id\b|owner|product|store|business|shop|suppl|lover|item|stuff|collar|silhouette|sign|face|design))|polycarb|policarb|lexan|makrolon|hdpe|ldpe|polyeth|poliet|polyprop|polipro|coroplast|polystyr|poliest|styro|\bfoams?\b|\beva\b|nylon|polyam|delrin|acetal|\bpom\b|polyur|kydex|fib(?:er|re) ?glass|fibra de|carbon fib|fibre de|kohlefaser|\bg-?10\b|\bfr-?4\b|epoxy|resin|rubber|silicone|neoprene|faux leather|fake leather|vegan leather|pleather|塑料|聚碳酸酯|泡沫|玻璃纤维|碳纤维|树脂|橡胶|硅胶|プラスチック|ポリ|発泡|樹脂|ゴム|シリコン/i;
const ASK_FIRST = "I don't have a checked answer for that material. Some give off toxic fumes or catch fire under a laser, so please ask our team before you engrave or cut it.";
const PVC_NOTE = "No. Never cut or engrave PVC, vinyl or Teflon with a laser: the fumes are toxic and can damage the machine.";
/* Questions about an order, a sample, a visit, or just a greeting: the page or the people who can help, never "Sorry, I didn't catch that". */
const ORDER_NOTE = "We email you a tracking number once your order ships. You can also sign in to see your orders, or ask our team.";
const CANCEL_NOTE = "Contact us as soon as you can. Once an order has been fulfilled, it can't be canceled.";
const SAMPLE_NOTE = "Yes. Send us your material: our samples lab tests it on a OneLaser machine and shows you the result.";
const VISIT_NOTE = "Yes. Our demo hosts show their OneLaser machines in person. No host near you? Book a free call with our team.";
const HELLO_NOTE = "Hi! Ask me about machines, prices, shipping or warranty, or tell me what you want to make.";
const THANKS_NOTE = "You're welcome! Anything else I can help with?";
const HELLO = /^\s*(hi|hello|hey|hola|bonjour|salut|hallo|guten tag|good (morning|afternoon|evening)|你好|您好|こんにちは)[\s!.,！。]*$/i;
const THANKS = /^\s*(thanks|thank you|thx|ty|great,? thanks|gracias|merci|danke|谢谢|ありがとう(ございます)?)( (so|very) much)?[\s!.,！。]*$/i;
const ORDER = /\b(track(ing)?|order status|status of my order|my order|my package|my shipment)\b|订单|物流|注文|mi pedido|ma commande|meine bestellung/i;
const CANCEL = /\bcancel|取消|キャンセル|cancelar|annuler|stornier/i;
const SAMPLE = /\b(free )?samples?\b|\btest (my|our|a) (material|file|design)|样品|打样|サンプル|\bmuestras?\b|échantillon|\bmuster\b/i;
const VISIT = /\b(showroom|demo|visit)\b|\b(see|try|watch|view|look at|check out|test)\b.{0,40}\bin person\b|展厅|ショールーム|démonstration|vorführ/i;
/* What a CO₂ laser works on, by the name of the material. Next to bare metal only one of these (or a coated metal) gets
   a machine: what is made of it ("signs", "tags", "photos") says nothing, the sign may be the bare steel itself. */
const SURFACE = /wood|plywood|\bmdf\b|acrylic|leather|fabric|\bpaper|cardboard|\bglass|stone|slate|\btiles?\b|ceramic/;
const SHAPES = /\b(sign(age|s)?|(name ?)?plates?|tags?|patch(es)?|photos?|portraits?|parts?|panels?|sheets?)\b/g;
const CUPS = /\b(tumbler|cup|mug|bottle)s?\b|drinkware|yeti/g;
/* Glass and stone are engraved, never cut: said when the question is about cutting them. */
const HARD = /\bglass(?![- ]tube)\b|\bstone\b|\bslate\b|\btiles?\b|\bceramics?\b/g;
const HARD_NOTE = "Glass, stone, slate and tile take a light, frosted engraving. A CO₂ laser marks them but does not cut them.";
/* What is asked to be cut or engraved, word by word. A machine or a "yes" is given only for things we know: a material or
   product nobody listed gets ASK_FIRST, so a new plastic or metal can never slip through to a recommendation. */
const FILL = /^(a|an|the|my|our|your|their|some|any|all|more|most|many|lots?|of|it|its|them|that|this|these|those|things?|stuff|items?|pieces?|materials?|objects?|products?|both|only|just|also|too|well|very|really|small|smaller|large|larger|big|bigger|thin|thick|thicker|thickness|deep|deeper|tiny|fine|fast|faster|quick|quickly|clean|cleanly|long|wide|tall|flat|round|curved|custom|personali[sz]ed|own|new|old|good|best|better|same|other|different|various|several|few|one|two|three|\d[\d./]*(mm|cm|in|w)?|mm|cm|inch|inches|ft|feet|foot|deeply|through|up|down|out|off|away|safely|safe|at|once|time|day|now|here|there|please|you|we|i|me|and|or|not|no|be|is|are|can|will|do|does|than|like|etc|easily|together|mostly|mainly)$/;
const KNOWN = new RegExp(`wood|ply|\\b(mdf|oak|maple|walnut|cherry|birch|pine|bamboo|cork|cedar|basswood|hardwood|softwood|veneer|balsa|alder|timber|lumber)|acryl|plexi|perspex|leather|suede|fabric|cotton|denim|felt|canvas|cloth|polyester|textile|paper|card|\\bglass|crystal|stone|slate|granite|marble|tile|ceramic|brick|\\b(?:${METALS})|coat|anodi|paint|plated|lacquer|tumbler|\\bcup|\\bmug|bottle|drinkware|yeti|flask|\\bsign|name|plate|\\btags?\\b|patch|photo|portrait|picture|image|logo|text|letter|word|design|pattern|artwork|drawing|graphic|file|detail|line|jewel|gift|award|trophy|plaque|ornament|coaster|keychain|key ?ring|earring|puzzle|\\btoys?\\b|box|board|furniture|sheet|panel|stencil|topper|decor|craft|cheese|charcuterie|bread|serving|chopping|game|chess|circuit|frame|clock|lamp|model|pens?\\b|pencil|wallet|belt|\\bhats?\\b|\\bcaps?\\b|book|journal|stamp|label|part|corner|edge|hole|shape|curve|cylinder|rotary|machine|laser|engrav|cut|etch|mark|speed|area|size|power|bed|work|job|order|business|shop|quality|resolution|software|service|sample|price|cost|test|option|version|head|tool|time`);
/* Stock is named after its material: "PEEK sheets" is PEEK. The word "sheets" is known, the material in front of it must be too. */
const STOCK = /^(sheet|panel|slab|block|rod|tube|tubing|pipe|film|roll|bar|part|board|piece|blank|scrap|stock)s?$/;
/** Is something to be cut, engraved or marked that we do not know? English only: elsewhere a pick needs a known material anyway (pickReply). */
const strange = (what, plus) => what.split(/,|&|\/(?!\d)|\b(?:and|or|onto|on|into|plus)\b/).some((piece) => {
  const left = piece.split(/[^a-z0-9./'-]+/).filter((w) => w && !FILL.test(w) && !plus?.test(w)); // the words that name something
  return (left.length > 0 && !KNOWN.test(left.join(" "))) || left.some((w, i) => STOCK.test(left[i + 1] || "") && !KNOWN.test(w));
});
/* What stands after "in" or "from" without being a material: "cut in half", "engrave from my phone". */
const NOT_STUFF = /^(half|halves|quarters?|person|house|home|garage|basement|studio|school|office|classroom|usa?|america|week|weeks|days?|months?|hours?|minutes?|seconds?|advance|time|bulk|batch(es)?|pass(es)?|layers?|strips?|circles?|squares?|colou?rs?|black|white|gr[ae]yscale|relief|2d|3d|high|low|full|great|real|general|theory|spanish|english|chinese|french|german|japanese|languages?|illustrator|photoshop|canva|lightburn|phone|computer|laptop|usb|svg|pdf|dxf|jpe?g|png|app|internet|scratch|distance|sides?|start|top|bottom|left|right|front|back|inside|outside|cent(er|re)|onelaser|store|showroom|series)$/;
const CLAUSE = /\b(with|using|for|from|by|as|to|if|when|while|without|because|in|on (?:the|a|an|my|your) (?:xrf|xt|cobra|hydra|vertigo|machine|laser|budget))\b/;
/* Around "sample": "a free sample", "send you samples". Any other word there names what the sample is made of. */
const AROUND = /^(free|get|gets|send|sending|request|requesting|order|ordering|offer|have|had|provide|mail|ship|see|show|make|making|do|want|need|give|take|try|buy|receive|cut|cutting|cuts|laser|test|testing|tested|finished|physical|actual|real|before|first|paid|quick|work|your|onelaser|how|where|what|which|when|does|did|could|would|should|may|might|much|is|are|with|by|to|for|of|in|on|from|yes|hi|hello|hey|love|like|possible|about|if|return|returns)$/;
function unknownWork(s) {
  for (const [, slot] of s.matchAll(/\b(?:cut|cuts|cutting|engrave|engraves|engraved|engraving|etch|etches|etching)\b ([^.?!;:()]*)/g)) {
    const [what, by, rest = ""] = slot.split(CLAUSE);
    if (strange(what)) return true;
    // "a sample cut in PEEK", "parts from PEEK sheets": the material comes after the "in", unless it was named before it
    if ((by === "in" || by === "from") && !SURFACE.test(what) && !says(METAL, what) && strange(rest, NOT_STUFF)) return true;
  }
  if (!SAMPLE.test(s)) return false;
  const of = [...s.matchAll(/\bsamples?\s+(?:(?:made|cut|engraved|done|out)\s+)?(?:of|in|on|from)\s+([^.?!;:()]*)/g)].map((m) => m[1].split(CLAUSE)[0]);
  const test = [...s.matchAll(/\btest(?:ing)?\s+(?:my|our|a|some)\s+([^.?!;:()]*)/g)].map((m) => m[1].split(CLAUSE)[0]);
  const before = [...s.matchAll(/([a-z0-9-]+)\s+(?:(?:sheet|panel|material|test|engraving|cutting)s?\s+)?samples?\b/g)].map((m) => m[1]).filter((w) => !AROUND.test(w));
  return [...of, ...test, ...before].some((x) => strange(x.replace(/\b(?:first|before|yet|already|again|soon|actually)\b/g, " "), NOT_STUFF));
}
const BARE_NOTE = "Our CO₂ lasers can't mark bare metal. Cobra takes an optional IR module for that; ask an engineer which one you need.";

/** Turn a message into finder answers (only what the words say). */
function parse(s) {
  const a = {};
  const mats = [];
  if (has(s, ["wood", "acrylic", "mdf", "plywood"]) || (/\bsign/.test(s) && !/metal|steel|alumin|brass|copper|titanium/.test(s))) mats.push("wood"); // a steel sign is steel
  if (has(s, ["leather", "fabric", "paper", "patch"])) mats.push("leather");
  if (has(s, ["tumbler", "cup", "mug", "bottle", "drinkware", "yeti"])) mats.push("drinkware");
  if (has(s, ["glass", "stone", "slate", "tile"])) mats.push("stone");
  if (says(METAL, s) || says(NAKED, s) || has(s, ["anodized", "coated"])) mats.push("coated");
  if (has(s, ["photo", "portrait", "detail"])) mats.push("photo");
  if (mats.length) a.material = mats;
  if (has(s, ["cut", "cutting"])) a.work = has(s, ["engrav"]) ? "both" : "cut";
  else if (has(s, ["engrav"])) a.work = "engrave";
  if (/small (piece|item|part|thing|sign)|coaster|ornament|keychain|\btags?\b/.test(s)) a.size = "s"; // not "small business"
  if (has(s, ["large", "big", "furniture", "sheet", "4x8", "batch"])) a.size = "l";
  if (has(s, ["beginner", "start", "hobby", "side", "garage", "home"])) a.shop = "side";
  if (has(s, ["business", "full-time", "full time", "shop"])) a.shop = a.shop || "full";
  if (has(s, ["production", "volume", "factory", "industrial"])) a.shop = "high";
  if (has(s, ["tumbler", "cup", "mug", "bottle", "drinkware", "round", "cylinder"])) a.round = mats.length > 1 ? "some" : "most";
  return a;
}

/* The first Hydras are sold as plain "Hydra 9" and "Hydra 16": next to the Gen2 of the same size the chat says which one it is. */
const short = (p) => p.name.replace(/™/g, "") + (p.series === "legacy" && /^Hydra/.test(p.name) ? " Gen1" : "");
/** The table's headings: without "Gen2" as long as everything in it is of one generation. */
export const headings = (list) => list.map(short).map((n, i, all) => (all.some((x) => / Gen1$/.test(x)) ? n : n.replace(" Gen2", "")));
const siblings = (p) => (SERIES[p.series] || []).map((h) => byHandle[h]).filter(Boolean);
/** Accessories that fit a machine, from the catalog (chiller only where a glass tube is used; Hydra 7 Gen2 is RF only). */
const fitsWith = (p) => [
  ["cobra", "hydra"].includes(p.series) && !/hydra-7/.test(p.handle) ? "onelaser-industrial-chiller-for-hydra-laser-engraver" : null,
  p.series === "xrf" ? "onelaser-automatic-conveyor-feeder" : null,
  p.series !== "vertigo" ? "piburn-v-for-onelaser" : null,
  "air-assist-for-laser-engraver-cutter", "filtrabox-micro", "lightburn-software-pro-license-key", "engineer-1-on-1-training-support",
].filter(Boolean).map((h) => byHandle[h]).filter((x) => x && x.handle !== p.handle && goesWith(x, p));
const productChips = (p) => (p.kind === "machine"
  ? [tx("What is the {name} best for?", { name: short(p) }), "What do owners say?", "Key specs", "Is it on sale?", "Which accessories fit?", siblings(p).length > 1 ? "Compare the other sizes" : "Compare with other series"]
  : ["Is it on sale?", "Which machines work with it?", "Show me laser machines", "Talk to a person"]);

/* Owner reviews: Judge.me averages per product page (site.js, read 2026-11-18). Gen2, Cobra and VertiGo pages have none yet,
   so for those we say so and show reviews of other OneLaser machines, labelled with the machine they are about. */
const REVIEW_STATS = Object.fromEntries(homeReviews.machines.map((m) => [m.handle, [m.avg, m.count, m.name, m.url]]));
function reviewsReply(p) {
  const own = p && REVIEW_STATS[p.handle];
  if (own) {
    const quotes = homeReviews.items.filter((r) => r.product === own[2] || r.product.startsWith(own[2])).slice(0, 3);
    return { text: tx("Owners rate the {name} {avg} out of 5 from {n} reviews. In their words:", { name: short(p), avg: own[0], n: own[1] }), quotes, links: [["Read owner reviews", own[3]]], src: ["Owner reviews on 1laser.com (Judge.me)"] };
  }
  return {
    text: [p && tx("The {name} has no owner reviews on its page yet.", { name: short(p) }), tx("OneLaser owners rate us {avg} out of 5 from {n} reviews. Here's what a few of them say, with the machine each one bought:", { avg: homeReviews.average, n: homeReviews.count })],
    quotes: homeReviews.items.slice(0, 3), links: homeReviews.machines.slice(0, 2).map((m) => [tx("{name} reviews", { name: m.name }), m.url]), src: ["Owner reviews on 1laser.com (Judge.me)"],
  };
}
const ROWS = ["Laser source", "Work area", "Max engraving speed", "Max resolution"];
/* What a question asks of the spec table. FACTS: one plain fact ("What does it weigh?"); its own line answers it, or it is said to be missing,
   never another line that shares a word with it ("laser spot size" is not the work area). GENERAL_SPECS: the usual lines (gpt-review 12-22, blocked). */
/** Which speed is meant: the verb decides, wherever it stands; "laser cutter", "engraver/cutter" are names, not work. A cutting speed is not published. */
const SPEED = /\bspeeds?\b|\bhow (?:fast|quick(?:ly)?) (?:is|are|does|do|can|could|will|would)\b/, TOOL = /\b(?:laser )?(?:engraver|cutter)s?(?:\s*(?:\/|and|&)\s*(?:engraver|cutter)s?)?\b|\b(?:cutting|engraving) (?:machine|head|bed|area)s?\b/g;
const speedOf = (s) => {
  if (!SPEED.test(s)) return {};
  const x = s.replace(TOOL, " "), said = x.match(/\b(?:engraving|cutting) speed ;/g); // what normalize() found in another language
  const cut = said ? said.some((y) => y.startsWith("cut")) : /\bcut(?:s|ting)?\b/.test(x), engrave = said ? said.some((y) => y.startsWith("engrav")) : /\bengrav|\braster|\bscan|\betch|\bmark/.test(x);
  return { cut, engrave: engrave || (!cut && (!!said || /\bhow (?:fast|quick)/.test(x))) };
};
const FACTS = [
  [/\b(?:size|diameter|width|thickness) of (?:the |its |a )?(?:(?:laser|focus|focal|co2) )?(?:spot|dot|beam)\b(?! (?:expander|combiner))/, /^Laser spot$/],
  [/tube life|life\s?span|\bhow long\b.{0,20}\b(?:tubes?|laser|it|they)\b.{0,12}\blast/, /^Tube life$/], [/\b(?:how (?:big|wide|small|fine|large) (?:is|are) (?:the |its )?)?(?:(?<!\bred[- ])(?:laser|beam|focus|focal) (?:spot|dot)|(?<!\bred[- ](?:laser )?)(?:spot|dot|beam)(?= (?:size|diameter|width)|\s*[?.!]*$))(?: (?:size|diameter|width))?/, /^Laser spot$/],
  [/dimension|footprint|\bhow (?:big|wide|tall|deep|high) (?:is|are)\b(?! (?:the |its )?(?:(?:laser|beam|focus|focal) )?(?:spot|dot|beam|work|bed|cut|engrav))|\bhow long (?:is|are) (?:it|this|the machine)\b/, /^Size /], [/accelerat/, /^Acceleration$/], [/accura|repeatab|\bprecis/, /accuracy$/],
  [/weigh|\bheavy\b/, /^Weight$/], [/camera/, /^Camera$/], [/auto-?\s?focus/, /^Autofocus$/], [/wi-?fi|ethernet/, /^Connectivity$/], [/red[- ](?:laser[- ])?(?:dot|point)/, /^Red dot/], [/pass[- ]?through/, /^Pass-through$/],
  [/touch\s?screen|control panel/, /^Control panel$/], [/(?:air|water)[- ]cooled/, /^Cooling$/], [{ test: (s) => speedOf(s).engrave }, /^Max engraving speed$/],
  [{ test: (s) => speedOf(s).cut }, /^Max cutting speed$/], // not published: never the engraving speed in its place
];
const GENERAL_SPECS = [[/watt|power|laser source|\btube/, /^(?:Laser source|Power)$/], [/work(?:ing)? (?:area|surface|space)|\b(?:the|its) bed\b/, /^Work area$/], [/\bsize/, /^(?:Work area|Size )/], [/speed|fast/, /speed$/], [/resolution|dpi/, /resolution$/]];
/* A part of the machine has a weight and a size of its own: "the laser head weight" is not the machine's (gpt-review 12-22, blocked). */
const PART_NOUNS = String.raw`heads?|lens(?:es)?|mirrors?|nozzles?|lids?|covers?|doors?|gantry|rails?|(?:stepper |servo )?motors?|(?:laser )?power suppl(?:y|ies)|psu|belts?|fans?|bearings?|pumps?|hoses?|cables?|sensors?|switch(?:es)?|fuses?|(?:(?:main|mother|control(?:ler)?) ?)?boards?|controllers?|modules?|filters?|cameras?|screens?|touchscreens?|keypads?|crates?|packages?|carriages?|legs?|stands?|honeycombs?|chillers?|rotary|rotaries|risers?|combiners?|expanders?`; // every part, for weight, size and life alike
const PIECE = `(?:(?:laser|cutting|engraving|cooling|exhaust|rf|co2|glass|metal|red|top|front|rear|side|replacement|spare)\\s+)*(?:tubes?|${PART_NOUNS})`, MEASURE = "(?:weighs?|weight|heavy|dimensions?|footprint|sizes?|height|width|length|depth|big|large|wide|tall)";
const OF_PIECE = new RegExp(`\\b${PIECE}(?:'s)?\\s+${MEASURE}\\b|\\b${MEASURE}\\s+(?:of|is|are|does|do|has)\\s+(?:(?:the|its|an?|this|that)\\s+)?(?:(?:xrf|xt|cobra|hydra|vertigo)(?:\\s+(?:gen\\s*)?\\d+)*(?:'s)?\\s+)?${PIECE}\\b`);
/* The same in the other languages, and how long a part lasts: only the tube's life is published. */
const PIECE_ABROAD = String.raw`(?:镜头|镜片|透镜|聚焦镜|反射镜|镜子|激光头|切割头|雕刻头|喷嘴|电机|马达|导轨|皮带|风扇|风机|滤芯|滤网|上盖|盖子|支架|木箱|包装箱|摄像头|相机|电源|主板|控制板|控制器|传感器|水泵|水管|風扇|馬達|鏡片|鏡頭|轴承|蜂窝(?:板|台)?|屏幕|触摸屏|冷水机|转轴|旋转轴|電源|ベルト|センサー|ポンプ|チラー|ロータリー|\bnetzteil|\bfuentes? de alimentación|\balimentation\b|\bmotore?s?\b|\bmoteurs?\b|\bventil(?:ador|ateur|ator)|\blüfter|\bcorreas?\b|\bcourroies?\b|レンズ|ミラー|ヘッド|モーター|ノズル|ファン|\blentes?\b|\bcabezal|\bespejos?\b|\blentilles?\b|\bmiroirs?\b|\bt[eê]te\b|linsen?\b|spiegel|kopf\b|\bd[uü]se\b)`, SIZE_ABROAD = "(?:多重|重量|多大|尺寸|大小|多长|多宽|多高|直径|厚度|重さ|サイズ|大きさ|\\bpes[oa]\\b|tamaño|poids|pèse|taille|gewicht|wiegt|größe|groß)", LIFE_ABROAD = "(?:寿命|(?:能|可以)?用多久|用多长时间|vida útil|dur(?:a|an|ée de vie)\\b|lebensdauer|hält)";
const near = (a, b) => `${a}[^，。？！、,.?!]{0,14}${b}|${b}[^，。？！、,.?!]{0,16}${a}`;
const ABROAD = new RegExp(`${near(PIECE_ABROAD, `(?:${SIZE_ABROAD}|${LIFE_ABROAD})`)}|${near("(?:激光|射频|玻璃|金属)管(?!.{0,6}(?:寿命|用多久))", SIZE_ABROAD)}`, "i");
const LASTS = new RegExp(String.raw`\b(?:${PART_NOUNS})(?:'s)?\b(?! tube).{0,14}\b(?:life\s?span|life(?:time)?|lasts?)\b|\b(?:life\s?span|life(?:time)?) of (?:the |its |a )?(?:\w+ ){0,2}(?:${PART_NOUNS})\b`);
const ofPiece = (s) => ABROAD.test(s) || LASTS.test(s) || OF_PIECE.test(s) && !/\b(?:engrave|cut|mark|etch|fit|fits|buy|need)\b/.test(s);
/* A line of the spec table asked for by its name: that line, before any answer that only shares words with the question. */
const asksLine = (s) => FACTS.some(([q]) => q.test(s)) || /\b(?:engraving|cutting|max(?:imum)?|top|working|scan(?:ning)?) speeds?\b|\bwhat(?:'s| is| are)\b.{0,60}\b(?:speeds?|resolution|dpi|work(?:ing)? area|wattage|laser source)\b/.test(s);
const asksFact = (s) => FACTS.some(([q]) => q.test(s));
/* The catalog holds eight lines a machine; the rest of what its page publishes is in src/data/compare.js (gpt-review 12-22, blocked). */
const allSpecs = (p) => ({ ...p.specs, ...Object.fromEntries(Object.entries(SPECS[p.handle] || {}).filter(([k]) => !(k in p.specs))) });
const askedRows = (s, p) => { const rest = FACTS.reduce((x, [q]) => (q instanceof RegExp ? x.replace(q, " ") : q.test(s) ? x.replace(/speed|fast/g, " ") : x), s), want = [...FACTS.filter(([q]) => q.test(s)), ...GENERAL_SPECS.filter(([q]) => q.test(rest))].map(([, k]) => k); return Object.entries(allSpecs(p)).filter(([k]) => want.some((re) => re.test(k))); };
const specsFor = (s, p) => { const first = askedRows(s, p), had = first.map(([k]) => k); return [...first, ...Object.entries(p.specs).filter(([k]) => k !== "Product line" && !had.includes(k))].slice(0, Math.max(7, first.length)); };
/* Two facts asked, one of them published: the other one is said to be missing. */
const REST_MISSING = "The rest of what you asked isn't in its published specs. Our team can check for you.";
const lacks = (s, p) => FACTS.some(([q, k]) => q.test(s) && !Object.keys(allSpecs(p)).some((x) => k.test(x)));
const specReply = (s, p) => ({ text: [tx("{name} key specs:", { name: short(p) }), lacks(s, p) && REST_MISSING], specs: specsFor(s, p), links: [["Compare every spec", "/compare"]], src: ["Product specs"], next: [siblings(p).length > 1 ? "Compare the other sizes" : "What do owners say?", "Is it on sale?", "Which accessories fit?"] });
/* A fact its page does not publish is said to be missing, never answered with something else. */
const NO_FACT = "I don't have that detail for the {name}. Our team can check for you.";
const noFact = (p) => ({ text: tx(NO_FACT, { name: short(p) }), links: withChat([[tx("Call {phone}", { phone }), `tel:${contact.tel}`], ["Contact us", "/pages/contact-us"]]), src: [], next: ["Key specs", "Talk to a person"] });
const table = (list) => ({ cols: list.map((x) => x.handle), rows: [...ROWS.filter((k) => list.some((x) => x.specs?.[k])).map((k) => [k, ...list.map((x) => x.specs?.[k] || "—")]), ["Price", ...list.map((x) => (x.priceVaries ? tx("From {price}", { price: money(x.price) }) : money(x.price)))]] });

/* No machine in today's line-up fits every answer (one sold out, say): say so and offer a person, never an empty pick. */
const NO_MATCH = { text: "None of our machines in stock right now fits all of that. Try a smaller size, or talk it through with our team.", src: ["Our machine finder"], links: [["Book a free call", "/pages/sales-consultation"]], next: ["Which laser fits me?", "Talk to a person"] };
/* Guided match in the chat: the finder's three required questions as tap-to-answer buttons. */
const GUIDE = ["material", "work", "size"];
function guide(ans, intro = "") {
  const id = GUIDE.find((k) => !ans[k]);
  if (id) {
    const st = STEPS.find((x) => x.id === id);
    return { text: [intro, st.title], quick: { id, step: GUIDE.indexOf(id) + 1, options: st.options.map((o) => [o[0], o[1]]) } };
  }
  const top = rank({ ...ans, material: [ans.material] }, (h) => !!byHandle[h], (h) => byHandle[h]?.price || 0).slice(0, 3);
  if (!top.length) return NO_MATCH;
  return {
    text: tx("Best match for you: {name}. Why each one fits is under its card.", { name: byHandle[M[top[0].key].handle].name }),
    cards: top.map((r) => M[r.key].handle), why: Object.fromEntries(top.map((r) => [M[r.key].handle, r.reasons.slice(0, 2)])),
    finder: true, src: ["Our machine finder", "Product specs and prices"], next: ["What do owners say?", "Can I pay monthly?", "Talk to a person"],
  };
}

const compatReply = () => ({ text: "Compatibility is listed in the product description. If you're unsure which machine it fits, an expert can check for you.", links: [["Book a free call", "/pages/sales-consultation"]] });
const MONTHLY = /month|financ|installment|pay over/; // "How much would it cost per month?" is not answered with the full price
/* Whole words: "ideal" is no deal, "sales team" no sale, "please" no lease (gpt-review 12-22). */
const ON_SALE = /\b(?:sale|sales|deals?|discount\w*|cheaper)\b/, DEALS = /\b(?:deals?|black friday|christmas|holidays?|sales?|discount\w*|cheap\w*|sav(?:e|es|ings?)|offers?|coupons?)\b/, FINANCE = /\b(?:financ\w*|monthly|per month|pay over|installments?|loans?|leas(?:e|es|ing)|clickleas\w*|afford\w*)\b/;
/** Replies about the product being viewed; null when the question is about something else. */
function productReply(s, p) {
  if (!p) return null;
  const save = p.compareAt > p.price ? p.compareAt - p.price : 0;
  if (PEOPLE.test(s)) return null; // "Talk to sales": our team, not the sale
  if (has(s, ["ship", "deliver", "return", "refund", "warranty"])) return null; // store-wide answers, even on a product page ("how much is shipping")
  // "Compare Cobra and Hydra by work area" on a Cobra page is a cross-series question, answered by the general rules
  if (COMPARES(s) && ["xrf", "cobra", "hydra", "vertigo"].some((k) => k !== p.series && s.includes(k))) return null;
  if (has(s, ["review", "owners say", "customers say", "people say", "rating", "reliable", "worth it"])) return { ...reviewsReply(p), next: [...(p.kind === "machine" ? ["Key specs"] : []), "Is it on sale?", "Talk to a person"] };
  if (has(s, ["best for", "good for", "what can", "use it", "made for", "who is"])) return { text: [tx("{name}:", { name: short(p) }), p.tagline, tx("Best for: {what}.", { what: p.bestFor ? { tpl: p.bestFor } : { tpl: "see the product details" } })], src: ["Product page"], next: ["Key specs", "What do owners say?", "Which accessories fit?"] };
  if (has(s, ["other series"])) return null;
  if (has(s, ["compare", "other size", "bigger", "smaller", " vs", "difference"])) {
    const sib = siblings(p).filter((x) => x.handle !== p.handle);
    return sib.length ? { text: tx("Here's how the {series} sizes compare, starting with the one you're looking at:", { series: { tpl: p.seriesName || "This series" } }), table: table([p, ...sib]), links: [["Compare every spec", "/compare"]], src: ["Product specs", "Today's prices"], next: ["Which accessories fit?", "Monthly payments for this machine", "Talk to a person"] } : null;
  }
  if (p.kind === "machine" && ofPiece(s) && !PRICE.test(s)) return noFact(p);
  if (p.kind === "machine" && asksFact(s) && !PRICE.test(s) && Object.keys(p.specs || {}).length) return askedRows(s, p).length ? specReply(s, p) : noFact(p);
  if (has(s, ["spec", "work area", "how big is the bed", "how big is its bed", "speed", "power", "watt", "resolution", "dpi", "size"]) && !PRICE.test(s) && Object.keys(p.specs || {}).length) return specReply(s, p);
  const open = inStock(p);
  // Whatever way the question came here, a machine not for sale yet is never sold; what is asked about other goods is answered in general.
  if (soon(p.handle) && (MONTHLY.test(s) || PRICE.test(s) || ON_SALE.test(s) || FINANCE.test(s))) {
    if (!machinesIn(toBuy(s), p).length && goodsNamed(s)) return null; // "a rotary for the XRF Gen2" too
    const wait = soonReply(p, s, p), rest = MONTHLY.test(s) || FINANCE.test(s) ? machinesIn(toBuy(s), p).map((x) => byHandle[x.h]).filter((x) => x && !soon(x.handle)) : [];
    const more = rest.length === 1 ? productReply(s, rest[0]) : null; // "this and the Cobra 10 monthly": then what holds for the Cobra
    return more ? { ...more, text: [...wait.text, FOR_REST, ...[].concat(more.text)], links: [...(more.links || []), ...wait.links], next: wait.next } : wait;
  }
  if (!MONTHLY.test(s) && p.kind !== "machine" && PRICE.test(s) && (p.available === false || !open.length)) return outReply(short(p));
  if (!MONTHLY.test(s) && (ON_SALE.test(s) || PRICE.test(s)))
    return { text: save
      ? [tx(p.priceVaries ? "Yes. The {name} is on sale today, from {price}. Each version's price is below." : "Yes. The {name} is {price} today. You save {save} off the regular {was}.", { name: short(p), price: money(p.price), save: money(save), was: money(p.compareAt) }), saleOn && SALE.ends]
      : [tx(p.priceVaries ? "{name} is from {price}." : "{name} is {price}.", { name: short(p), price: money(p.price) })], options: open.length && p.variants.length > 1 ? open.map((v) => [v.title, v.price, v.compareAt]) : null, src: save ? ["Today's prices", SALE.offer] : ["Today's prices"], next: p.kind === "machine" ? ["Monthly payments for this machine", "Which accessories fit?", "What do owners say?"] : ["Which machines work with it?", "Show me laser machines", "Talk to a person"] };
  if (has(s, ["option", "version", "config", "variant", "hybrid", "pro "])) return open.length > 1 ? { text: tx("{name} comes in {n} configurations:", { name: short(p), n: open.length }), options: open.map((v) => [v.title, v.price, v.compareAt]) } : p.variants.length > 1 ? productReply("price", p) : null; // one left: that one
  if (goodsNamed(s) && (MONTHLY.test(s) || FINANCE.test(s))) { if (p.kind === "machine" && !machinesIn(toBuy(s), p).some((x) => x.h === p.handle)) return null; } // a rotary alone: the general answer about paying monthly
  else if (has(s, ["accessor", "fit", "add-on", "addon", "rotary", "chiller", "work with", "compatible", "need with"]))
    return p.kind === "machine" ? { text: tx("These fit the {name}:", { name: short(p) }), cards: fitsWith(p), src: ["Product compatibility notes"], next: ["Do I need a chiller?", "Is it on sale?", "Talk to a person"] } : compatReply();
  if (has(s, ["monthly", "financ", "pay over", "installment", "afford", "per month"]))
    return { text: tx(p.price >= 5000 ? "Want to pay monthly for the {name}? Pay in installments at checkout, or apply for a $0-down business loan with terms up to 60 months." : "Want to pay monthly for the {name}? You can pay in installments at checkout, subject to approval.", { name: short(p) }), links: [[tx("Estimate payments for {name}", { name: short(p) }), `/pages/financing?p=${p.handle}`]], src: ["OneLaser financing page"], next: ["Is it on sale?", "Talk to a person"] };
  return null;
}

const SHIPPING = "Machines ship by freight: the rate and delivery date are confirmed after we review your address. For other items, shipping is calculated at checkout.";
const REFURB_TERMS = ["Refurbished machines are final sale: they can't be returned or exchanged.", "Their limited warranty is shorter than a new machine's. The exact length is on each machine's page."];
const FOR_REST = "For what you can order today:"; // after a machine that is not for sale yet
const FOR_NEW = "For new machines:"; // the usual answers are about machines: software and training are final sale too
/* What a question about returns or warranty looks like, and what an answer with the new machines' terms looks like. */
const TERMS = /return|refund|exchange|warrant|guarant|money back|\b(send|sending|ship|shipping|take|taking|give|giving|bring|bringing)\b.{0,40}\bback\b/;
const NEW_TERMS = /30[- ]days?\b|\breturns?\b|refund|warrant|\d[- ]years?\b/i;
const FINAL_NOTE = "Final sale: this can't be returned.";
const finalSale = (p) => !!p && (!!ACCESSORIES[p.handle]?.final || DRAWER_FINAL_SALE.includes(p.handle));
/* What a question about returns, shipping or warranty is about: the thing it names comes before the page it is asked on.
   Read in the part of the question that does the asking: "if I don't like the software" and "for my XRF" say why or what
   for, not what. "When can I return LightBurn?" asks, it is no condition: every part with the asked word counts.
   "final" (software, training: never sent back), "both", "usual" (a machine, a part…), or "" when it names nothing.
   A thing of the first kind named anywhere else in the question gives "both", so its terms are always said. */
const SOFT = /lightburn|licen[cs]e|licencia|lizenz|software|logiciel|training|\bguidance\b|\blessons?\b|\bsessions?\b|1-on-1|软件|许可|授权|培训|课程|ソフト|ライセンス|トレーニング|schulung|\bformation\b|capacitación/;
const GOODS = /machine|engraver|cutter|\blasers?\b|xrf|\bxt\b|hydra|cobra|vertigo|rotary|piburn|\bgrip\b|chuck|chiller|filtrabox|\bfilters?\b|\bfume|extractor|\blens|mirror|bracket|holder|magswitch|expander|combiner|\btubes?\b|air assist|feeder|conveyor|\briser|booster|\bbase\b|accessor|attachment|\bparts?\b|\bkit\b|acrylic|leatherette|\bsheets?\b|material|机器|激光机|雕刻机|máquina|maschine|マシン|本体/;
/* "Online machine guidance", "laser software": the machine in it is part of a service's name, not a thing to send back. */
const SERVICE = /(?:\b(?:online|live|video|remote|laser|machine|engraver|engineer|1-on-1)[\s-]+)*(?:guidance|training|lessons?|sessions?|software|licen[cs]es?)\b/g;
const goodsIn = (s) => GOODS.test(s.replace(SERVICE, " ")); // every physical product of the catalog is recognised by its name: scripts/check-assistant-answers.mjs
/* "How much is shipping for my order?" asks for the rate, not for the parcel. */
const SHIP_COST = (s) => /\b(?:how much|costs?|prices?|fees?|charged?|charges|rates?|free|pay)\b.{0,40}\b(?:ship|deliver|freight|postage)|\b(?:ship|deliver|freight|postage)\w*\b.{0,20}\b(?:costs?|prices?|fees?|charges?|rates?|free)\b|运费|邮费|送料|gastos de env|frais de (?:port|livraison)|versandkosten/.test(s) && !/\btrack|\bwhere\b|status/.test(s);
const OWED = /\b(where|when|status|still|yet|haven't|hasn't|didn't|not (?:got|received))\b.{0,40}\b(my|the) (refund|money back)\b|refund status/;
const RETURNS = /\b(return|refund|exchange|money back)|\b(send|take|bring)(ing)?\b.{0,40}\bback\b/;
const CARE = /\bship(?!s? with\b|ped with\b|ping with\b)|deliver|warrant|guarant/; // "what does it ship with?" is about the box
const subject = (s, topic) => {
  const lead = /^\W*(if|because|after|since|once|when (i|we|my|the|it|this))\b/.test(s); // "If I don't like it, can I return LightBurn?"
  const parts = s.split(lead ? /\b(?:if|because|when|after|since|once)\b|[,;，；]/ : /\b(?:if|because|when|after|since|once)\b/);
  const what = (parts.filter((p) => topic.test(p)).join(" ") || s).replace(new RegExp(`(${SOFT.source})(.*?)\\bfor (my|the|a|an|our)\\b.*`), "$1$2");
  if (SOFT.test(what) && !goodsIn(what)) return "final";
  return SOFT.test(s) ? "both" : goodsIn(what) ? "usual" : "";
};
/* A refund for something the rules do not know ("premium support", "my deposit"): both terms are given, never the 30 days alone. */
const PLAIN_RETURN = /^(return(s|ed|ing|able)?|refund(s|ed|able)?|exchange[ds]?|money|back|send|sending|take|taking|bring|get|got|getting|receive|give|offer|accept|allow(ed)?|make|start|request|ask|want|need|like|have|has|had|do|does|did|is|are|was|be|been|can|could|may|will|would|should|must|if|when|how|what|which|where|who|why|long|many|much|soon|late|a|an|the|my|our|your|you|i|i'm|i'd|we|me|us|it|its|it's|this|that|them|these|those|to|for|on|of|in|at|by|with|within|without|from|after|before|until|once|and|or|but|not|no|don't|doesn't|didn't|isn't|any|all|some|full|partial|free|order(s|ed)?|purchase[ds]?|bought|buy|item|items|product|products|package|thing|something|stuff|policy|policies|terms|rules?|process|day|days|week|weeks|month|months|\d+|delivery|delivered|shipping|ship|open(ed)?|used|unused|box|new|broken|damaged|defective|wrong|works?|working|happy|satisfied|mind|change[ds]?|person|store|online|please|there|still|fees?|cost|costs|restocking|pay|paid|label|address|onelaser|warranty|warranties|questions?|about|happens?|possible|time|limit|window|eligible|condition|conditions|than|too|also|just|really|here|out|up|us|usa|canada)$/;
const unsaid = (s) => /^[\x20-\x7e]*$/.test(s) && (s.match(/[a-z0-9'-]+/g) || []).some((w) => !PLAIN_RETURN.test(w));
const plain = (x) => (x == null || x === false ? "" : Array.isArray(x) ? x.map(plain).join(" ") : typeof x === "object" ? `${x.tpl || ""} ${plain(x.list)}` : String(x));

/* "Which laser fits me?", "best machine for wood signs", "help me choose": always the finder's three questions, never a
   machine guessed from the words. What a sentence means (which metal is bare, what "PEEK sheets" are, whether it is one
   material or two) can always be worded in a new way; the answers tapped here cannot be misread. Asked after the safety
   notes (PVC, plastics, bare metal, glass), wherever it was typed. */
const START = /which laser fits|help me choose|find my laser/;
const PICKS = /which laser|which machine|which one|recommend|best laser|best machine|should i get|should i buy|help me choose|find my|suggest/;
const COMPAT = /\b(?:which|what) (?:machines?|lasers?)\b.{0,20}\b(?:work|works|fit|fits|compatible|go|goes|support|supports)\b/; // "Which machines work with it?" on an accessory's page
const asksForPick = (s) => PICKS.test(s) && !COMPAT.test(s);
const ONLY_LISTED = "If your material isn't listed, ask our team before you cut or engrave it.";
const pickReply = () => guide({}, ["Let's find your match in 3 quick taps.", ONLY_LISTED]);

/** Preset replies. Returns { text, cards?, links?, chips? }.
    Refurbished machines have their own terms: never the new machines' warranty or the 30-day returns. The answer itself
    is checked (NEW_TERMS), not only the question, so an unusual wording cannot get a new machine's promise through.
    - About a refurbished machine (it is named, the page is theirs, or the cart holds nothing else and no other product is
      being looked at): their terms only.
    - Refurbished and other things in play: their terms first, then the usual answer, marked as being for new machines.
    What the cart holds ("only", "mixed" or "") comes from snippets/os26-data.liquid and is kept fresh by shopify/cart.js. */
/* "Hydra Gen2 16", "Hydra Pro 9": the size is put right after the series, where every rule looks for it. */
const SIZE_LAST = /\b(hydra|cobra)((?:[\s-]+(?:series|pro|hybrid|(?:first|second|1st|2nd)[\s-]gen(?:eration)?|gen(?:eration)?[\s.-]*(?:[1-3]|one|two|three|i{1,3})))+)[\s-]+(7|8|9|10|12|13|14|16)\b(?![\d.,]?\d|\s*(?:mm|cm|in\b|inch|["”%x×]|w\b|watt|k\b|years?|yrs?|days?|months?|weeks?|of\b|machines?|units?))/g;
/** One spelling for the rules: decimals with a comma ("3.5 mm": its dot would end the sentence for them), curly quotes, "1 on 1", "one-on-one", "1:1". */
const tidy = (raw) => raw.toLowerCase().replace(/(\d)\s*(?:瓦特?|ワット)/g, "$1w").replace(/[’‘]/g, "'").replace(/(^|[^\d])\.(?=\d)/g, "$10,").replace(/(\d)\.(?=\d)/g, "$1,").replace(/\b(in|mm|cm|ft|approx|max|min)\.(?=\s+\S)/g, "$1").replace(/(?<!\b(?:cobra|hydra|gen)[\s-]*\d*)(\d)\s*in\b(?!\s+(?:a|an|the|my|your|total|one|stock)\b)/g, "$1 inch").replace(/\b(?:1|one)\s*(?:-|–|\s)?\s*(?:on|to|:)\s*(?:-|–|\s)?\s*(?:1|one)\b/g, "1-on-1").replace(SIZE_LAST, "$1 $3$2");
export function reply(raw, product, page = product?.handle) { // page: the product page it is asked on, also when the catalog has no such machine (no price yet)
  let s = tidy(raw); const d = shopData(), cart = d.cart?.refurb || "";
  if (PVC.test(s)) return usualReply(s, product); // the safety answer comes first, for a refurbished machine too
  const galvo = galvoReply(s, page);
  if (galvo === NOT_GALVO) { product = null; s = s.replace(EVERY_GALVO, "machine"); } // the usual answer, as on a page without a machine
  else if (galvo) return galvo;
  let a = usualReply(spelledOut(s.replace(AS_BUILT, "$1w"), product), product);
  if (finalSale(product) && !goodsIn(s) && /30[- ]days?\b/i.test(plain(a.text))) a = finalReply(s); // however it was asked: no 30-day returns on a page that is final sale
  const named = s.includes("refurb"), terms = TERMS.test(s), delivery = !terms && has(s, ["ship", "deliver"]);
  const promise = NEW_TERMS.test(plain(a.text));
  if (!named && !terms && !promise) return a;
  const otherNamed = has(s, ["new machine", "xrf", "cobra", "hydra", "vertigo"]);
  if (named || d.view === "os26-refurb" || (cart === "only" && !product && !otherNamed))
    return { text: [...(terms || !delivery ? REFURB_TERMS : []), ...(has(s, ["ship", "deliver"]) ? [SHIPPING] : [])], links: withChat([[tx("Call {phone}", { phone }), `tel:${contact.tel}`]]), src: [], next: ["Talk to a person"] };
  return cart ? { ...a, text: [...REFURB_TERMS, FOR_NEW, ...[].concat(a.text)] } : a;
}
/* The machine a question names: the exact model ("Hydra 7", "Cobra 14"), or one machine of a series that is only named as
   a series, whose answers then stand for it. */
const MODEL = { "xrf 1": "onelaser-xrf-desktop-laser-machine", "xrf 2": "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube", "vertigo 1": "vertigo-vertical-laser-engraver", "xt 1": "onelaser-xt-desktop-laser-machine", "cobra8 1": "cobra-8-90w-co2-laser-engraver-cutter", "cobra10 1": "cobra-10-100w-co2-laser-engraver-cutter", "cobra14 1": "cobra-14-130w-co2-laser-engraver-cutter", "hydra9 1": "onelaser-hydra-9-laser-engraving-machine", "hydra16 1": "onelaser-hydra-16-cabinet-dual-laser-system-with150w-glass-tube-and-38w-rf-metal-tube", "hydra7 2": "hydra-7-gen-2-70w-rf-co2-dual-laser-machine", "hydra9 2": "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", "hydra13 2": "hydra-13-gen-2-70w-rf-co2-dual-laser-machine", "hydra16 2": "hydra-16-gen-2-70w-rf-co2-dual-laser-machine" };
const TITLE = { xrf: "XRF", xt: "XT", cobra: "Cobra", hydra: "Hydra", vertigo: "VertiGo" };
const NOW = { xrf: 1, xt: 1, cobra: 1, hydra: 2, vertigo: 1 }; // the generation meant when none is said
const STANDS_FOR = { cobra: "10", hydra: "9" }; // a series without a size
const GENS = [[1, /\bgen(?:eration)?[\s.-]*(?:1|one|i)\b|\b(?:first|1st|original|previous|older)[\s-]*gen(?:eration)?\b|(?<![新下上这])一代|初代|第1世代/], [2, /\bgen(?:eration)?[\s.-]*(?:2|two|ii)\b|\b(?:second|2nd|newest|latest|new)[\s-]*gen(?:eration)?\b|二代|新一代|第2世代/], [3, /\bgen(?:eration)?[\s.-]*(?:[3-9]|three|iii)\b|\b(?:third|3rd)[\s-]*gen(?:eration)?\b|三代/]];
const genOf = (x) => GENS.find(([, re]) => re.test(x))?.[0];
const SERIES_NAME = /(?<![a-z])(xrf|xt|cobra|hydra|vertigo)(?![a-z])(?:[\s-]*(\d{1,2})(?![\d.,]?\d|\s*(?:mm|cm|in\b|inch|["”%x×]|w\b|watt|k\b|years?|yrs?|days?|months?|weeks?|of\b)))?/g;
const placeOf = (p) => /^(xrf|xt|cobra|hydra|vertigo)\s*(\d+)?/.exec((p?.kind === "machine" && short(p).toLowerCase()) || "");
/* "XRF 70W", "the 130W Cobra": the power picks the machine too. What it draws from the wall is another number. */
const WATTS = /(?<![\d.,])(\d{2,4})\s*-?\s*(?:w|watts?)\b/g;
const DRAW = /\b(?:uses?|draws?|consumes?|pulls?|needs?)\s+(?:\w+\s+){0,2}\d+\s*-?\s*w|\d\s*-?\s*w(?:atts?)?\s+(?:outlet|breaker|circuit|generator|of (?:power|electricity))/;
const wattsIn = (x) => [...x.matchAll(WATTS)].map((m) => m[1]);
const hasWatts = (p, ws) => ws.every((w) => new RegExp(`(?<!\\d)${w} ?W\\b`).test([p.name, p.specs?.["Laser source"], ...p.variants.map((v) => v.title)].join(" ")));
const OLDER = { xrf: ["xrf-gen2-desktop-laser-38w-70w-rf-metal-tube", "70"] }; // sold on its own page, not in this catalog
/** What is meant by a series with the size, generation and power that were said with it. Each entry is { h: handle, exact } for
    a machine in today's catalog (exact: that very one; else one that stands for its series), or { none: its name, page }:
    then nothing is quoted for it, and no other machine is shown in its place. */
function model(series, size, gen, product, ws = []) {
  const here = placeOf(product);
  if (!gen && here?.[1] === series && (!size || size === here[2]) && hasWatts(product, ws)) return [{ h: product.handle, exact: true }]; // the one on the page
  const g = gen || NOW[series], sold = (re) => Object.keys(MODEL).filter((k) => re.test(k) && byHandle[MODEL[k]]);
  if (ws.length) {
    const fit = sold(new RegExp(`^${series}${size || "\\d*"} ${gen || "\\d"}$`)).filter((k) => hasWatts(byHandle[MODEL[k]], ws)), today = fit.filter((k) => k.endsWith(` ${g}`));
    if (fit.length) return (today.length ? today : fit).map((k) => ({ h: MODEL[k], exact: true }));
    const old = OLDER[series];
    return [{ none: [TITLE[series], size, gen && `Gen${gen}`, `${ws.join("W + ")}W`].filter(Boolean).join(" "), page: old && (gen === 2 || (!gen && ws.includes(old[1]))) && !HIDDEN.includes(old[0]) ? old[0] : null }]; // that page sells the Gen2
  }
  if (!size && STANDS_FOR[series]) {
    const all = sold(new RegExp(`^${series}\\d+ ${g}$`));
    if (gen && g !== NOW[series] && all.length) return all.map((k) => ({ h: MODEL[k], exact: true })); // "Hydra Gen1": every one of them
    const one = all.find((k) => k === `${series}${STANDS_FOR[series]} ${g}`) || all[0]; // the usual one may be sold out
    return [one ? { h: MODEL[one], exact: false } : { none: [TITLE[series], gen && `Gen${gen}`].filter(Boolean).join(" ") }];
  }
  const h = MODEL[`${series}${size || ""} ${g}`], page = HIDDEN.includes(h) ? null : h;
  return [h && byHandle[h] ? { h, exact: true } : { none: [TITLE[series], size, gen && `Gen${gen}`].filter(Boolean).join(" "), page }];
}
/** The models a question names. It is read piece by piece ("Hydra 9 Gen1 | vs | Hydra 7"): a generation or a power belongs
    to the machine in its own piece; a piece that is only a generation, a size or a power ("vs Gen2", "and 13", "or 70W")
    goes with the machine named before it, or after it ("Gen1 or Gen2 of the Hydra 9", "the 90W and 130W Cobra"). */
const BETWEEN = /\b(?:or|vs|versus|and|than|to|with|against|plus|as well as|y|et|und|oder|ou)\b|[,;?&+\/、，；？]|以及|及|和|与|跟|同|还有|还是|或者?|比|加上?|搭配|と|や/;
/* "the XRF Gen2 as well as a 70W Hydra 9": what stands right before the next name goes with that one. */
const NEXT_WATTS = /(?:(?<=\S\s+)(?:the|a|an|my|our|your)\s+|(?<=\b(?:as|also|then)\s+))\d{2,4}\s*-?\s*w(?:atts?)?\s+(?:onelaser\s+)?$/;
const ASKING = /\b(?:the|an?|compare|between|ones?|versions?|models?|options?|price[sd]?|pricing|costs?|how|much|what|what's|is|are|was|do|does|for|of|each|both|please|today|now|currently|rf|laser|cu[aá]nto|cuestan?|precio|vale[n]?|combien|prix|wie|viel|kostet|kosten|preis|los?|las?|les?|des?|del|der|die|das)\b|coûte(?:nt)?|分别|多少钱?|价格|价钱|售价|版本?|各|是|的|呢|吗|请问|いくら|ですか|価格|値段|は|の|[\s.!:。：！¿]/g;
/** 2: only a power; 1: with a question's words around it, then it counts only where the series has it ("70W版本和Cobra 10"); 0: no. */
const BARE_WATTS = /^\s*(?:(?:the|a|compare|between)\s+)*\d{2,4}\s*-?\s*w(?:atts?)?(?:\s+(?:one|version|model|price|cost))?[\s.!]*$/;
const onlyWatts = (x) => (BARE_WATTS.test(x) ? 2 : /^\d{2,4}-?w(?:atts?)?$/.test(x.replace(ASKING, "")) ? 1 : 0);
function machinesIn(s, product) {
  const out = [], pieces = s.split(BETWEEN), draw = DRAW.test(s), power = (x) => (draw ? [] : wattsIn(x));
  let last = null, waiting = [];
  const has1 = ([series, size], gen, ws) => !model(series, ["cobra", "hydra"].includes(series) ? size : "", gen, product, ws)[0].none;
  const put = (series, size, gen, page = product, ws = []) => out.push(...model(series, ["cobra", "hydra"].includes(series) ? size : "", gen, page, ws).map((x) => ({ ...x, ws }))); // ws: the power said with this very machine
  for (const piece of pieces) {
    const hits = [...piece.matchAll(SERIES_NAME)];
    if (!hits.length) {
      const gen = genOf(piece), sure = onlyWatts(piece), ws = sure ? power(piece) : [], size = /^\s*(?:the\s+)?(\d{1,2})\b(?![\d.,]?\d|\s*(?:mm|cm|in\b|inch|["”%x×]|w\b|watt|k\b|years?|days?|months?|weeks?|of\b))/.exec(piece)?.[1];
      if (last && gen) put(last[0], size || last[1], gen, null);
      else if (last && ws.length) { if (sure > 1 || has1(last, last[2], ws)) put(last[0], last[1], last[2], product, ws); }
      else if (last && size && Object.keys(MODEL).some((k) => k.startsWith(`${last[0]}${size} `))) put(last[0], size, last[2]);
      else if (gen || ws.length) waiting.push([gen, ws, sure]);
      continue;
    }
    hits.forEach((m, i) => {
      const between = (n) => piece.slice(hits[n].index + hits[n][0].length, hits[n + 1]?.index), next = (n) => (hits[n + 1] && NEXT_WATTS.exec(between(n))?.[0]) || "";
      const after = between(i).slice(0, between(i).length - next(i).length), before = i ? next(i - 1) : /(?:\S+[\s-]+){0,3}\S*\s*$/.exec(piece.slice(0, m.index))[0];
      const gen = m[1] === "xrf" && m[2] === "2" ? 2 : genOf(after) || genOf(before), ws = power(after).length ? power(after) : power(before); // "XRF 2"
      for (const [g, w, sure] of waiting) if ((g && g !== gen) || (w.length && (sure > 1 || has1(m.slice(1), g || gen, w)))) put(m[1], m[2], g || gen, g ? null : product, w); // the generation said with the name holds for the power before it
      waiting = [];
      put(m[1], m[2], gen, product, ws);
      last = [m[1], m[2], gen];
    });
  }
  const here = placeOf(product); // "How much is the Gen2?", "How much is the 70W?" on a machine's page
  if (!last && here) {
    for (const [g] of waiting) if (g && g !== (/gen ?2/i.test(product.name) ? 2 : 1)) put(here[1], here[2], g, null);
    if (PRICE.test(s) && power(s).length) put(here[1], hasWatts(product, power(s)) ? here[2] : "", undefined, product, power(s));
  }
  const same = (x) => out.filter((y) => y.h === x.h && y.none === x.none);
  return out.filter((x) => same(x)[0] === x).map((x) => ({ ...x, ws: [...new Set(same(x).flatMap((y) => y.ws))] }));
}
/* Who is meant (gpt-review 12-22, blocked four times while each wording had a rule of its own). Two rules decide, and nothing else:
   1. A machine that is named is answered for itself. On a machine's page "this", "it" or "the 70W version" are the machine of the page only when no
      name is said, or when they stand beside the name with an "and" between them ("this and a 70W Hydra 9"): never "this Hydra 9".
   2. A machine is where a part goes ("a rotary for this machine", "the Cobra 10 chiller"), or it is bought itself: see goesTo() and toBuy(). */
const PART_AFTER = "(?!(?:'s)?\\s+(?:(?:co2|glass|rf|metal|replacement|spare)\\s+)*(?:air|rotary|chuck|chiller|cooler|cooling|filters?|fume|smoke|extractor|riser|base|stand|table|bed|lens|lenses|mirrors?|tubes?|head|software|licen[cs]e|training|feeder|conveyor|beam|combiner|parts?|accessor\\w*|materials?|kits?|bracket|power|module|camera|spot)\\b)";
const PART_CJK = "(?!\\s*(?:用|上)?[的の]?\\s*(?:配件|附件|转轴|旋转|软件|材料|底座|冷水机|镜|管|滤|排烟|培训|授权|アクセサリー|ロータリー|ソフト|チラー|用))";
const HERE = new RegExp([
  String.raw`(\b(?:for|fits?|on|with|to|of|in|onto) )?(?:\b(?:this|that|the|your) (?:(\d{2,3})\s*-?\s*w(?:atts?)?\s+)?(?:machine|laser|engraver|cutter|unit)\b${PART_AFTER}(?!\s+of\b)`,
  String.raw`\b(?:this|that) (?:version|model|one)\b(?!\s+of\b)`,
  String.raw`\b(?:this|that|the) (\d{2,3})\s*-?\s*w(?:atts?)?\b(?!\s+(?:[\w-]+\s+){0,2}(?:tubes?|xrf|xt|cobra|hydra|vertigo|power|psu)\b)(?: (?:version|model|one)\b)?`,
  String.raw`(\b(?:this|that|it)(?=\s*(?:(?:be|been|being|get|gets|is|are|was|has|can|could|will|would|come|comes|ship|ships|cost|costs|qualify|qualifies|go|work|with|and|plus|along|together|including|over|monthly|today|now|if|when|while|once|as|but|without|on|by|at|from|for|before|after|then|also|too|please|right|in (?:monthly|installments?|payments?)|by the month|per month|using|through|via)\b|[,+&?!.]|$)))`,
  String.raw`(?:\b(?:machine|laser|engraver)(?=\s*(?:(?:and|with|plus)\b|[+&]))|(?<=(?:\b(?:and|plus|with)\s+|[+&]\s*))(?:machine|laser|engraver)\b${PART_AFTER})`,
  String.raw`(?:这[台款个])?(?:机器|激光机|雕刻机|整机|主机)${PART_CJK}|这[台款](?!机器|激光机|雕刻机)机?${PART_CJK}|这个(?=\s*(?:和|跟|与|及|加|配(?!件)|\+))|它(?!的)|(?:この)?(?:機械|マシン|機種|本体)${PART_CJK}`,
  String.raw`\b(?:la|esta|una) (?:máquina|láser)|\b(?:la|cette|une) machine\b|\b(?:die|diese[rn]?|eine) (?:maschine|laser)\b)`,
  String.raw`(\d{2,3})w\s*的?\s*(?:版本|版(?!本)|型号|机型|(?:这|那)?[款台个]|机器|激光机|バージョン|モデル)${PART_CJK}`,
].join("|"), "g");
const AND = /(?:\b(?:and|or|plus|y|et|und)|\bas well as|\b(?:along|together) with|[+&]|和|跟|与|及|加上?|、|と)\s*$/, AND_NEXT = /^\s*(?:(?:and|or|plus|with|as well as|along with|together with|y|et|und)\b|[+&,]|和|跟|与|及|加|、|，|と)/;
const partAt = (s) => Math.min(...[...PARTS.map(([re]) => re), OTHER_PART].map((re) => s.search(re)).filter((n) => n >= 0));
const ITS_PRICE = /\b(?:how much|(?:the|a|what's|what is) (?:(?:total|full|combined|all-in|current|sale|best|the) )*(?:price|cost|total))\s+$/;
/** Does "for the machine" (at i) say where a part goes? Yes when it opens the question or a part was said before it; "the price for the XRF
    with LightBurn" is about the machine itself. */
const goesTo = (s, i) => !s.slice(0, i).trim() || (partAt(s) < i && !ITS_PRICE.test(s.slice(0, i)));
const SERIES_NAME_ONE = new RegExp(SERIES_NAME.source);
/* One part, and "together": the other thing is the machine of the page. Not "two rotaries together". */
const TOGETHER = /^(?!.*(?:两|二|2)\s*(?:个|支|台|件)|.*\b(?:two|both|2)\b).*(?:一起|一并|一块儿?|连同|套装|together|\bbundled?\b|\bjunt[oa]s?\b|\bensemble\b|zusammen|一緒|セット)/;
/** Rule 1: the question with the page's machine written out by name wherever it is meant. */
function spelledOut(s, product) {
  const at = placeOf(product);
  if (!at || !(PRICE.test(s) || MONTHLY.test(s) || FINANCE.test(s) || PAYS.test(s) || SELLS.test(s)) || (COMPARES(s) && !ORDERS(s)) || RETURNS.test(s) || PLACED.test(s)) return s;
  const names = [...s.matchAll(SERIES_NAME)].map((m) => m.index);
  if (!soon(product.handle) && !goodsNamed(s) && !names.length) return s;
  const part = partAt(s);
  const named = s.replace(HERE, (all, prep, w1, w2, bare, w3, i) => {
    const w = w1 || w2 || w3, before = s.slice(0, i), rest = s.slice(i + all.length), joined = AND.test(before) && !/^(?:it|它)$/.test(all);
    if (names.length) {
      const first = i < names[0];
      if (!(first ? AND_NEXT.test(rest) : joined && !w2 && !w3)) return all; // "this Hydra 9", "the Hydra 9 with the 70W laser", "the Hydra 9, can I finance it"
      if (w3 && (!hasWatts(product, [w3]) || /的\s*$/.test(s.slice(i, names[0])))) return all; // "70W版和38W版的Hydra 9"
      if (w2 && (!/(?:version|model|one)$/.test(all) || !hasWatts(product, [w2]) || /\bof\b/.test(s.slice(i, names[0])))) return all; // "the 70W and 130W Cobra"
    }
    if (prep && !/^with /.test(prep) && goesTo(s, i)) return all; // "a rotary for this machine"
    if (prep && /^with /.test(prep) && /\b(?:works?|compatible|used?|goes?|comes?)\s+$/.test(before)) return all;
    if (bare && i > part && !joined && !/^\s*(?:with|if i add|adding)\b/.test(s)) return all; // "a rotary, can I finance it"
    if (/(?:适合|适配|适用于?|用于|装在|用在|兼容|配在?)\s*$/.test(before) || (/(?:[给为]|\b(?:para|pour|für))\s*$/.test(before) && !AND_NEXT.test(rest))) return all;
    const gen = /gen ?2/i.test(product.name) ? " gen2" : at[1] === "hydra" ? " gen1" : "";
    return `${prep || ""}${w ? `${w}w ` : ""}${at[1]}${w && !hasWatts(product, [w]) ? "" : `${at[2] ? ` ${at[2]}` : ""}${gen}`} `;
  });
  if (names.length || SERIES_NAME_ONE.test(named)) return named;
  const itself = `${at[1]}${at[2] ? ` ${at[2]}` : ""}${/gen ?2/i.test(product.name) ? " gen2" : at[1] === "hydra" ? " gen1" : ""}`;
  if (TOGETHER.test(s) && PARTS.filter(([re]) => re.test(s)).length === 1 && !wattsIn(toBuy(s)).length) return `${itself} plus ${s}`; // "带旋转轴一起买能分期吗？": with what, if not with this machine
  /* "a 70W version with a rotary", "70W + rotary", "la versión de 70W": in whatever words, a power this machine has, that no part has and that is not what a part goes on */
  const w = wattsIn(toBuy(s))[0];
  if (!w || !goodsNamed(s) || !hasWatts(product, [w]) || new RegExp(`(?:适合|适配|适用于?|用于|兼容|给)\\s*${w}w|${w}w\\s*的?\\s*(?:版本?|款|机器|型号)?\\s*(?:用|上)?的\\s*(?:配件|附件|转轴|旋转|软件|材料|底座|冷水机|镜|管)`).test(s)) return s;
  return s.replace(new RegExp(`(?<!\\d)${w}\\s*-?\\s*w(?:atts?)?\\b`), `${w}w ${at[1]}${at[2] ? ` ${at[2]}` : ""}${/gen ?2/i.test(product.name) ? " gen2" : at[1] === "hydra" ? " gen1" : ""} `);
}
/* "the Hydra 9 with the 70W laser", "in the 70W version": a version of that machine, no second thing. */
const AS_BUILT = /(?<=\b(?:xrf|xt|cobra|hydra|vertigo)(?:[\s-]*(?:\d{1,2}|pro|hybrid|gen(?:eration)?\s*\d|machine|laser))*\s+)(?:with|in) (?:a |an |the |its )?(\d{2,4})\s*-?\s*w(?:atts?)?\s+(?:(?:rf|co2|glass|metal)\s+)*(?:laser(?: tube| source)?|tube|version|option|source)\b(?!\s+(?:tube|rotary|air|software))/g;
/* What a price is asked for. An accessory, a material or a service that is named is what is asked about: "for my XRF" only
   says where it goes. With a machine named as well ("the XRF with LightBurn") both prices are given. */
const PRICE = /\b(?:price[sd]?|pricing|costs?|how expensive)\b|\bhow much(?: (?:is|are|was|for|would|money|do you (?:want|charge))\b|\s*[?.!]*$)/; // not "how much does it weigh"
/* What it costs to run, repair or make something is no price of ours: our team is asked. */
const NOT_OURS = /\bcosts? (?:me )?to (?!buy|purchase|get\b|order)\w+|\b(?:running|operating|maintenance|repair|electricity|power|material|ownership) costs?\b|\bcosts? of (?:running|operating|maint\w*|repair\w*|owning|ownership|electricity)\b/;
const PARTS = [
  [/lightburn|software|licen[cs]e/, (p) => p.handle === "lightburn-software-pro-license-key"], [/training|1-on-1|\bsessions?\b|\blessons?\b/, (p) => p.handle === "engineer-1-on-1-training-support"],
  [/piburn/, (p) => /piburn/.test(p.handle)], [/rotary|\bchuck\b/, (p) => p.category === "rotary"], [/chiller|cooling/, (p) => p.category === "cooling"],
  [/\bfilters?\b/, (p) => /replacement-filters/.test(p.handle)], [/filtrabox|\bfume|extractor/, (p) => /^filtrabox/.test(p.handle)], [/air assist/, (p) => p.category === "air"],
  [/feeder|conveyor/, (p) => /conveyor/.test(p.handle)], [/\briser|booster/, (p) => /riser/.test(p.handle)], [/beam expander/, (p) => /expander/.test(p.handle)], [/combiner/, (p) => /combiner/.test(p.handle)],
  [/magswitch|lens holder/, (p) => /magswitch/.test(p.handle)], [/\blens(es)?\b/, (p) => /focal-lens/.test(p.handle)], [/\bmirror|bracket/, (p) => /mirror-mounting/.test(p.handle)],
  [/(?<!lens )\btubes?\b|(?<![a-z\d])c-?1[0-9]0(?!\d|\s*(?:mm|cm|w\b))/, (p) => /laser-tube$/.test(p.handle)], [/leatherette/, (p) => p.category === "leatherette"], [/acrylic (?:sheet|pack|panel)s?/, (p) => p.category === "acrylic"],
];
/* Parts of a machine that are not sold by themselves: asked for their price, the machine's own is no answer. "The Cobra with a camera" is the machine. */
const NOT_LISTED_NAMED = String.raw`(?<!\b(?:with|has|have|having|includ\w+|dual|two)\s+(?:(?:a|an|the|its|laser)\s+){0,2})\b(?:(?:laser|cooling|cooler|chiller|rotary|chuck|exhaust|lens|mirror|tube|filter|air assist|riser|replacement|spare)\s+)*(?:(?:laser|cutting|engraving|print) heads?|nozzles?|lids?|doors?|(?:dust|lens|tube|chiller|rotary) covers?|gantry|(?:guide |linear )?rails?|(?:stepper |servo )?motors?|power suppl(?:y|ies)|psu|belts?|fans?|bearings?|pumps?|hoses?|cables?|sensors?|limit switch(?:es)?|fuses?|(?:main|mother|control(?:ler)?) ?boards?|controllers?|red dots?(?: pointers?)?|honeycombs?(?: (?:beds?|tables?))?|(?:the|a|replacement) (?:stand|camera|screen|touchscreen|keypad|key))\b`;
const NOT_LISTED = String.raw`${NOT_LISTED_NAMED}|\b(?:replacement|spare)\s+(?!(?:machine|laser|unit|policy)\b(?!\s+(?:head|power|tube|lens)))[a-z]`;
const NOT_LISTED_ABROAD = /激光头|切割头|喷嘴|电机|马达|导轨|皮带|风扇|风机|电源|主板|控制板|传感器|水泵|上盖|蜂窝(?:板|台)|备件|替换件|零件|モーター|ノズル|電源|部品|\bcabezal|\brepuestos?\b|\bmotores\b|\btête laser|\bmoteurs?\b|\bpièces? détachées?|\bnetzteil|\blaserkopf|\bersatzteile?/.source, NOT_SOLD = new RegExp(`${NOT_LISTED}|${NOT_LISTED_ABROAD}`);
const UNLISTED = new RegExp(`${NOT_LISTED_NAMED}|${NOT_LISTED_ABROAD}`, "g"); // taken out before the shop's own parts are looked for: a "cooling fan" is no chiller
const OTHER_PART = new RegExp(String.raw`accessor|attachment|\bparts?\b|add-?ons?\b|\bkits?\b|materials?\b|${NOT_SOLD.source}`);
const NAMED = String.raw`(?:xrf|xt|cobra|hydra|vertigo)\b(?:\s*(?:pro|hybrid|dual|rf|gen(?:eration)?\s*\d|\d{2,3}\s*-?\s*w(?:atts?)?|-?\d{1,2}(?!\s*w|\d))\b)*`;
const FOR_MACHINE = new RegExp(String.raw`\b(?:for|to fit|fits?|fitting|compatible with|works? with|on|to use with)\s+(?:(?:my|the|a|an|our|your|this|that|new|old)\s+)*(?:(?:\d{2,3}\s*-?\s*w(?:atts?)?\s+)?(?:onelaser\s+)?(?:${NAMED}|machine\b|laser\b(?!\s*tube))|\d{2,3}\s*-?\s*w(?:atts?)?\b(?!\s+(?:[\w-]+\s+){0,2}tubes?)(?:\s+(?:version|model|one)\b)?)`, "g");
/* "the Cobra 10 chiller": the chiller made for it. */
const ITS_PART = new RegExp(String.raw`(?:\d{2,3}\s*-?\s*w(?:atts?)?\s+)?\b${NAMED}(?:'s)?\s+(?=(?:(?:laser|co2|glass|rf|metal|replacement|spare)\s+)*(?:rotary|chuck|chiller|filters?|riser|lens|lenses|mirrors?|tubes?|c-?1[0-9]0|accessor\w*|parts?|software|training|feeder|conveyor|air assist|fume extractor)\b)`, "g");
const FIT_CJK = /(?:适合|适配|适用于?|用于|兼容)\s*(?:(?:这|那)[台款个])?\s*(?:\d{2,3}w)?\s*的?(?:版本?|款|机器|型号)?|\d{2,3}w\s*的?\s*(?:版本?|款|机器|型号)?\s*(?:用|上)?的\s*(?=配件|附件|转轴|旋转|软件|材料|底座|冷水机|镜)/g;
/* A part we don't sell by itself, named with a machine: "the Cobra 10 laser head", "Cobra 10 的激光头", "cabezal de la Cobra 10". The machine only says
   which part is meant, in every language, unless the two are joined ("the Cobra 10 and a laser head"). */
const JOINED = /\b(?:and|plus|with|or|y|et|und|con|avec|mit)\b|[+&,;，、]|和|跟|与|及|加|と/;
const NAMED_ONE = new RegExp(NAMED, "g");
const ofUnlisted = (s) => {
  const part = [...s.matchAll(UNLISTED)][0];
  return part ? s.replace(NAMED_ONE, (m, i) => (JOINED.test(i < part.index ? s.slice(i + m.length, part.index) : s.slice(part.index + part[0].length, i)) ? m : " ")) : s;
};
/** Rule 2: the question without the machines that only say where a part goes. What is left is what would be bought. */
const toBuy = (s) => ofUnlisted(s).replace(FOR_MACHINE, (m, i, all) => (/^for|^on/.test(m) && !goesTo(all, i) ? m : " ")).replace(ITS_PART, " ").replace(TUBE_WATTS, " ").replace(FIT_CJK, " ");
/* The machine as the accessories' own list knows it (fits, src/data/site.js). */
const fitKeys = (p, setup) => (p.series === "cobra" ? ["cobra"] : p.series === "vertigo" ? ["vertigo"] : /hydra/.test(p.handle) ? (p.series === "legacy" ? ["hg1"] : /hydra-7/.test(p.handle) ? ["hg2rf"] : setup || ["hg2rf", "hg2hy"]) : ["x"]);
/* The Hydra 9, 13 and 16 Gen2 come as Pro (RF tube only) or Hybrid (RF and glass tube): the one that was said, else null (both). */
const setupOf = (s) => {
  const rf = /(?<!lightburn |software )\bpro\b(?! licen| key)|\brf[\s-]only\b|(?<!\d)70\s*-?\s*w(?:atts?)?\b/.test(s), hybrid = /\bhybrid\b|\bdual\b|(?<!\d)(?:38|100|130|150)\s*-?\s*w(?:atts?)?\b/.test(s);
  return rf === hybrid ? null : [rf ? "hg2rf" : "hg2hy"];
};
const goesWith = (part, machine, setup) => part.kind === "material" || part.category === "fume" || (!!fits[part.handle]?.some((k) => fitKeys(machine, setup).includes(k)) && !(part.handle === "co2-rf-metal-laser-tube" && machine.series !== "xrf")); // the X Series' XT has a glass tube
/* "the Cobra with the 100W tube", "does it have a glass tube" are a machine; "a laser that engraves tubes" is work: no spare tube is meant. "Do you have a 150W tube?" asks our shop. */
const TUBE_IN = String.raw`(?:(?:a|an|the|its)\s+)?(?:(?:\d+\s*-?\s*w(?:atts?)?|co2|glass|rf|metal|laser|dc)\s+)*tubes?\b`;
const NO_SPARE = new RegExp(String.raw`\bwith\s+${TUBE_IN}|(?<=\b(?:it|this|that|which|these|those|they|one|ones|machines?|lasers?|engravers?|cutters?|versions?|models?|${NAMED})\s+)(?:has|have|having)\s+${TUBE_IN}|\b(?:cut|engrav|mark|etch)\w*\s+(?:\w+\s+){0,3}tubes?\b`, "g");
/* Sold out right now: said, and no price is given for it. Machines are never called that here: their pages say what is offered. */
const OUT = "{name} is out of stock right now. Our team can tell you when it's back.";
const inStock = (p) => p.variants.filter((v) => v.available !== false);
const outReply = (name) => ({ text: tx(OUT, { name }), links: withChat([[tx("Call {phone}", { phone }), `tel:${contact.tel}`], ["Contact us", "/pages/contact-us"]]), src: ["Product page"], next: ["Which accessories fit?", "Talk to a person"] });
const NO_FIT = "I can't confirm one that fits the {name}. Our team can check for you.";
const TUBE_WORDS = "(?:(?:co2|glass|rf|metal|laser|dc|replacement|spare|extra|backup|new)\\s+)*", TUBE_WATTS = new RegExp(`\\d{2,4}\\s*-?\\s*w(?:atts?)?\\s+${TUBE_WORDS}tubes?\\b|\\d{2,4}\\s*w\\s*的?(?:co2|rf)?(?:备用|替换|激光|射频|玻璃|金属)*(?:管|チューブ)|\\btubes?\\s*(?:,|\\(|of|with|at|in)?\\s*\\d{2,4}\\s*-?\\s*w(?:atts?)?\\b`, "g"), NOT_YET = "It's coming soon and can't be ordered yet.";
const ASK_VERSION = "{name}: our team can tell you when it's available again."; // no price for what can't be bought (gpt-review 12-22, blocked)
/** The price of the version a question names by its power ("the 70W"), said in a sentence; null when it names none, or not one. */
function versionPrice(p, s) {
  const said = wattsIn(s), v = p.variants.length > 1 && said.length === 1 ? p.variants.filter((x) => new RegExp(`(?<!\\d)${said[0]} ?W\\b`).test(x.title)) : [];
  return v.length === 1 ? tx("{name} is {price}.", { name: `${short(p)} ${said[0]}W`, price: money(v[0].price) }) : null;
}
/** The same for the powers said with one machine: one line for each version, "38W and 70W" two of them; [] when a power names none, or not one. */
function versionPrices(p, ws = []) {
  const by = new Map();
  for (const w of ws) {
    const v = p.variants.filter((x) => new RegExp(`(?<!\\d)${w} ?W\\b`).test(x.title));
    if (p.variants.length < 2 || v.length !== 1) return [];
    by.set(v[0], [...(by.get(v[0]) || []), `${w}W`]);
  }
  return [...by].map(([v, said]) => { const name = `${short(p)} ${said.join(" + ")}`; return v.available === false && !soon(p.handle) ? tx(ASK_VERSION, { name }) : tx("{name} is {price}.", { name, price: money(v.price) }); });
}
/** What comes before the cards of several things: each machine not for sale yet with its price and that it can't be ordered, then
    the price of each version that was named by its power; the cards only say "From …" (gpt-review 12-22, blocked). */
const saidPrices = (list) => {
  const each = list.filter((x) => x.h).map((x) => [byHandle[x.h], versionPrices(byHandle[x.h], x.ws)]), wait = each.filter(([p]) => soon(p.handle));
  return [...wait.flatMap(([p, own]) => [...(own.length ? own : [tx(p.priceVaries ? "{name} is from {price}." : "{name} is {price}.", { name: short(p), price: money(p.price) })]), NOT_YET]), ...each.filter((x) => !wait.includes(x)).flatMap((x) => x[1])];
};
/* A spare glass tube named by its model or its power ("C150", "a 150W tube"): that one's price, whatever machine's page it is
   asked on, and that it is not that machine's (gpt-review 12-22, blocked: C100's price was given for it). null: none was named. */
const NO_SUCH_PART = "We don't list that part on its own. Our team can check for you.";
const NOT_MADE_FOR = "It isn't made for the {name}.", NO_SUCH_TUBE = "We don't list that spare tube. Our team can check for you.";
const TUBE_NOUN = /(?<!lens )\btubes?\b|(?:激光|射频|玻璃|金属|备用|替换)管|チューブ|レーザー管/;
const TUBE_CODE = /(?<![a-z\d])c-?(1[0-9]0)(?!\d|\s*(?:mm|cm|w\b))/;
/** The spare tubes a question names. Only the words that stand together with "tube" (or a model's code) count, so "a 100W RF tube for engraving glass" is
    an RF tube. Each tube is { w: power, code, kinds }; `loose` holds the powers that stand somewhere else in the question. */
const TUBE_TOKEN = /(?<code>(?<![a-z\d])c-?1[0-9]0(?!\d|\s*(?:mm|cm|w\b)))|(?<w>(?<![\d.,])\d{2,4}\s*-?\s*w(?:atts?)?(?![a-z]))|(?<noun>(?<!lens )\btubes?\b|管|チューブ|\btubos?\b|röhren?\b)|(?<glass>\bglass\b|玻璃|ガラス|\bvidrio\b|\bverre\b|glas)|(?<metal>\brf\b|\bmetal\b|射频|金属)|(?<filler>\b(?:co2|laser|dc|replacement|spare|extra|backup|new|each|one|both|single|a|an|the|your|of|in|at|de|del|con|en|y|et|und|and|or|plus|also)\b|备用|替换|激光|レーザー|的|和|与|跟|以及|或|と|[,&+/()、，:：-])|(?<space>\s+)|(?<other>[^\s])/g;
function tubesSaid(s) {
  const text = s.replace(NO_SPARE, " # ").replace(FOR_MACHINE, " # ").replace(NAMED_ONE, " # "), runs = [[]];
  for (const m of text.matchAll(TUBE_TOKEN)) { const [k, v] = Object.entries(m.groups).find((x) => x[1] != null); if (k === "other") { if (runs.at(-1).length) runs.push([]); } else if (k !== "space") runs.at(-1).push([k, v]); }
  const out = [], loose = [];
  for (const run of runs) {
    if (!run.some(([k]) => k === "noun" || k === "code")) { loose.push(...run.filter(([k]) => k === "w").map(([, v]) => /\d+/.exec(v)[0])); continue; }
    let part = []; const parts = [part]; // up to and with each "tube": "a 38W RF tube | and a 150W glass tube"; what comes after the last one goes with it
    for (const x of run) { if (x[0] === "noun" && part.length && part.at(-1)[0] === "noun") continue; part.push(x); if (x[0] === "noun" && run.slice(run.indexOf(x) + 1).some(([k]) => k === "noun")) parts.push(part = []); }
    for (const each of parts) {
      const kinds = [...new Set(each.map(([k]) => k).filter((k) => k === "glass" || k === "metal"))], powers = each.filter(([k]) => k === "w" || k === "code").map(([k, v]) => ({ w: /\d+/.exec(k === "code" ? v.slice(1) : v)[0], code: k === "code", kinds }));
      out.push(...(powers.length ? powers : [{ w: null, code: false, kinds }]));
    }
  }
  const named = out.some((x) => x.w || x.kinds.length) ? out.filter((x) => x.w || x.kinds.length) : out; // "laser tube" by itself adds nothing to a tube that was named
  return { list: named.filter((x, i) => named.findIndex((y) => y.w === x.w && y.kinds.join() === x.kinds.join()) === i), loose };
}
/** null: no spare tube was named by its power or model: the usual way. Otherwise what is said about them. One rule: a price is given for exactly the tube that
    was named; when the words leave a doubt (two powers and two kinds in one breath, a power said apart, one of them not listed) every spare tube of
    those kinds is listed under its own name, and our team confirms. A tube the page has no data for is never replaced by another one. */
const UNLISTED_NAMED = (s) => new RegExp(UNLISTED.source).test(s);
const TUBE_CHECK = "Not sure which tube fits? Our team can confirm.";
function tubeAsked(s, own) {
  const glass = byHandle["co2-glass-laser-tube"], metal = byHandle["co2-rf-metal-laser-tube"], { list: said, loose } = tubesSaid(s);
  if (!said.length || !(said.some((x) => x.w) || (loose.length && wattsIn(toBuy(s)).length))) return null;
  const find = ({ w, code, kinds }) => {
    if (kinds.length > 1 || !w) return null;
    const v = kinds[0] !== "metal" && glass?.variants.find((x) => /^C(\d+)/.exec(x.title)?.[1] === w);
    return v ? { p: glass, v } : w === "38" && !code && kinds[0] !== "glass" && metal ? { p: metal, v: null } : null;
  };
  const got = said.map(find);
  if (said.length === 1 && !got[0] && said[0].w && said[0].kinds.length < 2) return { none: true, lines: [NO_SUCH_TUBE], shown: [] };
  const sure = got.every(Boolean) && !loose.length, kinds = new Set(said.flatMap((x) => (x.kinds.length ? x.kinds : ["glass", "metal"])));
  const every = [...(kinds.has("metal") && metal ? [{ p: metal, v: null }] : []), ...(kinds.has("glass") && glass ? glass.variants.map((v) => ({ p: glass, v })) : [])];
  const list = sure ? got : every, missing = said.some((x, i) => x.w && !got[i] && x.kinds.length < 2) || (!glass && kinds.has("glass")) || (!metal && kinds.has("metal")) || loose.some((w) => !find({ w, code: false, kinds: kinds.size === 1 ? [...kinds] : [] }));
  if (!list.length) return { none: true, lines: [NO_SUCH_TUBE], shown: [] };
  const fitsIt = (x, m) => (x.v ? new RegExp(`^hydra\\s*${/Hydra (\d+)/.exec(x.v.title)?.[1]}\\b`, "i").test(short(m)) : goesWith(x.p, m, null)), other = own.filter((m) => !list.some((x) => fitsIt(x, m)));
  const line = ({ p, v }) => { const name = v ? `CO2 Glass Laser Tube ${v.title}` : short(p); return (v || p).available === false ? tx(OUT, { name }) : tx(!v && p.priceVaries ? "{name} is from {price}." : "{name} is {price}.", { name, price: money((v || p).price) }); };
  return { lines: [...list.map(line), missing && NO_SUCH_TUBE, ...(sure ? other.map((m) => tx(list.every((x) => x.v) ? NOT_MADE_FOR : NO_FIT, { name: short(m) })) : [!missing && TUBE_CHECK])].filter(Boolean), shown: [...new Set(list.map((x) => x.p))] };
}
function partPrice(s, product) {
  const unlisted = NOT_SOLD.test(s), said = s.replace(NO_SPARE, " ").replace(UNLISTED, " "), found = PARTS.filter(([re]) => re.test(said)), other = OTHER_PART.test(s), setup = setupOf(s);
  if (!found.length && !other && !TUBE_CODE.test(s)) return null;
  const call = withChat([["Shop accessories", store("/collections/accessories")], [tx("Call {phone}", { phone }), `tel:${contact.tel}`]]), next = ["Which accessories fit?", "Talk to a person"];
  const alone = toBuy(s), asked = machinesIn(alone, product?.kind === "machine" ? product : null), named = machinesIn(s, null);
  const none = [...named, ...asked].find((x) => x.none);
  const own = named.length ? named.filter((x) => x.h).map((x) => byHandle[x.h]) : product?.kind === "machine" ? [product] : []; // what it has to fit
  /* Each thing is answered by itself: a tube named by its power or model by tubeAsked(), a part we don't list by its own sentence; the cards hold the rest. */
  const spare = tubeAsked(s, own), kinds = spare ? found.filter(([re]) => !re.test("laser tube")) : found, lines = [...(spare?.lines || []), unlisted && UNLISTED_NAMED(s) && NO_SUCH_PART].filter(Boolean);
  if (lines.length && !kinds.length && !asked.some((x) => x.h || x.none)) return { text: spare?.none && own.length ? tx(NO_FIT, { name: short(own[0]) }) : lines, links: spare?.none || !spare ? call : withChat([[tx("Call {phone}", { phone }), `tel:${contact.tel}`]]), src: spare?.shown.length ? ["Today's prices", "Product compatibility notes"] : [], next };
  const tube = /\bglass(?: laser)? tube/.test(said) ? /glass/ : /\b(?:rf|metal)(?: laser| metal)? tube/.test(said) ? /metal/ : null; // which of the two tubes
  const all = products.filter((p) => p.kind !== "machine" && kinds.some(([, is]) => is(p)) && !(tube && /laser-tube$/.test(p.handle) && !tube.test(p.handle))), parts = own.length ? all.filter((p) => own.some((m) => goesWith(p, m, setup))) : all;
  if (none) { const a = unknownModel(none); return { ...a, text: [...lines, ...a.text], cards: all.filter((p) => !fits[p.handle] || fits[p.handle].length === MACHINE_FITS.length) }; } // only what fits every machine
  if (all.length && !parts.length && !lines.length) return { text: tx(NO_FIT, { name: `${short(own[0])}${setup && fitKeys(own[0], setup) === setup ? (setup[0] === "hg2rf" ? " Pro" : " Hybrid") : ""}` }), links: call, src: ["Product compatibility notes"], next };
  const cards = [...asked.filter((x) => x.h).map((x) => byHandle[x.h]), ...parts.filter((p) => p.available !== false && inStock(p).length)];
  if (!cards.length && parts.length && !lines.length) return outReply(parts.length === 1 ? short(parts[0]) : parts.map(short).join(", "));
  if (!cards.length && lines.length) return { text: [...lines, all.length && !parts.length && tx(NO_FIT, { name: short(own[0]) }), ...(all.length && parts.length ? parts.map((p) => tx(OUT, { name: short(p) })) : [])].filter(Boolean), links: call, src: [], next };
  if (!cards.length && !kinds.length && unlisted) return { text: NO_SUCH_PART, links: call, src: [], next };
  if (!cards.length) return { text: "Each accessory shows its price on its own page. Not sure which one fits? Our team can help.", links: call, src: [], next };
  if (cards.length > 1 || lines.length) { // "the 70W XRF Gen2 with a riser base": the machine's card says "From …", so the power that was named gets its own price
    const only = asked.length === 1 && asked[0].h && !asked[0].ws.length ? [{ ...asked[0], ws: wattsIn(alone) }] : asked;
    return { text: [...saidPrices(only), ...lines, "Here are today's prices:"], cards: [...new Set(cards)].slice(0, 8), src: ["Today's prices"], next };
  }
  const p = cards[0], titles = own.flatMap((m) => fitKeys(m, setup).flatMap((k) => VERSION_FOR[p.handle]?.[k] || []));
  const sizes = own.map((m) => /^hydra\s*(\d+)/i.exec(short(m))?.[1]).filter(Boolean); // the glass tubes are named after the size: "C100 (For Hydra 9 …)"
  const theirs = p.variants.filter((v) => titles.includes(v.title) || (/laser-tube$/.test(p.handle) && sizes.some((n) => new RegExp(`Hydra ${n}\\b`).test(v.title)))), made = theirs.filter((v) => v.available !== false);
  if (theirs.length && !made.length) return outReply(theirs.length === 1 ? theirs[0].title : short(p)); // the version for this machine; another machine's price is no answer
  if (!made.length || theirs.length === p.variants.length) return productReply("price", p);
  const low = Math.min(...made.map((v) => v.price)); // sold in versions: the ones made for this machine, with their own price
  return { text: tx(made.length > 1 ? "{name} is from {price}." : "{name} is {price}.", { name: short(p), price: money(low) }), options: made.map((v) => [v.title, v.price, v.compareAt]), src: ["Today's prices", "Product compatibility notes"], next };
}
/** Machines side by side, exactly the ones that were named. */
const sideBySide = (list) => ({ text: "Here is how they compare:", table: table(list), links: [["Compare every spec", "/compare"]], src: ["Product specs", "Today's prices"], next: ["Which laser fits me?", "What do owners say?"] });
const NOT_HERE = "I don't have the {name} in this chat, so I won't guess its price or specs.";
const unknownModel = (x) => ({
  text: [tx(NOT_HERE, { name: x.none }), x.page && soon(x.page) && NOT_YET, x.page ? "Its product page has both." : "Our team can help."].filter(Boolean),
  links: withChat([...(x.page ? [[x.none, store(`/products/${x.page}`)]] : []), ["Book a free call", "/pages/sales-consultation"], [tx("Call {phone}", { phone }), `tel:${contact.tel}`]]), src: [], next: ["Show me laser machines", "Talk to a person"],
});
/* "Cobra or Hydra", "this or the XRF" compare machines; "wood or acrylic" does not. */
const OR_MACHINE = /(?:xrf|xt|cobra|hydra|vertigo)[^,?.]{0,12} or (?:the |a |an )?(?:this|that|it|mine|one)\b|\b(?:this|that|it|mine|one|machine) or (?:the |a |an )?(?:xrf|xt|cobra|hydra|vertigo)/;
const THAN = /\b(?:better|worse|faster|slower|stronger|cheaper|bigger|larger|smaller|different) (?:than|from)\b/;
const COMPARES = (s) => has(s, [" vs", "versus", "compare", "difference"]) || THAN.test(s) || OR_MACHINE.test(s) || (/ or /.test(s) && new Set((s.match(SERIES_NAME) || [])).size > 1);
/** The one machine the question is about when it is not the one on the page: it answers for itself, wherever it is asked. */
function otherMachine(s, product) {
  const named = machinesIn(s, product);
  if (named.length !== 1 || COMPARES(s)) return null;
  const [{ h, exact }] = named, m = byHandle[h];
  if (!m || m === product) return null;
  return exact || (/\b(can|could|does|do|will|is|are|need|warranty)\b/.test(s) && !has(s, ["how much", "price", "cost"])) ? m : null; // "How much is the Hydra?" is answered by the whole series
}
/* Pages the store has and the preview has not: there they open on the store's site. */
const store = (path) => (SHOP ? path : `https://www.1laser.com${path}`);
const account = ["Sign in to your account", store("/account")], write = ["Contact us", "/pages/contact-us"];
/* Returns, shipping and warranty of the machines and parts, the one that was asked about first. */
function termsReply(s) {
  return { text: ((x) => (has(s, ["ship", "deliver"]) || SHIP_COST(s) ? [x[2], x[1], x[0]] : RETURNS.test(s) ? [x[1], x[0], x[2]] : x))([faq("What warranty"), faq("Can I return"), SHIPPING]), links: [["Read the warranty policy", "https://www.1laser.com/pages/warranty-policy"]], src: ["OneLaser warranty and return policy"], next: ["What do owners say?", "Talk to a person"] };
}
/* The same questions about something that is final sale. */
const SOFT_FINAL = "Software and services are final sale.";
const NOT_SHIPPED = "Software and services aren't shipped. Our team can tell you how you'll get yours.";
const finalReply = (s) => ({
  text: RETURNS.test(s) ? FINAL_NOTE : has(s, ["ship", "deliver"]) ? [NOT_SHIPPED, SOFT_FINAL] : SOFT_FINAL,
  links: [["Refund Policy", "https://www.1laser.com/policies/refund-policy"], write], src: ["OneLaser warranty and return policy"], next: ["What do owners say?", "Talk to a person"],
});
const letters = (x) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
/* A machine that is not for sale yet (COMING_SOON): whoever asks its price, how to pay, buy or when it comes hears the price and
   that it cannot be ordered yet; no ship date, no payment plan. Asked before every other rule, so none of them offers a lease.
   Not for a question about an order that exists, returns, warranty, freight rates, a part, or another machine. */
const SELLS = /\b(?:buy|buying|purchase|order|ordering|pre-?order|in stock|available|availability|release[sd]?|launch(?:es|ed)?|checkout|cart|sales?|deals?|discounts?|offers?|promos?|promotions?|coupons?|coming)\b|\bwhen\b.{0,40}\b(?:ship|deliver|out|get)|买|购|下单|订购|预订|开售|上市|发售|(?:什么时候|几时|何时).{0,12}(?:卖|发货|出货|到货|有货)|comprar|cuándo.{0,40}(?:venta|disponible|lanz|env[ií]|lleg)|achet|quand.{0,40}(?:vente|disponib|sort|livr|expéd)|kauf|wann.{0,40}(?:verfügbar|erhältlich|erschein|liefer|kommt)|買|購入|発売|いつ.{0,12}(?:出|届|発送|販売)/;
const PAYS = /\b(?:leas(?:e|es|ing)|clickleas\w*|affirm|klarna|shop pay|loans?|afford|credit|pay|paying|down payment)\b/;
/* An order that exists ("where is my order", "I ordered one"), not one about to be placed ("can I place an order"). */
const PLACED = /\b(?:my|our|existing|previous|past) (?:existing |previous |past |recent )?(?:order|package|shipment|purchase)\b(?! (?:button|now))|\border (?:status|number|history)\b|\bstatus of\b|\btrack|\b(?:i|we)(?:'ve| have)?(?: already| just)? (?:ordered|bought|purchased|placed)\b|订单|注文(?:状況|番号|した)|mi pedido|ma commande|meine bestellung/;
/* "When can I reach a human?" is for our team, whatever else is in it. */
const PEOPLE = /\b(?:real|live|actual) person\b|\b(?:get|reach|find|give me|connect me (?:to|with)|put me through to) (?:hold of )?(?:a |an |some ?)(?:person|one|body|expert|specialist)\b|\bsome(?:one|body) (?:(?:who |that )?can |to |from (?:your|the) team )?(?:help|call|assist|contact|talk|speak)\b|\b(?:human|agents?|reps?|representatives?|customer (?:service|support)|in touch|call ?backs?|reach out|connect me|patch me|transfer me|(?:with|from|by|have) (?:some|any)(?:one|body)|(?:some|any)(?:one|body) (?:i|we) (?:can|could)|(?:is|are) there (?:some|any)(?:one|body)|support team|sales team|contact|(?:talk|speak|chat) (?:to|with)|call (?:you|us|me)|phone number)\b|人工|客服|真人|联系/;
/* What an answer that sells sounds like. Whatever way the question was put, it is never given for a machine not for sale yet. */
const NAMED_SOON = "{name} is coming soon and can't be ordered yet.";
const OFFERS = /installment|\bloans?\b|\b(?:click)?leas(?:e|es|ing)\b|affirm|(?<!final )\bsale\b|\bsavings?\b|you save|black friday/i;
const soonReply = (p, s, product) => {
  // beside another machine only the power said with this one counts: "the XRF Gen2 and a 70W Hydra 9" (gpt-review 12-22, blocked)
  const bought = toBuy(s), named = machinesIn(bought, product), mine = named.find((x) => (x.h || x.page) === p.handle);
  const one = versionPrice(p, named.length > 1 || mine?.ws.length ? (mine?.ws || []).map((w) => `${w}w`).join(" ") : bought), price = one || tx(p.priceVaries ? "{name} is from {price}." : "{name} is {price}.", { name: short(p), price: money(p.price) });
  const each = mine?.ws.length > 1 ? versionPrices(p, mine.ws) : [];
  return { text: [...(each.length ? each : [price]), NOT_YET], options: !one && !each.length && p.variants.length > 1 ? p.variants.map((x) => [x.title, x.price, x.compareAt]) : null,
    links: withChat([["Book a free call", "/pages/sales-consultation"], [tx("Call {phone}", { phone }), `tel:${contact.tel}`]]), src: ["Product page"],
    next: [...(p.handle === product?.handle ? ["Key specs"] : []), "Talk to a person"] }; // asked on another page, "Key specs" would show that page's machine
};
/** The machine not for sale yet a question is about: the one it names, or the one on the page; null when it is about something else. */
function soonMachine(s, product) {
  if ([TERMS, RETURNS, CANCEL, PLACED, OWED, SAMPLE, VISIT, NOT_OURS, SOFT, OTHER_PART, PEOPLE, /warrant|guarant|refurb/].some((re) => re.test(s)) || SHIP_COST(s) || COMPARES(s)) return null;
  if (PARTS.some(([re]) => re.test(s.replace(NO_SPARE, " ")))) return null;
  const named = machinesIn(s, product).map((x) => x.h || x.page), p = named.length ? named.every((h) => h === named[0]) && (named[0] === product?.handle ? product : byHandle[named[0]]) : product;
  return p && soon(p.handle) ? p : null;
}
const SAFETY = [ASK_FIRST, HARD_NOTE, BARE_NOTE, PVC_NOTE];
const goodsNamed = (s) => SOFT.test(s) || OTHER_PART.test(s) || PARTS.some(([re]) => re.test(s.replace(NO_SPARE, " ")));
const shows = (a, p) => [...(a?.table?.cols || []), ...(a?.cards || []).map((c) => c.handle || c)].includes(p.handle); // it is in the answer itself: "what you can order today" would be wrong over it
const ORDERS = (s) => [MONTHLY, FINANCE, PAYS, SELLS].some((re) => re.test(s));
const wantsToBuy = (s) => [PRICE, MONTHLY, FINANCE, PAYS, SELLS].some((re) => re.test(s)) && ![TERMS, RETURNS, CANCEL, PLACED, OWED, SAMPLE, VISIT, NOT_OURS, PEOPLE, /refurb/].some((re) => re.test(s)) && !SHIP_COST(s) && (!COMPARES(s) || ORDERS(s));
function usualReply(s, product) {
  const waits = soonMachine(s, product);
  const said = anyReply(s, product), lines = [].concat(said?.text);
  if (lines.some((x) => SAFETY.includes(x))) return said; // what a material does under a laser comes before any price
  if (!waits) { // machines and parts together, two machines: whatever the answer is, it says first which of them can't be ordered
    const early = (OFFERS.test(plain(said?.text)) || wantsToBuy(s)) && !lines.includes(NOT_YET) && machinesIn(toBuy(s), product).map((x) => byHandle[x.h || x.page]).find((p) => p && soon(p.handle));
    /* On its own page, with a part that comes with something ("Is financing available with a rotary?"): with what, if not with this machine (gpt-review 12-23, blocked). */
    if (!early && product && soon(product.handle) && !SERIES_NAME_ONE.test(s) && /\b(?:with|plus|including|adding|add)\s+(?:[\w-]+\s+){0,3}$/.test(s.slice(0, Math.min(partAt(s), s.length))) && OFFERS.test(plain(said?.text)) && !lines.includes(NOT_YET)) return { ...said, text: [tx(NAMED_SOON, { name: short(product) }), ...lines] };
    return early ? { ...said, text: [...soonReply(early, s, product).text, said?.text?.tpl !== NO_FIT && !shows(said, early) && FOR_REST, ...lines] } : said; // then whom the rest of the answer is for
  }
  if (PRICE.test(s) || MONTHLY.test(s) || SELLS.test(s) || PAYS.test(s)) return soonReply(waits, s, product);
  return OFFERS.test(plain(said.text)) ? soonReply(waits, s, product) : said;
}
const personReply = () => ({ src: ["OneLaser contact details"], next: ["Shipping and returns", "Can I pay monthly?"], text: liveChatOn() ? tx("Happy to help. Chat with our team right here, call {phone}, or pick a time for a free 30-minute call. No obligation to buy.", { phone }) : tx("Happy to help. Call {phone} to talk to someone now, or pick a time for a free 30-minute call with our team. No obligation to buy.", { phone }), links: withChat([["Book a free call", "/pages/sales-consultation"], [tx("Call {phone}", { phone }), `tel:${contact.tel}`]]) });
const supportReply = () => ({ text: faq("How does support"), links: withChat([["Contact support", TICKET], [tx("Call {phone}", { phone }), `tel:${contact.tel}`]]) });
/* The Cobra Galvo is a fiber laser: asked by its name, or on its page, it is never answered with what holds for the CO₂ machines. The chat says what
   galvo.js holds, to exactly the questions listed there (in English and in the visitor's language), its price and when it can be ordered; anything else
   goes to our team. NOT_GALVO: the question is not about this machine (an order, a person, LightBurn, another machine): the usual way. null: no Galvo in it. */
const NOT_GALVO = Symbol(), EVERY_GALVO = new RegExp(GALVO_NAMED.source, "g");
const bareWords = (x) => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const WARRANTY = /warrant|garant|质保|保修|保証/, SENDS = /\bship(?!s? with\b|ped with\b|ping with\b)|deliver|freight|arriv|发货|运费|到货|送料|発送|envío|enviar|livr|liefer|versand/;
const TO_ORDER = /注文でき|いつ.{0,8}注文|予約|\bpedir(?:la|lo)?\b|commander|bestellen/;
const POINTS = /\b(?:it|its|this|these|than)\b|这|它|この|これ|\b(?:esta|este|cette|ce|celle-ci|diese[rs]?)\b/; // "Is it better than the Cobra 10?" is about this machine too
function galvoReply(s, page) {
  const here = page === GALVO, named = GALVO_NAMED.exec(s), p = byHandle[GALVO];
  if (!named && !here) return null;
  const call = withChat([["Book a free call", "/pages/sales-consultation"], [tx("Call {phone}", { phone }), `tel:${contact.tel}`]]);
  const say1 = (text, more = {}) => ({ text, links: [...(!here && p ? [["View details", `/products/${GALVO}`]] : []), ...call], src: ["Product page"], next: here ? GALVO_CHIPS.filter((q) => !text.includes(GALVO_QUESTIONS.find((x) => x.q === q)?.a[0])).slice(0, 3).concat("Talk to a person") : ["Which laser fits me?", "Talk to a person"], ...more });
  if (PLASTIC.test(s)) return say1([ASK_FIRST]);
  if (PEOPLE.test(s) || HELLO.test(s) || THANKS.test(s) || START.test(s)) return NOT_GALVO;
  const its = s.replace(/\b(?:the |a )?(?:cobra[\s-]+)?galvo\b/g, "it"), same = (q) => [q, say(q)].some((x) => [s, its].some((y) => bareWords(y) === bareWords(tidy(normalize(x)))));
  const other = SERIES_NAME_ONE.test(s.replace(EVERY_GALVO, " ").replace(/\bcobra\b(?![\s-]*\d)/g, " ")); // "the Cobra" on its own page is this one
  if (!here && !p && !PLACED.test(s)) return { text: [tx(NOT_HERE, { name: /galvo/.test(named[0]) ? "Cobra Galvo" : named[0].toUpperCase() }), "Our team can help."], links: call, src: [], next: ["Which laser fits me?", "Talk to a person"] };
  const known = GALVO_QUESTIONS.find((x) => same(x.q) || [s, its].some((y) => x.also?.test(y.replace(/[^\w\s]/g, "").replace(/\s+/g, " ").trim())));
  if (known) return say1(known.a);
  if (WARRANTY.test(s)) return say1([GALVO_REST]);
  if (PLACED.test(s) || OWED.test(s) || (CANCEL.test(s) && /order|订单|注文|pedido|commande|bestell/.test(s))) return NOT_GALVO;
  const buys = same(GALVO_ORDER) || [PRICE, MONTHLY, FINANCE, PAYS, SELLS, TO_ORDER].some((re) => re.test(s)), sends = SENDS.test(s) || SHIP_COST(s);
  if (!named && !POINTS.test(s) && (other || (buys && /lightburn|piburn|filtrabox|makerdepot|training|1-on-1/.test(s) && !/includ|come with|comes with|包含|包括|付属|inclu|enthalten|dabei/.test(s)))) return NOT_GALVO;
  if (RETURNS.test(s)) return say1([GALVO_REST], { links: [["Refund Policy", "https://www.1laser.com/policies/refund-policy"], ...call] });
  if (other || (!buys && !sends) || (goodsNamed(s.replace(EVERY_GALVO, " ")) || NOT_OURS.test(s))) return say1([GALVO_REST]);
  if (!p) return say1([GALVO_SALE]);
  if (sends && !soon(GALVO)) return say1([GALVO_REST]);
  // its price: of the version that was named, each by its own stock; a version without a price or out of stock gets none
  const open = (v) => v.available !== false && v.price > 0, code = (v) => (/\b[fm]\d0\b/i.exec(v.title) || [""])[0], asked = p.variants.filter((v) => code(v) && new RegExp(`\\b${code(v)}\\b`, "i").test(s));
  const waits = soon(GALVO), line = (name, price, tpl = "{name} is {price}.") => tx(tpl, { name, price: money(price) }), has1 = p.variants.filter((v) => v.price > 0 && (waits || open(v)));
  const lines = asked.length ? asked.map((v) => (has1.includes(v) ? line(`${short(p)} ${code(v)}`, v.price) : waits ? null : tx(ASK_VERSION, { name: `${short(p)} ${code(v)}` }))).filter(Boolean)
    : has1.length ? [line(short(p), Math.min(...has1.map((v) => v.price)), new Set(has1.map((v) => v.price)).size > 1 ? "{name} is from {price}." : undefined)] : waits ? [] : [tx(ASK_VERSION, { name: short(p) })];
  return say1([...lines, waits && (lines.length ? NOT_YET : GALVO_SALE)].filter(Boolean), { options: !asked.length && has1.length > 1 ? has1.map((v) => [v.title, v.price, v.compareAt]) : null });
}
/* These buttons answer for the machine of the page: not under an answer about another one (gpt-review 12-22, blocked). */
const OF_THE_PAGE = ["Key specs", "Is it on sale?", "What do owners say?", "Which accessories fit?", "Monthly payments for this machine", "Compare the other sizes"];
const away = (a) => ({ ...a, next: [...new Set([...(a.next || []).filter((q) => !OF_THE_PAGE.includes(q)), "Which laser fits me?", "Talk to a person"])] });
function anyReply(s, product) {
  const line = [tx("Call {phone}", { phone }), `tel:${contact.tel}`];
  if (PVC.test(s)) return { text: PVC_NOTE, src: ["OneLaser FAQ"], next: ["What materials can it engrave or cut?", "Talk to a person"] };
  const own1 = product?.series === "vertigo" ? quickAnswers(product)[0][1] : null; // "engraves only": said whenever cutting comes up
  const asked = GENERAL.find(([q]) => letters(s) === letters(tidy(normalize(q)))); // one of our own suggested questions: its own answer, never a guess
  if (asked && !(finalSale(product) && CARE.test(s))) return { text: own1 && /cut/.test(asked[0]) ? [own1, asked[1]] : asked[1], src: ["OneLaser FAQ"], next: ["Which laser fits me?", "Talk to a person"] };
  if (HELLO.test(s)) return { text: HELLO_NOTE, src: [], next: ["Which laser fits me?", "Can I pay monthly?", "Talk to a person"] };
  if (THANKS.test(s)) return { text: THANKS_NOTE, src: [], next: ["Which laser fits me?", "Talk to a person"] };
  if (CANCEL.test(s) && /order|订单|注文|pedido|commande|bestell/.test(s)) return { text: CANCEL_NOTE, links: withChat([line, write]), src: ["OneLaser policies"], next: ["Talk to a person"] };
  if (ORDER.test(s) && !RETURNS.test(s) && !/warrant/.test(s) && SOFT.test(s)) { // software is not sent by freight and has no tracking number
    const soft = { text: NOT_SHIPPED, links: withChat([line, write]), src: ["OneLaser policies"], next: ["Talk to a person"] };
    return goodsIn(s) ? { ...soft, text: [NOT_SHIPPED, FOR_NEW, ORDER_NOTE], links: withChat([account, line, write]) } : soft;
  }
  if (OWED.test(s)) return personReply(); // "Where is my refund?": only our team can see it
  if (ORDER.test(s) && !SHIP_COST(s) && !RETURNS.test(s) && !/warrant/.test(s)) return { text: ORDER_NOTE, links: withChat([account, line, write]), src: ["OneLaser policies"], next: ["Shipping and returns", "Talk to a person"] };
  const sample = SAMPLE.test(s) && !RETURNS.test(s) && { text: SAMPLE_NOTE, links: [["Request a sample test", store("/pages/sample-testing")]], src: ["OneLaser samples lab"], next: ["Which laser fits me?", "Talk to a person"] };
  const visit = VISIT.test(s) && !RETURNS.test(s) && { text: VISIT_NOTE, links: [["Find a demo host", store("/pages/find-demo-host")], ["Book a free call", "/pages/sales-consultation"]], src: ["OneLaser demo hosts"], next: ["Which laser fits me?", "Talk to a person"] };
  const topic = RETURNS.test(s) ? RETURNS : CARE.test(s) || SHIP_COST(s) ? CARE : null, picking = asksForPick(s); // "a laser for ABS and wood with free shipping" is still a pick
  const works = !!sample || /\bcut|engrav|\betch|\bmark|material|\blasers?\b|machine|\bsafe\b/.test(s);
  const askFirst = { text: ASK_FIRST, links: withChat([[tx("Call {phone}", { phone }), `tel:${contact.tel}`], write]), src: ["OneLaser FAQ"], next: ["What materials can it engrave or cut?", "Talk to a person"] };
  if ((!topic || picking) && works && PLASTIC.test(s.replace(/acrylic plastics?/g, "acrylic"))) return askFirst;
  if (isBare(s)) {
    const left = without(s, BARE, UNCOATED), coated = COATED.test(left), rest = coated ? left.split(EACH).filter((x) => !says(NAKED, x) || isCoated(x)).join(" and ") : without(left, NAKED, METAL);
    if (picking && (coated || SURFACE.test(rest))) { const a = pickReply(); return { ...a, text: [BARE_NOTE, ...a.text] }; }
    if ((coated || SURFACE.test(rest)) && rest !== s) { // "wood and bare steel": the note, then the answer for the wood
      // "bare steel tumblers", "bare steel signs": the tumbler and the sign are the bare steel, not one more material
      const a = usualReply((coated ? rest : rest.replace(CUPS, " ")).replace(SHAPES, " "), product);
      return { ...a, text: [BARE_NOTE, ...[].concat(a.text)] };
    }
    return { text: BARE_NOTE, links: withChat([[tx("Call {phone}", { phone }), `tel:${contact.tel}`]]), src: ["OneLaser FAQ"], next: ["What materials can it engrave or cut?", "Talk to a person"] };
  }
  if (/\bcut(s|ting)?\b(?! board)/.test(s) && s.search(HARD) >= 0) {
    const left = s.replace(HARD, " ");
    if (!SURFACE.test(left)) return { text: HARD_NOTE, src: ["OneLaser FAQ"], next: ["What materials can it engrave or cut?", "Which laser fits me?", "Talk to a person"] };
    const a = usualReply(left, product); // "glass and wood": the note, then the answer for the wood
    return { ...a, text: [HARD_NOTE, ...[].concat(a.text)] };
  }
  if ((!topic || picking) && unknownWork(s)) return askFirst;
  if (sample || visit) return sample || visit; // only now: "Can you cut ABS samples?" is first a question about ABS
  if (PEOPLE.test(s)) return /repair|broken|ticket/.test(s) || (/support/.test(s) && ![PRICE, MONTHLY, FINANCE, ON_SALE].some((re) => re.test(s))) ? supportReply() : personReply(); // whoever asks for a person gets one, whatever it is about (gpt-review 12-22, blocked)
  if (START.test(s) || (picking && !topic && !COMPARES(s))) return pickReply();
  /* Software, training and other services are final sale (Refund Policy) and nothing is shipped: never the machines'
     returns, freight or warranty for them, whichever of the three is asked about. */
  if (topic) {
    const what = subject(s, topic), here = finalSale(product);
    if (what === "final" || (here && (!what || !goodsIn(s)))) return finalReply(s); // nothing else named: the item on this page
    if (what === "both" || (!what && topic === RETURNS && unsaid(s))) { const a = termsReply(s); return { ...a, text: [SOFT_FINAL, FOR_NEW, ...a.text] }; }
    if (what === "usual" && here) return usualReply(s, null); // another item than the one on this page
  }
  if (!product && has(s, ["need a chiller", "chiller"]) && has(s, ["need", "do i"])) return { text: "Only for Cobra and Hydra Hybrid: their glass tubes are water-cooled. XRF, VertiGo, Hydra 7 Gen2 and Hydra Pro use air-cooled RF lasers, so they need no chiller.", cards: products.filter((p) => p.category === "cooling"), src: ["Product specs"], next: ["Which accessories fit?", "Talk to a person"] };
  if (COMPAT.test(s) && product?.kind !== "accessory") { // "Which machines work with the PiBurn V?"
    const about = products.filter((p) => p.kind !== "machine" && PARTS.some(([re, is]) => re.test(s) && is(p)));
    if (about.length) return { ...compatReply(), cards: about.slice(0, 6) };
  }
  if (NOT_OURS.test(s) && !topic) return personReply();
  if ((PRICE.test(s) || ((TUBE_NOUN.test(s) || TUBE_CODE.test(s)) && (SELLS.test(s) || /\b(?:do|does|can|could|would) (?:you|we|i|one|onelaser|the store|your (?:store|shop|team))(?: guys)? (?:also |still |currently |even )?(?:sell|have|carry|stock|offer|make|supply|get|provide)\b|\b(?:is|are) there\b|\b(?:got|i need|i want|looking for|you have|you sell)\b/.test(s)))) && !topic && !MONTHLY.test(s)) { const part = partPrice(s, product); if (part) return part; }
  const models = machinesIn(s, product), missing = models.find((x) => x.none);
  if (missing && topic) return termsReply(s);
  if (missing) return has(s, ["person", "human", "call", "talk", "expert"]) ? personReply() : unknownModel(missing); // no price or specs of another generation in its place
  if (COMPARES(s) && models.some((x) => x.exact)) { // the machines that were named, not the sizes of the one on the page
    const list = models.map((x) => byHandle[x.h]), here = product?.kind === "machine" && !list.includes(product) && (list.length === 1 || OR_MACHINE.test(s)) ? [product] : [];
    if (list.length + here.length > 1) return sideBySide([...here, ...list]);
  }
  if ((PRICE.test(s) || (SELLS.test(s) && ![MONTHLY, FINANCE, PAYS].some((re) => re.test(s)))) && !topic && !COMPARES(s) && models.filter((x) => x.exact).length > 1) return { text: [...saidPrices(models), "Here are today's prices:"], cards: models.map((x) => byHandle[x.h]), src: ["Today's prices"], next: ["Which laser fits me?", "Can I pay monthly?", "Talk to a person"] };
  const other = otherMachine(s, product);
  if (other) return away(usualReply(s, other));
  if (product && models.length && !models.some((x) => x.h === product.handle) && (models.length > 1 || PRICE.test(s)) && !COMPARES(s)) return usualReply(s, null); // other machines are named: not this page's price
  /* "Can it engrave glass?", "Can it cut steel?": the list of materials, not the difference between an RF laser and a glass
     tube. For cutting, the machine's own answer is the right one; VertiGo only takes round items and cuts nothing. */
  if (/\b(can|could|does|do|will|able to)\b/.test(s) && /engrav|\bcut|\bmark|\betch/.test(s) && !/glass[- ]tube|\brf\b/.test(s)) {
    const cuts = /\bcut/.test(s);
    if (cuts && own1) return { text: own1, src: ["Product specs", "OneLaser FAQ"] };
    const metal = says(METAL, s) && !SURFACE.test(s);
    if (metal || ((/\bbrick\b/.test(s) || parse(s).material) && !/thick|deep|inch|\bmm\b|need|tumbler|mug|cup|bottle|round/.test(s) && (!product || (product.kind === "machine" && !own1 && !cuts))))
      return { text: GENERAL.find(([q]) => q.startsWith("What materials"))[1], src: ["OneLaser FAQ"], next: ["Which laser fits me?", "Talk to a person"] };
  }
  if (product?.kind === "machine" && !topic && ![PRICE, MONTHLY, FINANCE, PAYS, SELLS].some((re) => re.test(s)) && !COMPARES(s) && Object.keys(product.specs || {}).length) {
    if (ofPiece(s)) return noFact(product);
    if (asksLine(s) && !quickAnswers(product).some(([q]) => letters(q) === letters(s))) return askedRows(s, product).length ? specReply(s, product) : noFact(product);
  }
  if (product) {
    const hit = lookup(s, quickAnswers(product).map(([q, ans]) => [q, typeof ans === "string" ? ans : { ...ans }]));
    if (hit) return { text: typeof hit[1] === "string" ? hit[1] : tx(hit[1].tpl, hit[1].v), src: ["Product specs", "OneLaser FAQ"] };
  }
  const own = productReply(s, product);
  if (own) return own;
  const list = (hs) => hs.map((h) => byHandle[h]).filter(Boolean);
  if (has(s, ["person", "human", "call", "phone", "talk", "expert", "sales", "agent"]))
    return personReply();
  if (DEALS.test(s)) {
    const deals = products.filter((p) => p.compareAt > p.price).sort((x, y) => (y.compareAt - y.price) - (x.compareAt - x.price)).slice(0, 6);
    if (!saleOn) return { text: SALE.ended, cards: products.filter((p) => p.kind === "machine" && p.series !== "legacy").slice(0, 6), links: [["See all machines", "/collections/machines"]], src: ["Today's prices"], next: ["Which laser fits me?", "Can I pay monthly?", "Talk to a person"] };
    return { text: [SALE.line, "Here are the biggest savings right now:"], cards: deals, links: [["See all deals", promo.link]], src: ["Today's prices", SALE.offer], next: ["Which laser fits me?", "Can I pay monthly?", "What do owners say?"] };
  }
  if (FINANCE.test(s))
    return { text: ["Yes. You can pay over time with Shop Pay Installments, Affirm or ClickLease, subject to approval.", "Buying for a business? Loans can start at $0 down, with terms up to 60 months."], links: [["Estimate my monthly payment", "/pages/financing"]], src: ["OneLaser financing page"], next: ["Which laser fits me?", SALE.ask] };
  if (topic) return termsReply(s);
  if (has(s, ["review", "owners say", "customers say", "rating", "reliable", "worth it"])) return { ...reviewsReply(null), next: ["Which laser fits me?", SALE.ask] };
  if (has(s, ["software", "lightburn"]) || /\b(mac|macos|macbook|imac|windows|pc)\b/.test(s)) // whole words: "machine" is not a Mac
    return { text: faq("Which software"), cards: list(["lightburn-software-pro-license-key"]) };
  if (has(s, ["support", "help after", "broken", "repair", "service"]))
    return supportReply();
  // the table shows the models the visitor named ("Cobra 8 and Hydra 13"), else one representative per named series, else three
  const named = models.map((m) => m.h);
  const lineUp = letters(s) === "showmelasermachines" || has(s, ["other series"]); // our own button on accessory and material pages
  if (lineUp || ((COMPARES(s) || named.length > 1) && has(s, ["cobra", "hydra", "xrf", "vertigo"])))
    return has(s, ["cobra"]) && has(s, ["hydra"]) && !has(s, ["xrf", "vertigo"])
      ? { text: "Cobra (90–130W glass tube) is the budget-friendly choice, built mainly for cutting wood and acrylic. Hydra Gen2 is built for all-day production at up to 2,000 mm/s. Choose Pro (70W RF) for fine engraving, or Hybrid (38W RF plus a 100–150W glass tube) to engrave fine detail and cut heavier material.", table: table(list(named.length > 1 ? named : ["cobra-10-100w-co2-laser-engraver-cutter", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine"])), links: [["Compare every spec", "/compare"]], src: ["Product specs", "Today's prices"], next: ["Which laser fits me?", "Do I need a chiller?", "What do owners say?"] }
      : { text: "The line-up at a glance:\n• XRF (38W RF): a desktop laser for detailed engraving.\n• Cobra (90–130W glass tube): the budget-friendly choice for cutting wood and acrylic.\n• Hydra Gen2 (up to 2,000 mm/s): all-day production, as Pro (70W RF) or Hybrid (RF plus a glass tube).\n• VertiGo: made only for round items, like tumblers.", table: table(list(named.length > 1 ? named : ["onelaser-xrf-desktop-laser-machine", "cobra-10-100w-co2-laser-engraver-cutter", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine"])), links: [["Compare every spec", "/compare"]], src: ["Product specs", "Today's prices"], next: ["Which laser fits me?", "What do owners say?"] };
  if (PRICE.test(s) && !models.length) return { text: "Here are today's prices:", cards: products.filter((p) => p.kind === "machine"), links: [["See all machines", "/collections/machines"]], src: ["Today's prices"], next: ["Which laser fits me?", "Can I pay monthly?", "Talk to a person"] };
  const older = models.filter((x) => x.exact).map((x) => byHandle[x.h]).find((p) => Object.keys(p?.specs || {}).length && !Object.values(SERIES).flat().includes(p.handle));
  if (older) return away(asksFact(s) && !askedRows(s, older).length ? noFact(older) : specReply(s, older)); // a machine that is named but not in the line-up (XRF Gen2, Hydra Gen1): never another one in its place (gpt-review 12-22, blocked)
  for (const k of Object.keys(SERIES)) if (s.includes(k)) return { text: tx("Here is the {series} line-up with today's prices.", { series: { tpl: k === "xrf" ? "XRF" : k === "vertigo" ? "VertiGo" : k === "cobra" ? "Cobra Series" : "Hydra Gen2" } }), cards: list(SERIES[k]) };
  if (has(s, ["rotary", "piburn", "round"]) && !has(s, ["which", "best", "recommend"])) return { text: "Rotary attachments for engraving round items:", cards: products.filter((p) => p.category === "rotary").slice(0, 6) };
  if (has(s, ["fume", "smoke", "filter", "vent", "extract"])) return { text: ["Laser smoke has to go outside through a window or wall vent. If you can't vent outside, use a fume extractor such as FiltraBox:"], cards: products.filter((p) => p.category === "fume" && p.price > 1000) };
  if (has(s, ["chiller", "cooling", "water"])) return { text: "Glass tubes need water cooling. These chillers fit Cobra and Hydra:", cards: products.filter((p) => p.category === "cooling") };
  if (has(s, ["material", "acrylic sheet", "leatherette", "blank"])) return { text: "MakerDepot materials, cut and tested for lasers:", cards: products.filter((p) => p.kind === "material").slice(0, 6) };
  // a question gets an answer, not a machine: "can it cut acrylic?" or "do I need a chiller?"
  const known = !picking && lookup(s, [...GENERAL, ...homeFaq.slice(1), ...storeFaq]);
  if (known) return { text: known[1], src: ["OneLaser FAQ"], next: ["Which laser fits me?", "Talk to a person"] };
  const question = /\?|^(can|does|do|is|are|how|what|why|where|when)\b/.test(s.trim());
  if (picking || (Object.keys(parse(s)).length >= 2 && !question)) return pickReply();
  return { text: tx("Sorry, I didn't catch that. Tap a topic below, or call a real person at {phone}.", { phone }), src: [], links: withChat([[tx("Call {phone}", { phone }), `tel:${contact.tel}`]]), next: ["Which laser fits me?", SALE.ask, "Can I pay monthly?", "Talk to a person"] };
}

/** Knowledge Base replies: support on request, store questions as usual, otherwise the best matching guides. */
function guideReply(raw, guides) {
  const s = raw.toLowerCase();
  if (PVC.test(s) || START.test(s)) return reply(raw, null);
  // whole words only: "automatically" is not a request to call, "return the head to origin" is not about returns
  if (/\b(talk to|person|human|call|phone|ticket|contact|technician|agent)\b/.test(s))
    return { text: liveChatOn() ? tx("Our U.S. support team can help. Chat with them now, open a support ticket, or call {phone}.", { phone }) : tx("Our U.S. support team can help. Open a support ticket, or call {phone}.", { phone }), links: withChat([["Open a support ticket", TICKET], [tx("Call {phone}", { phone }), `tel:${contact.tel}`]]), src: ["OneLaser contact details"], next: GUIDE_CHIPS.slice(0, 3) };
  if (/\b(price|prices|buy|deals?|sale|financing|finance|monthly payments?|shipping|ship to|delivery|return policy|refund|warranty|which laser|recommend)\b/.test(s)) return reply(raw, null);
  const found = guides(raw);
  const checkFirst = found.checkFirst ? ["Some fixes for this switch off a safety protection. Please check with our support team before opening the machine."] : [];
  if (found.checkFirst && !found.length)
    return { text: checkFirst, links: [["Open a support ticket", TICKET], [tx("Call {phone}", { phone }), `tel:${contact.tel}`]], src: ["OneLaser Knowledge Base"], next: GUIDE_CHIPS.slice(0, 3) };
  if (found.length)
    return { text: [...checkFirst, found.length === 1 ? "This guide should help:" : "These guides should help:"], links: [...found.map((g) => [g.title, `/wiki/${g.slug}`]), ...(found.checkFirst ? [["Open a support ticket", TICKET]] : [])], src: ["OneLaser Knowledge Base"], next: ["Contact support", ...GUIDE_CHIPS.filter((c) => c !== "Contact support").slice(0, 2)] };
  return { text: "No matching guide found. Try your model and the problem, like “Hydra autofocus stops early”, or contact support.", links: [["Open a support ticket", TICKET]], src: [], next: GUIDE_CHIPS };
}

function Cards({ list, why = {} }) {
  return (
    <div className="ai-cards">
      {list.map((h) => byHandle[h]).filter(Boolean).map((p) => (
        <div key={p.handle} className="ai-card">
          <Link to={`/products/${p.handle}`} className="ai-card-img"><img src={img(p.kind === "machine" ? frontImg(p) : p.images[0], 300)} alt="" loading="lazy" /></Link>
          <b>{p.name}</b>
          <p>{p.priceVaries ? txNodes("From {price}", { price: money(p.price) }) : money(p.price)}{p.compareAt > p.price && <s>{money(p.compareAt)}</s>}</p>
          {[].concat(why[p.handle] || []).map((w) => <em key={w} className="ai-why"><Icon name="check" size={12} />{t(w)}</em>)}
          <div className="ai-card-btns">
            <AddButton product={p} className="ai-add" drop="up" iconSize={14} />
            <Link to={`/products/${p.handle}`} className="ai-view">{t("View")}</Link>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Reply text that types itself out once, the way streamed answers appear. */
function Typed({ text, live, onDone }) {
  const [n, setN] = useState(live ? 0 : text.length);
  useEffect(() => {
    if (n >= text.length) { onDone?.(); return undefined; }
    const id = setTimeout(() => setN((x) => Math.min(text.length, x + 3)), 14);
    return () => clearTimeout(id);
  }, [n, text, onDone]);
  return <p>{text.slice(0, n)}{n < text.length && <span className="ai-caret" />}</p>;
}

function Table({ data }) {
  // a saved chat may name a machine that is no longer sold: drop its column from the header and every row alike
  const keep = data.cols.map((h, i) => [byHandle[h], i]).filter(([p]) => p);
  const list = keep.map(([p]) => p), heads = headings(list);
  const rows = data.rows.map(([k, ...v]) => [k, ...keep.map(([p, i]) => (k === "Price" ? (p.priceVaries ? tx("From {price}", { price: money(p.price) }) : money(p.price)) : figure(v[i])))]);
  return (
    <div className="ai-table-wrap">
      <table className="ai-table">
        <thead><tr><th />{list.map((p, i) => <th key={p.handle} className={i === 0 ? "me" : ""}><Link to={`/products/${p.handle}`}><img src={img(frontImg(p), 160)} alt="" />{heads[i]}</Link></th>)}</tr></thead>
        <tbody>{rows.map(([k, ...v]) => <tr key={k}><th>{t(k)}</th>{v.map((x, i) => <td key={i} className={i === 0 ? "me" : ""}>{typeof x === "string" && /^\$/.test(x) ? x : say(x)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

const STORE = "onelaser-ai-v1";
// A chat saved during the sale is kept after it with a note that earlier prices may have changed.
// Chats saved before this check existed carry no `sale` flag; they date from the sale.
const load = () => {
  try {
    const v = JSON.parse(sessionStorage.getItem(STORE)) || {};
    if ((v.sale ?? true) === saleOn || !v.msgs?.length) return v;
    return { ...v, msgs: [...v.msgs, { divider: SALE.endedNote }] };
  } catch { return {}; }
};
const keep = (v) => { try { sessionStorage.setItem(STORE, JSON.stringify(v)); } catch { /* private mode: this page only */ } };
const wide = () => typeof window !== "undefined" && !window.matchMedia("(max-width: 860px)").matches;

export default function Assistant({ product, guides, words = false }) { // words: the home page or a list of products (see mini)
  // a machine's name is short ("Hydra 9 Gen2"); an accessory's or material's is a whole line, so the button says "this item"
  const about = product && (short(product).length <= 16 ? tx("Questions about the {name}?", { name: short(product) }) : "Questions about this item?");
  const labels = guides ? GUIDE_LABELS : product ? [about, "Need help choosing?", product.compareAt > product.price ? "See today's deal" : "Find my machine"] : LABELS;
  const page = productHandle();
  const chips = guides ? GUIDE_CHIPS : page === GALVO ? GALVO_CHIPS : product ? productChips(product) : CHIPS;
  const cats = guides ? GUIDE_CATS : product?.kind === "machine" && siblings(product).length > 1 ? siblings(product).map((p) => [p.handle, short(p), p.handle, true]) : CATS;
  const ctx = guides ? "wiki" : product?.handle || "site";
  const saved = useRef(load()).current;
  const [open, setOpen] = useState(() => !!saved.open && wide()); // a desktop chat stays open from page to page
  // in the store: while the panel is open, the store's own chat bubble and rewards button step aside (styles.css, .os26-ai-open)
  useEffect(() => { document.documentElement.classList.toggle("os26-ai-open", open); return () => document.documentElement.classList.remove("os26-ai-open"); }, [open]);
  const [label, setLabel] = useState(0);
  const [msgs, setMsgs] = useState(() => {
    const m = saved.msgs || [];
    if (m.length && saved.ctx !== ctx) return [...m, { divider: guides ? "Now in the Knowledge Base" : product ? tx("Now viewing {name}", { name: product.name }) : "Back to browsing" }];
    return m;
  });
  const [ans, setAns] = useState(saved.ans || {});
  const [live, setLive] = useState(-1); // index of the reply that is still typing
  const [fb, setFb] = useState({});
  const [nudge, setNudge] = useState(false);
  useEffect(() => { keep({ msgs, ans, open, ctx, sale: saleOn }); }, [msgs, ans, open, ctx]);
  useEffect(() => {
    if (!product || product.kind !== "machine") return undefined;
    let seen = false;
    try { seen = !!sessionStorage.getItem("onelaser-ai-nudge"); } catch { /* ignore */ }
    if (seen) return undefined;
    const id = setTimeout(() => setNudge(true), 12000);
    return () => clearTimeout(id);
  }, [product]);
  // the pill shrinks to its icon while scrolling down, grows back on the way up or when scrolling stops.
  // On a product's page, and on every page of a phone, it stays an icon after a few seconds or the first scroll: its words
  // lay over options, prices and Add buttons (12-21, 12-23). A phone sees the words once a visit, on the home page or a list; on
  // every other page they lay over what people came for (the mail address on Contact, the reasons on Submit a ticket).
  const [mini, setMini] = useState(() => {
    if (typeof window === "undefined" || wide()) return false;
    let seen = false;
    try { seen = !!sessionStorage.getItem("onelaser-ai-words"); } catch { /* ignore */ }
    if (seen || !words) return true;
    try { sessionStorage.setItem("onelaser-ai-words", "1"); } catch { /* ignore */ }
    return false;
  });
  useEffect(() => {
    const stay = product || !wide();
    let y = window.scrollY, idle = stay ? setTimeout(() => setMini(true), 5000) : 0;
    const on = () => {
      const ny = window.scrollY;
      if (stay) { setMini(true); return; } // however short the scroll: the timer above may still be waiting (gpt-review 12-21)
      if (Math.abs(ny - y) > 6) setMini(ny > y && ny > 160);
      y = ny;
      clearTimeout(idle);
      idle = setTimeout(() => setMini(false), 1400);
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); clearTimeout(idle); };
  }, [product]);
  // phones: the drawer takes a history entry, so the system back gesture closes it instead of leaving the page
  // Only an entry this drawer pushed itself is ever popped (a reload keeps history.state, so that cannot be trusted).
  const pushed = useRef(false);
  useEffect(() => {
    if (!open || wide()) return undefined;
    if (!pushed.current) { window.history.pushState({ ...(window.history.state || {}), ai: 1 }, ""); pushed.current = true; }
    const back = () => { pushed.current = false; setOpen(false); };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [open]);
  const close = () => { if (pushed.current) window.history.back(); else setOpen(false); };
  // phones: drag the drawer down by its header to close it
  const drag = useRef(null);
  const [dy, setDy] = useState(0);
  const onTouchStart = (e) => { if (!wide()) drag.current = e.touches[0].clientY; };
  const onTouchMove = (e) => { if (drag.current != null) setDy(Math.max(0, e.touches[0].clientY - drag.current)); };
  const onTouchEnd = () => { if (drag.current == null) return; drag.current = null; if (dy > 110) close(); setDy(0); };
  const closeNudge = () => { setNudge(false); try { sessionStorage.setItem("onelaser-ai-nudge", "1"); } catch { /* ignore */ } };
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const { count } = useCart();
  const body = useRef(null);
  const input = useRef(null);
  const panel = useRef(null);
  // A full-screen sheet on phones (modal: focus stays inside); a floating panel beside the page on desktop (not modal).
  const [sheet, setSheet] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 860px)").matches);
  useEffect(() => { const mq = window.matchMedia("(max-width: 860px)"); const on = () => setSheet(mq.matches); mq.addEventListener("change", on); return () => mq.removeEventListener("change", on); }, []);
  useFocusTrap(panel, open && sheet);

  useEffect(() => { const id = setInterval(() => setLabel((n) => (n + 1) % 3), 3200); return () => clearInterval(id); }, []);
  useEffect(() => { body.current?.scrollTo({ top: body.current.scrollHeight, behavior: "smooth" }); }, [msgs, typing, open]);
  useEffect(() => {
    if (!open) return undefined;
    // phones and tablets: do not focus, so the keyboard does not jump up and cover the welcome and quick picks
    if (!window.matchMedia("(max-width: 860px), (pointer: coarse)").matches) input.current?.focus({ preventScroll: true });
    const key = (e) => e.key === "Escape" && (sheet ? isTopDialog(panel.current) : !dialogOpen() && panel.current?.contains(document.activeElement)) && close();
    window.addEventListener("keydown", key);
    const unlock = sheet ? lockScroll() : () => {}; // follows the sheet, so crossing 860px while open updates it
    return () => { window.removeEventListener("keydown", key); unlock(); };
  }, [open, sheet]);

  const answer = (r) => {
    const out = { ...r, cards: r.cards?.map((p) => (typeof p === "string" ? p : p.handle)) };
    out.next = liveChips(out.next || chips.slice(0, 3));
    if (!out.src && !out.quick) out.src = ["OneLaser product info"];
    setMsgs((m) => { setLive(m.length); return [...m, out]; });
    setTyping(false);
  };
  /** typed = what the visitor wrote; otherwise q is a suggestion piece, shown translated and matched in English. */
  const ask = (q, typed = false) => {
    // the "Talk to a person" button goes straight to the store's live chat when it is on the page
    if (!typed && q === "Talk to a person" && liveChatOn()) { setOpen(false); openLiveChat(); return; }
    const shown = typed ? q.trim() : say(q);
    const v = typed ? normalize(q.trim()) : en(q);
    if (!shown || typing) return;
    setMsgs((m) => [...m, { me: true, text: shown }]);
    setText("");
    setTyping(true);
    // every message goes through reply(): a shortcut here once skipped the PVC warning
    const done = (r) => { if (r.quick) setAns({}); answer(r); };
    if (guides) { Promise.all([guides.prepare?.(), new Promise((r) => setTimeout(r, 600))]).then(() => done(guideReply(v, guides))); return; }
    setTimeout(() => done(reply(v, product, page)), 600);
  };
  const pick = (id, val, label) => {
    if (typing) return;
    const next = { ...ans, [id]: val };
    setAns(next);
    setMsgs((m) => [...m, { me: true, text: label }]);
    setTyping(true);
    setTimeout(() => answer(guide(next)), 450);
  };
  const openWith = (q) => { closeNudge(); setOpen(true); if (q) setTimeout(() => ask(q), 250); };
  // A machine card in Knowledge Base mode: on phones the drawer's own history entry is replaced by the target page
  // (going back first would undo the jump); on desktop the panel stays open beside the page.
  const goTo = (to) => { if (SHOP) { go(to); return; } if (pushed.current) { pushed.current = false; setOpen(false); window.location.replace(`#${to}`); } else { if (!wide()) setOpen(false); window.location.hash = `#${to}`; } };
  const cat = ([k, name, h, model, to]) => (to ? goTo(to) : model ? go(`/products/${h}`) : ask(k === "deals" ? SALE.ask : k === "rotary" ? "Rotary attachments" : tx("Show me the {name}", { name: { tpl: name } })));
  const toFinder = () => { setOpen(false); goToFinder(); }; // the machine finder popup

  return (
    <>
      {nudge && !open && (
        <div className="ai-nudge" role="status">
          <button type="button" className="ai-nudge-x" aria-label={t("Dismiss")} onClick={closeNudge}><Icon name="close" size={14} /></button>
          <button type="button" className="ai-nudge-body" onClick={() => openWith(siblings(product).length > 1 ? "Compare the other sizes" : "Key specs")}>
            <b>{say(siblings(product).length > 1 ? tx("Choosing a {series}?", { series: { tpl: product.seriesName || "size" } }) : tx("Questions about the {name}?", { name: short(product) }))}</b>
            <span>{t(siblings(product).length > 1 ? "I can line up every size, side by side." : "Ask me about specs, price or what fits it.")}</span>
          </button>
        </div>
      )}
      <button type="button" className={`ai-pill${open ? " hide" : ""}${mini ? " mini" : ""}`} onClick={() => openWith()} aria-label={guides ? t("Open the OneLaser support assistant") : t("Open the OneLaser shopping assistant")} aria-expanded={open}>
        <span className="ai-avatar"><Icon name="sparkle" size={20} /></span>
        <span className="ai-pill-text" key={label}>{say(labels[label % labels.length])}</span>
      </button>
      {open && <div className="ai-backdrop" data-dialog-backdrop="" onClick={close} aria-hidden="true" />}
      {open && (
        <div ref={panel} className={`ai-panel${msgs.length ? " chatting" : ""}${dy ? " dragging" : ""}`} role="dialog" aria-modal={sheet ? "true" : "false"} aria-label={guides ? t("OneLaser support assistant") : t("OneLaser shopping assistant")} style={dy ? { transform: `translateY(${dy}px)` } : undefined}>
          <div className="ai-grab" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} aria-hidden="true"><i /></div>
          <header className="ai-head" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
            <span className="ai-avatar sm"><Icon name="sparkle" size={16} /></span>
            <span className="ai-title"><b><span className="ai-long">{guides ? t("OneLaser Support Assistant") : t("OneLaser Shopping Assistant")}</span><span className="ai-short">{t("OneLaser Assistant")}</span></b><small><i />{t("Online · replies instantly")}</small></span>
            <a className="ai-call" href={`tel:${contact.tel}`}><Icon name="phone" size={16} /><span><small>{t("Talk to a person")}</small><b className="ai-call-num">{phone}</b><b className="ai-call-short">{t("Call")}</b></span></a>
            <Link to="/cart" className="ai-icon" aria-label={t("Cart")}><Icon name="cart" size={20} />{count > 0 && <em>{count}</em>}</Link>
            {msgs.length > 0 && <button type="button" className="ai-icon" aria-label={t("New chat")} title={t("New chat")} onClick={() => { setMsgs([]); setAns({}); setFb({}); }}><Icon name="refresh" size={18} /></button>}
            <button type="button" className="ai-icon" aria-label={t("Close")} onClick={close}><Icon name="close" size={20} /></button>
          </header>
          <div className="ai-body" ref={body}>
            <div className="ai-welcome">
              {guides ? (
                <>
                  <h2>{t("Need a hand with your machine?")}</h2>
                  <p>{t("Type what's happening, like “autofocus stops early”, to find a guide, or pick your machine below.")}</p>
                </>
              ) : product ? (
                <>
                  <h2>{t("Questions about this one?")}</h2>
                  <div className="ai-product">
                    <img src={img(product.kind === "machine" ? frontImg(product) : product.images[0], 200)} alt="" />
                    <span><b>{product.name}</b><small>{product.priceVaries ? tf("From {price}", { price: money(product.price) }) : money(product.price)}{product.compareAt > product.price && <s>{money(product.compareAt)}</s>}</small></span>
                    {product.compareAt > product.price && <em>{t("Save")} {money(product.compareAt - product.price)}</em>}
                  </div>
                  <p>{t(soon(product.handle) ? "It's coming soon and can't be ordered yet." : "Ask about today's price, monthly payments, specs or what fits it.")}</p>
                </>
              ) : (
                <>
                  <h2>{t("Hi there")} 👋</h2>
                  <p>{t("Not sure which laser fits your shop? Tell me what you want to make, or tap a question below.")}</p>
                </>
              )}
              {product && cats !== CATS && <p className="ai-sub">{t("Other sizes in this series")}</p>}
              <div className="ai-cats-wrap"><div className="ai-cats">
                {cats.map((c) => {
                  const p = c[2] && byHandle[c[2]];
                  return (
                    <button key={c[0]} type="button" onClick={() => cat(c)} className={product && c[2] === product.handle ? "on" : ""}>
                      <span className="ai-cat-img">{p ? <img src={img(p.kind === "machine" ? frontImg(p) : p.images[0], 240)} alt="" /> : <b className="ai-cat-deal">{t(promo.headline)}</b>}</span>
                      <span className="ai-cat-name">{t(c[1])}</span>
                    </button>
                  );
                })}
              </div></div>
              {msgs.length === 0 && (
                <div className="ai-try">
                  <p>{t("Try asking")}</p>
                  <div className="ai-chips grid">{chips.map((c) => <button key={en(c)} type="button" onClick={() => ask(c)}><Icon name="sparkle" size={12} />{say(c)}</button>)}</div>
                </div>
              )}
            </div>
            {msgs.map((m, n) => {
              if (m.divider) return <p key={n} className="ai-divider"><span>{say(m.divider)}</span></p>;
              if (m.me) return <p key={n} className="ai-me">{m.text}</p>;
              const typingNow = n === live;
              const last = n === msgs.length - 1;
              return (
                <div key={n} className="ai-bot">
                  <Typed text={say(m.text)} live={typingNow} onDone={typingNow ? () => setLive(-1) : undefined} />
                  {!typingNow && (
                    <div className="ai-extra">
                      {m.quick && (
                        <div className="ai-quick">
                          <small>{t("Step")} {m.quick.step} / 3</small>
                          {m.quick.options.map(([v, l]) => <button key={v} type="button" disabled={!last} className={ans[m.quick.id] === v ? "on" : ""} onClick={() => pick(m.quick.id, v, t(l))}>{t(l)}</button>)}
                        </div>
                      )}
                      {m.specs && <dl className="ai-specs">{m.specs.map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{figure(v)}</dd></div>)}</dl>}
                      {m.table && <Table data={m.table} />}
                      {m.options && <ul className="ai-opts">{m.options.map(([o, pr, was]) => <li key={o}><span>{o}</span><b>{money(pr)}{was > pr && <s>{money(was)}</s>}</b></li>)}</ul>}
                      {m.quotes && <ul className="ai-quotes">{m.quotes.map((r) => <li key={r.name}><span className="ai-stars" aria-label={t("5 out of 5 stars")}>★★★★★</span><p>“{r.text}”</p><small>{r.name} · {r.product}</small></li>)}</ul>}
                      {m.cards?.length > 0 && <Cards list={m.cards} why={m.why} />}
                      {(m.links || m.finder) && (
                        <div className="ai-links">
                          {m.finder && <button type="button" onClick={toFinder}>{t("Open the full machine finder")} →</button>}
                          {m.links?.filter(([, u]) => !(SHOP && NOT_IN_STORE.test(u))).map(([l, u]) => (u === CHAT ? <button key={u} type="button" className="ai-chat-live" onClick={() => { setOpen(false); openLiveChat(); }}>{say(l)} →</button> : /^(https?:|tel:)/.test(u) ? <Link key={u} href={u}>{say(l)} →</Link> : /^\/pages\/financing/.test(u) ? <button key={u} type="button" onClick={() => { if (!wide()) setOpen(false); openPopup("financing", { h: (u.match(/[?&]p=([^&]+)/) || [])[1] }); }}>{say(l)} →</button> : <Link key={u} to={u} onClick={() => !wide() && setOpen(false)}>{say(l)} →</Link>))}
                        </div>
                      )}
                      {!m.quick && <div className="ai-meta">
                        {m.src?.length > 0 && <small>{t("Based on")}: {m.src.map((x) => t(x)).join(" · ")}</small>}
                        <span className="ai-fb">
                          {fb[n] ? <em>{t(fb[n] === "up" ? "Thanks!" : "Thanks, noted.")}</em> : (
                            <>
                              <button type="button" aria-label={t("Helpful")} onClick={() => setFb((f) => ({ ...f, [n]: "up" }))}>👍</button>
                              <button type="button" aria-label={t("Not helpful")} onClick={() => setFb((f) => ({ ...f, [n]: "down" }))}>👎</button>
                            </>
                          )}
                        </span>
                      </div>}
                      {last && !m.quick && m.next?.length > 0 && <div className="ai-chips ai-next">{m.next.map((c) => <button key={en(c)} type="button" onClick={() => ask(c)}>{say(c)}</button>)}</div>}
                    </div>
                  )}
                </div>
              );
            })}
            {typing && <div className="ai-typing" aria-label={t("Assistant is typing")}><i /><i /><i /></div>}
          </div>
          <form className="ai-input" onSubmit={(e) => { e.preventDefault(); ask(text, true); }}>
            <span className="ai-input-ico" aria-hidden="true"><Icon name="sparkle" size={18} /></span>
            <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Ask me anything…")} aria-label={t("Message")} />
            <button type="submit" disabled={!text.trim() || typing} aria-label={t("Send")}><Icon name="arrow" size={18} /></button>
          </form>
          <p className="ai-fine">{SHOP ? t("Instant answers from our catalog and store info. For anything else, talk to a person.") : t("Design draft: replies come from preset rules over the real catalog, not a live AI.")}</p>
        </div>
      )}
    </>
  );
}
