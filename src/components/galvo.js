/* What the assistant says about the Cobra Galvo, a fiber laser: nothing it knows of the other machines (CO₂ light, glass and RF tubes,
   beds) holds for it. Every sentence stands on its page too (scripts/pdp-plans.py, scripts/pdp-faq.py). A question that none of
   these answers is left to the team, never guessed. */
export const GALVO = "cobra-galvo-fiber-laser-marking-machine";
export const GALVO_NAMED = /\b(?:cobra[\s-]+)?galvo\b|\bf30\b|\bm60\b/;
const BOTH = /\bf30\b.*\bm60\b|\bm60\b.*\bf30\b/;
const SALE = "It isn't on sale yet, and its price isn't set. Book a free call and we'll share the latest.";
const ABOUT = "Cobra Galvo is a desktop fiber laser that marks metal. The F30 has a 30W fiber laser, the M60 a 60W MOPA laser.";
const REST = "I don't have that detail, so I won't guess. Our team can help.";
const PICK = ["F30: a 30W fiber laser for logos, serial numbers and drawings in one tone.", "M60: a 60W MOPA laser. It does the same work with more power and finer control, and adds color on certain metals."];
const SIZE = "Up to 6.9 × 6.9 in (175 × 175 mm). For a larger piece, move it or the laser and mark the next area.";
const CHILL = "No. Both models are air-cooled.", SOFT = "LightBurn or BSL, on Windows or macOS.";
const FACTS = "It marks up to 6.9 × 6.9 in (175 × 175 mm) at a time. Both models are air-cooled and work with LightBurn or BSL, on Windows or macOS.";
const ROTARY = "Yes, with a rotary. The port is on the machine and the rotary is sold separately. Ask us which model fits.";
const METAL = "Metal first of all: steel, brass, aluminum and more. It also marks ceramic. Results change with the alloy and the finish, so test a scrap first.";
const COLOR = "Color marking needs the M60 and a suitable metal, such as stainless steel. The colors depend on the alloy and the settings, so run a sample before you promise one to a customer.";
const SAFE = "It's a Class 4 laser. Everyone in the room needs goggles rated for a 1064 nm fiber laser, and the fumes need to be vented or filtered. A protective cover and an exhaust fan are sold separately.";
/* In this order: the first that fits is the answer. */
const TOPICS = [
  [/chiller|cooling|\bcooled\b|冷水|冷却|チラー|enfriador|refroidisseur|kühl/, [CHILL]],
  [/warrant|guarant|质保|保修|保証|garant/, ["Its warranty terms will be on its page before it goes on sale."]],
  [/software|lightburn|\bbsl\b|\bmac\b|macos|windows|软件|ソフト|logiciel/, [SOFT]],
  [/rotary|tumbler|\bcups?\b|\bmugs?\b|\brings?\b|bottle|\bround\b|旋转|杯|戒指|ロータリー|タンブラー|指輪|rotativ|rotatif|anillo|vaso|bague|gobelet|becher|\bringe?\b/, [ROTARY]],
  [/goggle|glasses|\bsafe|class 4|fume|smoke|exhaust|ventil|\bvent\b|enclos|\bcover\b|安全|护目|烟|排风|安全|ゴーグル|煙|segur|gafas|humo|sécurité|lunettes|fumée|sicher|brille|rauch/, [SAFE]],
  [/colou?r|彩色|颜色|カラー|couleur|\bfarb/, [COLOR]],
  [/\bcut|切割|切|カット|cortar|corte|découp|schneid/, [ABOUT, REST]],
  [/\bwood|leather|acrylic|\bmdf\b|plywood|\bpaper|fabric|木|皮革|亚克力|革|アクリル|madera|cuero|acríl|\bbois\b|\bcuir\b|holz|leder|acryl/, ["No. Wood, leather and acrylic are a job for a CO₂ laser. This one is made for metal."]],
  [/speed|how fast|\bfast\b|mm\/s|速度|多快|velocidad|vitesse|geschwindigkeit/, ["The mirrors are rated for positioning at up to 10,000 mm/s. Marking itself runs slower and depends on the metal and the depth."]],
  [/weigh|weight|footprint|how (?:tall|heavy)|size of the machine|machine size|重量|多重|\bvolt|\bamps?\b|outlet|accura|precis|\bspot\b/, [REST]],
  [/how (?:big|large|wide)|\bsize|\barea|\bfield\b|work ?space|dimension|max(?:imum)? mark|多大|范围|幅面|尺寸|サイズ|範囲|tamaño|área|taille|zone|größe|groß|feld/, [SIZE]],
  [/which (?:one|model|version|laser)|differen|\bversus\b|\bvs\b|compare|\bversions?\b|\bmodels?\b|\boptions?\b|区别|哪个|哪款|选|違い|どちら|diferencia|cuál|différence|laquelle|unterschied|welche/, PICK],
  [/\bmetals?\b|steel|brass|alumin|titanium|copper|ceramic|material|engrav|\bmarks?\b|\betch|金属|钢|铜|铝|陶瓷|材料|雕刻|打标|鋼|刻印|セラミック|acero|cerámica|grabar|marcar|métal|acier|graver|metall|stahl|gravier|markier/, [METAL]],
  [/\bspecs?\b|specification|参数|规格|仕様|especificac|caractérist|technische daten|\bpower\b|\bwatts?\b|\d+ ?w\b|功率/, [...PICK, FACTS]],
];
export const GALVO_CHIPS = ["F30 or M60: which one do I need?", "What materials can it mark?", "Which metals take color?", "How large can one mark be?", "When can I order one?", "Talk to a person"];
/** s: the question in the assistant's spelling; sells: it asks for the price, a payment, freight or when it comes. */
export function galvoText(s, sells, beside = false) { // beside: another machine is named as well
  if (sells) return [SALE];
  if (beside) return [ABOUT, REST];
  if (BOTH.test(s)) return PICK;
  return (TOPICS.find(([re]) => re.test(s)) || [0, /what (?:is|does)|about|tell me/.test(s) || !s.replace(GALVO_NAMED, "").trim() ? [ABOUT] : [ABOUT, REST]])[1];
}
/** The quick answers of its page once it is in the catalog (answers.js). */
export const GALVO_QA = [["What materials can it mark?", METAL], ["Which metals take color?", COLOR], ["How large can one mark be?", SIZE], ["Can I mark tumblers and rings?", ROTARY], ["What software does it use?", SOFT], ["Does it need a water chiller?", CHILL], ["What do I need to work safely?", SAFE]];
