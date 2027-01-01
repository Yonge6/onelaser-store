import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { t, tf } from "../i18n.js";
import { byHandle, go, img, money, monthlyText, popupLink } from "../lib.js";
import { oncePerFile } from "../picurl.js";
import { useCart } from "../cart.jsx";
import { pairBuy, pickList } from "../addPicked.js";
import { FITS_ASK, MACHINE_FITS, fits, soon } from "../data/site.js";
import { ACCESSORIES, CLOSER, ENGRAVE, FILTRA_FOR, FAMILIES, FREE_SHIP_OVER, MATERIALS, MODES, ROTARIES, ROTARY_SPECS, SHIPS_FREE, VERSION_FOR, companions, sisters, family, part, swatch, UP_TO } from "../data/supplies.js";
import { SHIP_TEXT, SHIP_VARS } from "../data/shipping.js";
import colors from "../data/swatches.json";
import { Icon, Link, QtyStepper } from "../components/ui.jsx";
import Lightbox, { two } from "../components/Lightbox.jsx";
import { SHOP, SHOP_COPY, keepPart, shopData, takePart } from "../shopify/shop.js";
import { askMonth, hasDays, isLive, keepAsking, onlyPressed } from "../shopify/booking.js";
import { previewBar } from "../shopify/preview.js";

/* Product pages for what goes with a machine: a material (sheets in many colours) and an accessory (does it fit my
   machine?). The buy area is the Hydra page's (the user, 12-21: "头部样式应该要和Hydra购买页差不多…整体要看上去是一个网站的";
   its values are src/shopify/pdp.css, docs/machine-page-sample.md): the row of sister products under the menu, white
   pictures with a counter, arrows and a full-screen view, the title, four points, the price between two lines, choice
   cards, the delivery card, one orange Add to Cart with the red "Buy it now" under it, the promise cards under the
   pictures, the bottom bar. Their own: the machine check, the colours, the free-shipping bar, the booking button.
   Facts come from src/data/supplies.js, prices, options and stock from the store, questions and the long description from
   the product itself (window.__OS26__.product, sections/os26-supply.liquid). Kept by scripts/check-buy-pages.mjs. */

/* While these pages are only tried out with "?view=os26-…", a link to another one keeps the new design. */
const trying = () => SHOP && (new URLSearchParams(window.location.search).get("view") || "").startsWith("os26-");
const pageOf = (handle) => `/products/${handle}${trying() ? `?view=os26-${MATERIALS[handle] ? "material" : "accessory"}` : ""}`;
const own = () => shopData().product || {};

/** The products of the same kind (the four acrylics, the rotaries, the FiltraBoxes), in a row under the menu like the machine pages' sizes. */
function Sisters({ handle }) {
  const row = sisters(handle).filter(([h]) => byHandle[h]);
  const box = useRef(null);
  useEffect(() => { const a = box.current?.querySelector(".on"); if (a) box.current.scrollLeft = a.offsetLeft - (box.current.clientWidth - a.offsetWidth) / 2; }, [handle]); // the one shown is in sight on a phone
  if (row.length < 2) return null;
  return <nav className="su-sisters" aria-label={t("More like this")}><div ref={box}><p>{row.map(([h, name]) => <Link key={h} to={pageOf(h)} className={h === handle ? "on" : ""} aria-current={h === handle ? "page" : undefined}>{t(name)}</Link>)}</p></div></nav>;
}

/** The pictures: a strip to swipe (finger or trackpad), arrows, a counter and small ones on a computer; a click shows one full
    screen. first: changes when another option is chosen, and the strip starts over with that option's picture. */
function Stage({ photos, first, name }) {
  const strip = useRef(null), thumbs = useRef(null);
  const [at, setAt] = useState(0), [open, setOpen] = useState(null);
  const step = () => { const [a, b] = strip.current?.children || []; return b ? b.offsetLeft - a.offsetLeft : 1; };
  const show = (n, smooth = true) => { const i = (n + photos.length) % photos.length; strip.current?.scrollTo({ left: i * step(), behavior: smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" }); };
  useEffect(() => { show(0, false); setAt(0); }, [first]);
  useEffect(() => { const box = thumbs.current, b = box?.children[at]; if (b) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2 }); }, [at]);
  return (
    <div className="ip-stage">
      <div className="ip-stage-view">
        <ul className="su-strip" ref={strip} onScroll={(e) => setAt(Math.min(photos.length - 1, Math.round(e.currentTarget.scrollLeft / step())))}>
          {photos.map((p, i) => <li key={p}><button type="button" aria-label={tf("Enlarge image {n}", { n: i + 1 })} onClick={() => setOpen(i)}><img src={img(p, 1400)} alt={i ? "" : name} loading={i ? "lazy" : undefined} /></button></li>)}
        </ul>
        {photos.length > 1 && <>
          <span className="su-count" aria-hidden="true">{two(at + 1)} / {two(photos.length)}</span>
          <button type="button" className="ip-arrow prev" aria-label={t("Previous image")} onClick={() => show(at - 1)}><Icon name="chevron" size={20} /></button>
          <button type="button" className="ip-arrow next" aria-label={t("Next image")} onClick={() => show(at + 1)}><Icon name="chevron" size={20} /></button>
        </>}
        <span className="su-lens" aria-hidden="true"><Icon name="search" size={20} /></span>
      </div>
      {photos.length > 1 && <div className="ip-thumbs" ref={thumbs}>
        {photos.map((p, i) => <button key={p} type="button" className={i === at ? "on" : ""} aria-label={tf("Image {n}", { n: i + 1 })} aria-current={i === at || undefined} onClick={() => show(i)}><img src={img(p, 160)} alt="" loading="lazy" /></button>)}
      </div>}
      {open !== null && <Lightbox photos={photos} from={open} name={name} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** The store's title as it is; a size (12" × 12") or "1-on-1" never breaks over two lines. */
const whole = (title) => title.split(/(\d+" × \d+"|\d+-on-\d+)/).map((part, i) => (i % 2 ? <span key={i} className="nb">{part}</span> : part));
/* What it weighs and measures is for the details further down: it is a point only when there is nothing better to say. */
const LATER = ["Weight", "Net weight", "Size", "Size (H × W × D)", "Power"];
const byUse = (facts) => [...facts].sort((a, b) => LATER.includes(a[0]) - LATER.includes(b[0]));
/** Up to four facts, as the machine pages' points: [name, text]. */
const Points = ({ list }) => (list.length ? <ul className="su-points">{list.slice(0, 4).map(([k, v]) => <li key={k}><b>{tf("{x}:", { x: t(k) })}</b> {v}</li>)}</ul> : null);

/** The price between two lines; beside it the price before the saving, or what one sheet of the pack costs. */
/** The version the address names: in the store after "?", in our own preview after the "?" of its "#/products/…" address. */
const askedVariant = () => new URLSearchParams(SHOP ? window.location.search : window.location.hash.split("?")[1] || "").get("variant");

function Cost({ variant, sheet }) {
  const save = variant.compareAt > variant.price ? variant.compareAt - variant.price : 0;
  return (
    <div className="su-price">
      <div><small>{save ? t("Final price") : t("Price")}</small><b>{money(variant.price)}</b>{save > 0 && <span className="su-save">{t("Save")} {money(save)}</span>}</div>
      {save > 0 ? <div><small>{t("Regular price")}</small><s>{money(variant.compareAt)}</s>{sheet != null && <em>{t("Per sheet")} {money(sheet)}</em>}</div> : sheet != null ? <div><small>{t("Per sheet")}</small><span>{money(sheet)}</span></div> : null}
    </div>
  );
}

/** The bottom bar: only while the page's own first button is out of view, under the menu that stays at the top, or under a draft's own bar.
    Looked up each time: the booking app puts a button of its own in there. */
function Bar({ watch, price, line, button }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const place = () => {
      const box = watch.current, b = box?.querySelector(".buy") || box?.querySelector("#appointo-btn, .buy-now") || box;
      if (!b) return;
      const r = b.getBoundingClientRect(), menu = Math.max(0, document.querySelector(".site-header")?.getBoundingClientRect().bottom || 0);
      setOn(r.bottom < menu + 12 || r.top > window.innerHeight - 20 - previewBar());
    };
    const grown = new ResizeObserver(place); // pictures arrive, a version with more lines is picked
    grown.observe(document.body);
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    place();
    return () => { grown.disconnect(); window.removeEventListener("scroll", place); window.removeEventListener("resize", place); };
  }, [watch]);
  if (!on) return null;
  return (
    <div className="ip-bar su-bar"><div>
      <p><b>{price}</b><span>{line}</span></p>
      {button}
    </div></div>
  );
}

/** Shipping and returns, on the machine pages' card. lead: the product's own ship time instead of the store's usual one;
    final: final sale, and nothing is shipped (software, training). children: the acrylics' way to free shipping. */
function Shipping({ free, lead, final, children }) {
  const terms = <Link href="/policies/refund-policy">{t("Refund Policy")}</Link>;
  if (final) return <div className="su-deliv"><Icon name="shield" size={22} /><div><p><b>{t("Final sale: this can't be returned.")}</b></p><p>{terms}</p></div></div>;
  return (
    <div className="su-deliv">
      <Icon name="truck" size={22} />
      <div>
        <p><b>{t("Shipping & delivery")}</b></p>
        <p><strong>{lead ? t(lead) : tf(SHIP_TEXT.lower48[1], SHIP_VARS)}</strong></p>
        <p>{free}</p>
        {children}
        <p className="su-deliv-end">{t(SHOP_COPY.returnsPromise)} {terms}</p>
      </div>
    </div>
  );
}

/** "Safe & secure checkout" with the ways to pay the store takes, as on the machine pages. */
const Pay = () => <div className="su-pay"><p>{t("Safe & secure checkout")}</p>{own().pay?.length > 0 && <ul>{own().pay.map((svg) => <li key={svg} dangerouslySetInnerHTML={{ __html: svg }} />)}</ul>}</div>;

/** Under the pictures: talk to us, one more thing worth a look, and what the store stands for. */
/* second: one more button, only where it helps with this very product. Not "See all accessories": it leads away from what is
   being read here, and the line above the title already goes there (the user, 12-23: "这里放这个不合适"). */
function Promises({ second, final }) {
  return (
    <div className="su-assure">
      <div className="su-assure-acts">
        <a {...popupLink("book", {}, "#/pages/sales-consultation")} className="main"><Icon name="phone" size={20} /><span>{t("Book a free call")}</span></a>
        {second && <Link to={second[0]}><Icon name={second[1]} size={20} /><span>{t(second[2])}</span></Link>}
      </div>
      <ul>{[
        final ? ["/policies/refund-policy", "refresh", "Final sale", "See the refund policy"] : ["/policies/refund-policy", "refresh", "30-Day Returns", "See terms and fees"],
        !final && ["/policies/shipping-policy", "truck", "Shipping", "See times and areas"],
        ["contact", "headset", "U.S.-based support", "(626) 800-4130"],
      ].filter(Boolean).map(([href, name, title, sub]) => <li key={title}><Link {...(href === "contact" ? { to: "/pages/contact-us" } : { href })}><i><Icon name={name} size={20} /></i><b>{t(title)}</b><small>{t(sub)}</small></Link></li>)}</ul>
    </div>
  );
}

/* The same monthly estimate as before, from $1,000. Under it the live pages still offer to pay over time (Affirm from
   $50): a link to the financing page, no figure. */
const Monthly = ({ amount }) => (amount < 50 ? null : <div className="su-month">
  {amount >= 1000 && <p>{t("or")} <b>{monthlyText(amount)}</b>{t("/mo for 24 months (est. 15% APR)")}</p>}
  <Link to="/pages/financing">{t("Prequalify or view other financing options")}</Link></div>);

/** The product's own questions and long description, as written in the store. */
/** A fact's value in the visitor's language; "Up to 4.5×" is one sentence with any figure in it. */
const fact = (v) => (UP_TO.test(v) ? tf("Up to {x}", { x: v.slice(6) }) : t(v));

function More({ children }) {
  const { faq = [], desc = "" } = own();
  return (
    <>
      {children}
      {faq.length > 0 && <section className="su-sec"><h2>{t("Good answers before you commit.")}</h2><div className="su-faq">{faq.map((f) => <details key={f.q}><summary>{f.q}<Icon name="chevron" size={18} /></summary><p>{f.a}</p></details>)}</div></section>}
      {desc && <section className="su-sec"><details className="su-desc" open={desc.replace(/<[^>]+>/g, "").length < 900 || undefined}><summary>{t("Full description")}<Icon name="chevron" size={18} /></summary><div dangerouslySetInnerHTML={{ __html: desc.replace(/<img(?![^>]*\ssrc=)[^>]*>/gi, "") }} /></details></section>}
    </>
  );
}

// the store's address first: it is the one the page was drawn with (sections/os26-supply.liquid), so the picture is not fetched and painted again
const pictureOf = (v) => own().pics?.[v.id] || v.image || null;

function Material({ product }) {
  const m = MATERIALS[product.handle];
  const { add, held, gone = () => false, onArrival } = useCart();
  /* Colours in the order of their family, light to dark inside it. */
  const list = useMemo(() => {
    const light = (v) => { const h = colors[v.id]; return h ? [1, 3, 5].reduce((s, i) => s + parseInt(h.slice(i, i + 2), 16), 0) : 0; };
    const rank = (v) => FAMILIES.findIndex(([k]) => k === family(v.title, colors[v.id]));
    return [...product.variants].sort((a, b) => rank(a) - rank(b) || light(b) - light(a));
  }, [product]);
  const groups = FAMILIES.map(([k, label]) => [k, label, list.filter((v) => family(v.title, colors[v.id]) === k).length]).filter((g) => g[2]);
  const asked = askedVariant();
  const [id, setId] = useState(() => (product.variants.find((v) => v.id === asked) || product.variants.find((v) => v.available) || product.variants[0]).id);
  const [qty, setQty] = useState(1);
  const [many, setMany] = useState(false);
  const [picks, showPicks] = useState({}); // option id → packs, while several colours are being picked
  const keep = useRef(null); // the same list as it is this very moment (src/addPicked.js)
  const picked = (keep.current ||= pickList(showPicks));
  useEffect(() => onArrival?.(picked.arrived), [onArrival]); // colours still to be added: the cart is not opened yet
  const [group, setGroup] = useState("");
  const [busy, setBusy] = useState(false);
  const btn = useRef(null);
  const variant = product.variants.find((v) => v.id === id);
  const photos = oncePerFile([pictureOf(variant), ...(m.photos || []), ...(m.photos ? [] : product.images.slice(0, 4))]);

  const choose = (v) => {
    setId(v.id);
    if (many && v.available) picked.edit((p) => { const n = { ...p }; if (n[v.id]) delete n[v.id]; else n[v.id] = 1; return n; });
    if (SHOP) { const u = new URL(window.location.href); u.searchParams.set("variant", v.id); window.history.replaceState(window.history.state, "", u); }
  };
  const several = () => { setMany(!many); picked.edit(!many && variant.available ? { [id]: qty } : {}); };
  const chosen = many ? Object.entries(picks).map(([k, n]) => [product.variants.find((v) => v.id === k), n]) : [[variant, qty]];
  const packs = chosen.reduce((s, [, n]) => s + n, 0);
  const packsText = packs === 1 ? t("1 pack") : tf("{n} packs", { n: packs });
  const total = chosen.reduce((s, [v, n]) => s + v.price * n, 0);
  const ready = packs > 0 && chosen.every(([v]) => v.available) && !busy;

  const commit = async (thenCheckout) => {
    setBusy(true);
    let all;
    if (many) all = await picked.send({ add: (k, n, more) => add(product.handle, k, n, more), gone });
    else { all = !!(await add(product.handle, variant.id, qty)); if (all || gone(variant.id)) setQty(1); } // not added: the number the visitor chose stays
    setBusy(false);
    if (all && thenCheckout === true) go("/checkout");
  };

  /* Free shipping: checked in the store's shipping calculator for acrylic only, so only acrylic counts and shows it. */
  const acrylics = Object.keys(MATERIALS).filter((h) => MATERIALS[h].group === "acrylic" && byHandle[h]).flatMap((h) => byHandle[h].variants);
  const sum = m.group === "acrylic" ? acrylics.reduce((s, v) => s + held([v.id]) * v.price, 0) + chosen.reduce((s, [v, n]) => s + (gone(v.id) ? 0 : v.price * n), 0) : 0; // in the cart, and what this click would add
  const more = Math.ceil((FREE_SHIP_OVER - sum) / variant.price);
  const label = !variant.available && !many ? t("Sold Out") : busy ? t("Adding…") : many && !packs ? t("Pick your colors") : t("Add to Cart");
  const button = <button type="button" className="buy" disabled={!ready} onClick={() => commit(false)}>{label}</button>;

  const table = <table><thead><tr><th scope="col">{t("Job")}</th><th scope="col">{t("Laser speed")}</th><th scope="col">{t("Laser power")}</th></tr></thead><tbody>
                <tr><th scope="row">{t("Engrave")}<small>{ENGRAVE[2]}</small></th><td>{ENGRAVE[0]}</td><td>{ENGRAVE[1]}</td></tr>
                {m.settings.cut && <tr><th scope="row">{t("Cut through")}<small>{m.settings.cut[0]}</small></th><td>{m.settings.cut[1]}</td><td>{m.settings.cut[2]}</td></tr>}
              </tbody></table>;
  const notes = <div className="su-set-note"><p>{t(m.tip)}</p><p>{t("Every machine and wattage is a little different, so adjust from here.")}</p><Link to="/wiki/materials">{t("Settings for every material")}</Link></div>;

  return (
    <div className="su">
      <Sisters handle={product.handle} />
      <section className="ip">
        <div className="su-side">
          <Stage photos={photos} first={id} name={`${m.name}, ${variant.title}`} />
          <Promises second={["/wiki/materials", "bolt", "Settings for every material"]} />
        </div>
        <div className="ip-col">
          <p className="su-crumb"><Link to="/collections/materials">{t("Materials")}</Link> / <Link to={`/collections/${m.group}`}>{m.group === "acrylic" ? t("Acrylic") : t("Leatherette")}</Link></p>
          <h1>{whole(product.title || m.name)}</h1>
          <Points list={[["Finish", t(m.line)], ["Sheet size", [m.size, m.thick].filter(Boolean).join(", ")], ["In the pack", tf("{n} sheets", { n: m.sheets })], ["Good for", t(m.uses)]]} />
          <Cost variant={variant} sheet={variant.price / m.sheets} />
          <Monthly amount={total} />

          <div className="ip-label su-color"><span>{t("Color")}: <b>{variant.title}</b>{!variant.available && <i> ({t("Sold Out")})</i>}</span><button type="button" aria-pressed={many} disabled={busy} onClick={several}>{many ? t("Just one color") : t("Mix colors")}</button></div>
          {groups.length > 2 && list.length > 10 && <div className="su-fams">
            {[["", tf("All {n}", { n: list.length })], ...groups.map(([k, l]) => [k, t(l)])].map(([k, l]) => <button key={k} type="button" aria-pressed={group === k} onClick={() => setGroup(k)}>{l}</button>)}
          </div>}
          <div className="su-swatches">
            {list.filter((v) => !group || family(v.title, colors[v.id]) === group).map((v) => {
              const on = many ? !!picks[v.id] : v.id === id;
              return <button key={v.id} type="button" title={v.title} aria-label={v.available ? v.title : `${v.title} (${t("Sold Out")})`} aria-pressed={on} className={v.available ? "" : "out"} style={{ background: colors[v.id] }} disabled={busy} onClick={() => choose(v)}><img src={swatch(pictureOf(v), m.group, 160)} alt="" loading="lazy" />{on && <Icon name="check" size={18} />}</button>;
            })}
          </div>

          {many && packs > 0 && <ul className="su-picks">{chosen.map(([v, n]) => <li key={v.id}><img src={swatch(pictureOf(v), m.group, 96)} alt="" /><span>{v.title}</span><QtyStepper value={n} min={0} disabled={busy} onChange={(q) => picked.edit((p) => { const x = { ...p }; if (q) x[v.id] = q; else delete x[v.id]; return x; })} /></li>)}</ul>}

          <Shipping free={m.group === "acrylic" ? tf("Acrylic orders over {price} ship free in the lower 48 states.", { price: `$${FREE_SHIP_OVER}` }) : t("Shipping is calculated at checkout.")}>
            {m.group === "acrylic" && variant.price > 0 && <div className="su-free">
              <p>{more > 0 ? (more === 1 ? t("Add 1 more pack and it all ships free.") : tf("Add {n} more packs and it all ships free.", { n: more })) : t("Your acrylic ships free.")}</p>
              <i><b style={{ width: `${Math.min(100, Math.round((sum / FREE_SHIP_OVER) * 100))}%` }} /></i>
            </div>}
          </Shipping>

          {(many || qty > 1) && packs > 0 && <p className="su-total"><span>{packsText}</span><b>{money(total)}</b></p>}
          <div className="su-add" ref={btn}>
            {!many && <QtyStepper value={qty} min={1} disabled={busy} onChange={setQty} />}
            {button}
            {ready && <button type="button" className="buy-now" onClick={() => commit(true)}>{t("Buy it now")}</button>}
          </div>
          {(packs ? total : variant.price) > 0 && <Pay />}
        </div>
      </section>

      <div className="su-more container">
        <More>
          {m.makes && <section className="su-sec">
            <h2>{t("What you can make")}</h2>
            <ul className={`su-makes${{ 8: " four", 10: " five" }[m.makes.tiles.length] || ""}`}>{m.makes.tiles.map(([label, box]) => <li key={label}><img src={part(m.makes.src, box)} alt="" width={box[2]} height={box[3]} loading="lazy" /><h3>{t(label)}</h3></li>)}</ul>
          </section>}
          <section className="su-sec">
            <h2>{t("Laser settings to start with")}</h2>
            <div className="su-set">
              {m.sides ? <><div>{table}{notes}</div><ul className="su-sides">{m.sides.tiles.map(([label, box]) => <li key={label}><img src={part(m.sides.src, box)} alt="" width={box[2]} height={box[3]} loading="lazy" /><span>{t(label)}</span></li>)}</ul></> : <>{table}{notes}</>}
            </div>
          </section>
          <section className="su-sec">
            <h2>{t("Details")}</h2>
            <div className={m.stack ? "su-facts" : ""}>
            {m.stack && <img src={m.stack} alt="" loading="lazy" />}
            <dl className="su-dl">
              {[["Material", t(m.made)], ["Finish", t(m.finish)], ["Backing", m.back && t(m.back)], ["Sheet size", m.size], ["Thickness", m.thick], ["In the pack", tf("{n} sheets", { n: m.sheets })], ["Good for", t(m.uses)]].filter((r) => r[1]).map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{v}</dd></div>)}
            </dl>
            </div>
          </section>
        </More>
      </div>
      <Bar watch={btn} price={money(many || packs ? total : variant.price)} line={many ? packsText : variant.title} button={button} />
    </div>
  );
}

/* The four ways the rotary axis holds a piece, as line drawings: the piece in gray, what holds it in red. */
const DRAW = {
  roller: <><path className="pc" d="M30 24h52l8 4v20l-8 4H30z" /><rect x="16" y="10" width="88" height="10" rx="5" /><rect x="16" y="56" width="88" height="10" rx="5" /><path d="M10 8v60M110 8v60" /></>,
  chuck: <><path className="pc" d="M46 20h52l6 6v20l-6 6H46z" /><rect x="16" y="14" width="16" height="44" rx="3" /><path d="M32 22h14M32 50h14M24 58v10M12 68h26" /></>,
  sphere: <><circle className="pc" cx="60" cy="30" r="21" /><path d="M40 46c6 8 12 11 20 11s14-3 20-11M60 57v11M40 68h40" /></>,
  ring: <><circle className="pc" cx="62" cy="32" r="22" /><circle className="pc" cx="62" cy="32" r="15" /><path d="M20 32h27M77 32h8M20 20v24M20 44v24M10 68h22" /></>,
};
const MINE = "os26-my-machine";
const mine = () => { try { const k = localStorage.getItem(MINE); return MACHINE_FITS.some((m) => m[0] === k) ? k : ""; } catch { return ""; } };
/** "yes", "no" or "ask" (the team has not confirmed it yet); "" while no machine is picked. */
/* A product booked through the store's booking app (Appointo; ACCESSORIES[handle].booked): as on the live page, one
   button, "Schedule Your Time", and no add to cart or buy now: the app opens its calendar from it and puts the booked
   time in the cart itself. The app turns the element ".appointo-custom-btn" into its own button (#appointo-btn) once, when
   it reads the page, so that element lives outside React: drawn ahead of time (sections/os26-supply.liquid,
   data-os26-keep="booking-btn") and moved in here as it is, still wired, or written here when there was none. Should the
   app have missed it and made its own floating button (hidden, shop.css), a click here opens the calendar through that.
   Kept by scripts/check-booking-popup.mjs. */
const openBooking = (e) => {
  if (e?.target?.closest?.("#appointo-btn")) return; // the app's own button: it opens the calendar itself
  wish();
};
let wish = () => {}; // opens the calendar, now or as soon as it can: set by BookButton while it is on the page
/* The app's button is a plain <div>: made reachable and usable from the keyboard like a button, and its English label
   (the app writes it again after loading its calendar) shown in the page's language, as the bottom bar's. */
const labelBooking = (el) => {
  const b = el?.querySelector("#appointo-btn, .appointo-custom-btn");
  if (!b) return;
  if (!b.hasAttribute("role")) { b.setAttribute("role", "button"); b.tabIndex = 0; }
  const now = b.textContent.trim();
  if ((now === "Schedule Your Time" || now === b.dataset.os26Label) && now !== t("Schedule Your Time")) { b.textContent = t("Schedule Your Time"); b.dataset.os26Label = b.textContent; }
};
const bookingBox = () => document.getElementById("appointo-modal");
const bookingOpen = () => (bookingBox()?.getClientRects().length || 0) > 0;
/* The popup the app opens from that button asks for its days only then, and once. Lost or refused: asked for again (booking.js), with the
   words and the button of the free call's card on top. When the month cannot be asked for by itself, the popup is opened anew. */
function watchPopup(who) {
  let keep = null, note = null, bad = false;
  /* above the calendar; the app has not drawn one yet, or draws its popup again: in the popup's card meanwhile, and looked after below */
  const place = () => {
    const box = bookingBox(), cal = box?.querySelector("#appointo-calendar");
    if (cal) { if (note.nextElementSibling !== cal) cal.before(note); } else if (box && !box.contains(note)) (box.querySelector("#appointo-modal-content") || box).append(note);
  };
  const tell = (x) => {
    bad = x === "slow" || x === "stuck";
    if (!bad) { note?.remove(); return; }
    note ||= Object.assign(document.createElement("div"), { className: "cs-appt-wait" });
    note.setAttribute("role", "status");
    const p = document.createElement("p"), b = document.createElement("button");
    p.textContent = t("That did not load. Check your connection and try again."); b.type = "button"; b.textContent = t("Try again");
    b.addEventListener("click", () => keep?.again());
    note.replaceChildren(p, b);
    place();
  };
  const anew = () => { const shown = bad; bookingBox()?.querySelector(".appointo-close")?.click(); document.getElementById("appointo-btn")?.click(); if (shown) tell("slow"); };
  const timer = setInterval(() => {
    const on = bookingOpen();
    if (on && !keep) keep = keepAsking({ who, here: (stood) => !bookingOpen() || hasDays(bookingBox(), stood, who), ask: (again) => { if (again) anew(); }, month: () => askMonth(bookingBox()), tell, asked: true });
    else if (!on && keep) { keep.stop(); keep = null; bad = false; note?.remove(); }
    else if (on && bad) place();
  }, 300);
  return () => { clearInterval(timer); keep?.stop(); note?.remove(); };
}
function BookButton({ handle }) {
  const host = useRef(null);
  useLayoutEffect(() => {
    const el = host.current;
    if (!el || !SHOP) return undefined;
    const pre = takePart("booking-btn");
    const plain = () => {
      const b = document.createElement("div");
      b.classList.add("appointo-custom-btn", "buy-now");
      b.dataset.appointoProductHandle = handle;
      b.textContent = t("Schedule Your Time");
      el.replaceChildren(b);
    };
    if (pre) el.append(...pre.childNodes); else plain();
    const key = (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("#appointo-btn, .appointo-custom-btn")) { e.preventDefault(); e.target.click(); } };
    /* came here to book (bookingUrl, src/data/supplies.js: cart suggestions, home, assistant): the calendar opens as soon
       as the app has made its button, once */
    /* the app may leave our place alone and make a button of its own elsewhere: that one opens the calendar too (openBooking) */
    const usable = () => { const b = el.querySelector("#appointo-btn") || document.getElementById("appointo-btn"); return b && b.style.opacity !== "0.5" ? b : null; };
    let tapped = null, at = 0, opening = 0, until = 0;
    /* wanted until the calendar really stands open: a first press can come to nothing (the app still on its way), then it is pressed again */
    const openIt = () => {
      if (window.location.hash !== "#book" && Date.now() > until) { clearInterval(opening); return; } // the visitor went on to another part of the page
      if (bookingOpen()) {
        clearInterval(opening);
        if (window.location.hash === "#book") window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
        return;
      }
      const b = usable();
      if (!b || !isLive(handle) || (b === tapped && Date.now() - at < 5000)) return;
      tapped = b; at = Date.now();
      b.click();
    };
    const ready = () => labelBooking(el);
    const watch = new MutationObserver(ready);
    watch.observe(el, { childList: true, subtree: true });
    ready();
    el.addEventListener("keydown", key);
    /* the app's answer was refused or lost: asked again (booking.js), or the button would do nothing. Until its calendar is loaded the app
       keeps its button half faded. */
    const keep = keepAsking({ who: handle, redo: true, here: () => bookingOpen() || !isLive(handle) || !!usable(), ask: (again) => { if (again) plain(); window.onRefreshAppointoWidget(); }, asked: !!pre });
    /* Every way to the calendar (the button, the bottom bar, a link to "#book" from another page or from this one's side cart) comes through
       here. A press before the button is ready is kept for half a minute; a link counts
       as long as the address says "#book" (gone back: no calendar pops up any more). After the free call's popup was open on this page the app serves the
       call (isLive, booking.js), our button opens nothing, and asked again the app would draw the training's calendar into the button's own
       place: the page starts anew and opens it. Only when it is asked for, so what was typed in the call's popup stays until then. */
    const start = (link) => { until = link ? 0 : Date.now() + 30000; tapped = null; clearInterval(opening); opening = setInterval(openIt, 250); openIt(); };
    wish = (link) => {
      if (!isLive(handle)) {
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search + "#book");
        window.location.reload();
        return;
      }
      start(link === true);
    };
    const gate = onlyPressed();
    const take = (e) => { // the app's own button: pressed while it can open nothing, the press is kept
      if (!e.target.closest?.("#appointo-btn")) return;
      if (isLive(handle) && usable()) { gate.press(); return; }
      e.preventDefault(); e.stopImmediatePropagation();
      wish();
    };
    document.addEventListener("click", take, true);
    const sent = () => { if (window.location.hash !== "#book") return; document.querySelector("cart-drawer.active")?.close?.(); wish(true); };
    window.addEventListener("hashchange", sent);
    if (window.location.hash === "#book") start(true); // never a new page from here: it could go round in circles
    const paid = watchPopup(handle);
    return () => { gate.stop(); keep.stop(); paid(); clearInterval(opening); document.removeEventListener("click", take, true); window.removeEventListener("hashchange", sent); wish = () => {}; watch.disconnect(); el.removeEventListener("keydown", key); const held = document.createElement("div"); held.append(...el.childNodes); keepPart("booking-btn", held); };
  }, [handle]);
  useEffect(() => labelBooking(host.current)); // a language picked later: drawn again in it
  if (!SHOP) return <div className="su-add su-book"><button type="button" className="buy-now">{t("Schedule Your Time")}</button></div>;
  return <div className="su-add su-book" ref={host} onClick={openBooking} />;
}

const fitOf = (handle, machine) => (!machine ? "" : FITS_ASK.includes(handle) ? "ask" : (fits[handle] || []).includes(machine) ? "yes" : fits[handle] ? "no" : "ask");

function Accessory({ product }) {
  const r = ROTARIES[product.handle];
  const name = r?.name || product.name;
  const { add, gone = () => false, holds, look, onArrival } = useCart();
  const [machine, setMachine0] = useState(mine);
  const setMachine = (k) => { setLost(""); setNeedId(""); setMachine0(k); try { localStorage.setItem(MINE, k); } catch { /* only not remembered */ } };
  const [picked, setPicked0] = useState(askedVariant); // a version the address names (a search find, a shared link)
  // the address follows the choice, so a reload or a shared link shows the same version
  const setPicked = (v) => { setLost(""); setPicked0(v); if (SHOP) { const u = new URL(window.location.href); if (v) u.searchParams.set("variant", v); else u.searchParams.delete("variant"); window.history.replaceState(window.history.state, "", u); } };
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const btn = useRef(null);
  const suits = (VERSION_FOR[product.handle]?.[machine] || []).map((x) => product.variants.find((v) => v.title === x)).filter(Boolean); // the versions made for this machine, the one to start on first
  const forMine = suits.find((v) => v.available) || suits[0];
  const variant = product.variants.find((v) => v.id === picked) || forMine || product.variants.find((v) => v.available) || product.variants[0];
  // every picture the store has for this product (window.__OS26__.product.images), as the live page shows them
  const pics = own().handle === product.handle && own().images?.length ? own().images : product.images;
  const photos = oncePerFile([variant.title ? pictureOf(variant) : null, ...pics]);
  const other = !!forMine && !suits.includes(variant); // made for this machine, but in another version than the one shown
  const fit = other ? "no" : fitOf(product.handle, machine);
  const label = MACHINE_FITS.find((m) => m[0] === machine)?.[1];
  const a = ACCESSORIES[product.handle] || {};
  /* What goes with it can be ticked and is bought with the same press (the user, 12-23); not ticked by itself. Both go
     through pairBuy (src/addPicked.js): it knows what is in the cart already, and a press sends only what is missing. */
  const need = a.needs && byHandle[a.needs[0]];
  const needs = need ? companions(product.handle, need, machine) : []; // the versions of it that go with this item (src/data/supplies.js)
  const [needId, setNeedId] = useState("");
  const inStock = (v) => !!v && v.available && !gone(v.id); // gone: the store just refused it for lack of stock
  const needV = needs.find((v) => v.id === needId) || needs.find(inStock) || needs[0];
  const [withIt, setWithIt] = useState(false);
  const [lost, setLost] = useState(""); // the name of what sold out while the item itself went in
  const [, showInside] = useState(null);
  const keep = useRef(null);
  const buy = (keep.current ||= pairBuy(showInside));
  useEffect(() => onArrival?.(buy.arrived), [onArrival]);
  useEffect(() => { buy.check(holds); }); // drawn again whenever the cart changes: what was taken out of it is to be added again
  const both = withIt && inStock(needV);
  buy.wish([[variant.id, qty], ...(both ? [[needV.id, 1]] : [])]);
  const rest = buy.rest();
  const done = !busy && !rest.length; // all of it is in the cart: the buttons lead there
  const left = !busy && !done && buy.begun() ? rest : null; // some of it is
  const total = left ? left.reduce((s, [k, n]) => s + (k === String(needV?.id) ? needV.price : variant.price) * n, 0) : variant.price * qty + (both ? needV.price : 0);
  const change = (f) => (v) => { setLost(""); f(v); };
  const commit = async (thenCheckout) => {
    if (done && !thenCheckout) { go("/cart"); return; }
    setBusy(true);
    const end = await buy.send({ add: (k, n, more) => add(k === String(needV?.id) ? need.handle : product.handle, k, n, more), gone, holds, look });
    setLost(end === "alone" ? need.name : "");
    if (end) setWithIt(false);
    if (end && end !== "alone") setQty(1);
    setBusy(false);
    if (thenCheckout && end === "paid") go("/checkout");
    if (thenCheckout && end === "unread") go("/cart");
  };
  const wait = soon(product.handle); // not for sale yet, opened with this page's template: it says so, with no way to pay
  const ready = !wait && (done || inStock(variant)) && !busy;
  const button = a.booked ? <button type="button" className="buy-now" onClick={() => openBooking()}>{t("Schedule Your Time")}</button>
    : <button type="button" className="buy" disabled={!ready} onClick={() => commit(false)}>{wait ? t("Coming soon") : busy ? t("Adding…") : done ? t("View cart") : !inStock(variant) ? t("Sold Out") : t("Add to Cart")}</button>;
  const specs = [...(a.specs || []), ...(Object.entries(a.version || {}).find(([k]) => variant.title?.startsWith(k))?.[1] || [])];
  const filtra = FILTRA_FOR[product.handle] ? Object.keys(FILTRA_FOR).filter((h) => byHandle[h]) : [];
  const others = r ? Object.keys(ROTARIES).filter((h) => byHandle[h]) : [];
  const multi = product.handle === "multi-function-rotary-axis-57-motor";

  return (
    <div className="su">
      <Sisters handle={product.handle} />
      <section className="ip">
        <div className="su-side">
          <Stage photos={photos} first={variant.id} name={name} />
          <Promises final={a.final} />
        </div>
        <div className="ip-col">
          <p className="su-crumb"><Link to="/collections/accessories">{t("Accessories")}</Link>{r && <> / <Link to="/collections/rotary">{t("Rotary attachments")}</Link></>}</p>
          <h1>{whole(product.title || name)}</h1>
          <p className="su-line">{t(r?.line || product.tagline)}</p>
          <Points list={byUse(multi ? ROTARY_SPECS : specs).map(([k, v]) => [k, fact(v)])} />
          <Cost variant={variant} />
          {!wait && <Monthly amount={total} />}

          {a.works ? <p className="su-fit info"><Icon name="check" size={20} /><span>{t(a.works)}{need && !a.needs[1] && <> <Link to={pageOf(need.handle)}>{tf("See the {name}", { name: need.name })}</Link></>}</span></p> : <>
          <div className="ip-label"><span>{t("Which machine do you have?")}</span></div>
          <div className="su-types" role="group" aria-label={t("Which machine do you have?")}>{MACHINE_FITS.map(([k, l]) => <button key={k} type="button" aria-pressed={k === machine} className={k === machine ? "on" : ""} disabled={busy} onClick={() => { setMachine(k === machine ? "" : k); const made = k !== machine && VERSION_FOR[product.handle]?.[k]; if (made && !made.includes(variant.title)) setPicked(null); /* a version that fits stays; only where we know the version for each machine: a chosen C150 tube must not turn into a C100 */ }}>{t(l)}</button>)}</div>
          <div aria-live="polite">{fit && <p className={`su-fit ${fit}`}><Icon name={fit === "yes" ? "check" : fit === "no" ? "close" : "help"} size={20} /><span>
            {other ? tf("This version doesn't fit {machine}. Pick {version}.", { machine: t(label), version: forMine.title }) : fit === "yes" ? tf("Fits your {machine}.", { machine: t(label) }) : fit === "no" ? tf("Doesn't fit {machine}.", { machine: t(label) }) : tf("We're not sure about {machine}. Ask us before you order.", { machine: t(label) })}
            {fit === "no" && machine === "vertigo" && r && ` ${t("VertiGo already has a rotary built in.")}`}
            {fit !== "yes" && <> <Link to="/pages/sales-consultation">{t("Ask an expert")}</Link></>}
          </span></p>}</div></>}

          {product.variants.length > 1 && <>
            <div className="ip-label"><span>{t(product.optionName || "Version")}</span></div>
            <div className="su-types cards">{product.variants.map((v) => <button key={v.id} type="button" aria-pressed={v.id === variant.id} className={v.id === variant.id ? "on" : ""} disabled={busy} onClick={() => setPicked(v.id)}>{v.title}</button>)}</div>
          </>}

          {!wait && <Shipping free={SHIPS_FREE.includes(product.handle) ? t("Ships free in the lower 48 states.") : t("Shipping is calculated at checkout.")} lead={a.lead} final={a.final} />}
          {needV && a.needs[1] && <>
            <div className="ip-label"><span>{t("Goes with it")}</span></div>
            <label className={`su-need${both ? " on" : ""}`}>
              {!wait && inStock(variant) && inStock(needV) && <input type="checkbox" checked={withIt} disabled={busy} onChange={(e) => change(setWithIt)(e.target.checked)} />}
              <img src={img(need.images[0], 240)} alt="" loading="lazy" /><span><b>{need.name}</b><small>{t(a.needs[1])} <Link to={pageOf(need.handle)}>{t("View details")}</Link></small></span><em>{inStock(needV) ? money(needV.price) : t("Sold Out")}</em>
            </label>
            {needs.length > 1 && <label className="su-need-v"><span>{t(need.optionName || "Version")}</span><select value={needV.id} disabled={busy} onChange={(e) => change(setNeedId)(e.target.value)}>{needs.map((v) => <option key={v.id} value={v.id} disabled={!inStock(v)}>{v.title} · {inStock(v) ? money(v.price) : t("Sold Out")}</option>)}</select></label>}
          </>}

          {a.booked ? <div ref={btn}><BookButton handle={product.handle} /></div> : <>
          {(qty > 1 || both || left) && <p className="su-total"><span>{both || left ? t("Total") : tf("Quantity {n}", { n: qty })}{both && !left && <small>{money(variant.price * qty)} + {money(needV.price)}</small>}</span><b>{money(total)}</b></p>}
          <p className="su-alone" role="status">{done && (lost ? tf("This item is in your cart. {name} just sold out, so we left it out.", { name: lost }) : t("Added to your cart."))}</p>
          <div className="su-add" ref={btn}>
            {!wait && <QtyStepper value={qty} min={1} disabled={busy} onChange={change(setQty)} />}
            {button}
            {ready && <button type="button" className="buy-now" onClick={() => commit(true)}>{done ? t("Check out") : t("Buy it now")}</button>}
          </div></>}
          {variant.price > 0 && !wait && <Pay />}
          {a.trust && <ul className="su-trust">{a.trust.map(([icon, text, to]) => {
            const inner = <><img src={`https://www.1laser.com/cdn/shop/files/${icon}?width=80`} alt="" width="32" height="32" loading="lazy" /><span>{t(text)}</span></>;
            return <li key={icon}>{to ? <Link to={to}>{inner}</Link> : inner}</li>;
          })}</ul>}
        </div>
      </section>

      <div className="su-more container">
        <More>
          {multi && <section className="su-sec">
            <h2>{t("One rotary, four ways to hold a piece")}</h2>
            <ul className="su-modes">{MODES.map(([k, title, text]) => <li key={k}><svg viewBox="0 0 120 76" aria-hidden="true">{DRAW[k]}</svg><h3>{t(title)}</h3><p>{t(text)}</p></li>)}</ul>
          </section>}
          {multi && <section className="su-sec">
            <h2>{t("A closer look")}</h2>
            <ul className="su-close">{CLOSER.map(([title, text, src, box]) => <li key={title}><img src={part(src, box)} alt="" width={box[2]} height={box[3]} loading="lazy" /><h3>{t(title)}</h3><p>{t(text)}</p></li>)}</ul>
          </section>}
          {multi && <section className="su-sec">
            <h2>{t("Details")}</h2>
            <dl className="su-dl">{ROTARY_SPECS.map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{t(v)}</dd></div>)}</dl>
          </section>}
          {specs.length > 0 && <section className="su-sec">
            <h2>{t("Details")}</h2>
            <dl className="su-dl">{specs.map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{fact(v)}</dd></div>)}{a.box && <div><dt>{t("In the box")}</dt><dd>{t(a.box)}</dd></div>}</dl>
            {a.note && <p className="su-note">{t(a.note)}</p>}
          </section>}
          {a.video && <section className="su-sec">
            <h2>{t("See it at work")}</h2>
            <ul className="su-video">{a.video.map(([title, src, poster]) => <li key={src}><video src={src} poster={poster} controls playsInline preload="none" aria-label={title} /></li>)}</ul>
            <p className="su-note">{tf("Videos by {name}", { name: "@makingathome" })}</p>
          </section>}
          {filtra.length > 1 && <section className="su-sec">
            <h2>{t("Which FiltraBox is right for you?")}</h2>
            <ul className="su-rot four">{filtra.map((h) => {
              const p = byHandle[h], here = h === product.handle, row = (k) => ACCESSORIES[h].specs.find((r) => r[0] === k)?.[1];
              return <li key={h} className={here ? "here" : ""}>
                <Link to={pageOf(h)} className="su-rot-pic" tabIndex={-1} aria-hidden="true"><img src={img(p.images[0], 400)} alt="" loading="lazy" /></Link>
                <h3>{here ? p.name.split(" – ")[0] : <Link to={pageOf(h)}>{p.name.split(" – ")[0]}</Link>}</h3>
                <p className="su-rot-price">{here ? <em>{t("This one")}</em> : null}{money(p.price)}</p>
                <dl><div><dt>{t("Duty")}</dt><dd>{t(FILTRA_FOR[h][0])}</dd></div><div><dt>{t("Good for")}</dt><dd>{t(FILTRA_FOR[h][1])}</dd></div>{row("Airflow") && <div><dt>{t("Airflow")}</dt><dd>{row("Airflow")}</dd></div>}{row("Noise") && <div><dt>{t("Noise")}</dt><dd>{fact(row("Noise"))}</dd></div>}</dl>
              </li>;
            })}</ul>
          </section>}
          {others.length > 1 && <section className="su-sec">
            <h2>{t("Which rotary is right for you?")}</h2>
            <ul className="su-rot">{others.map((h) => {
              const o = ROTARIES[h], p = byHandle[h], f = fitOf(h, machine), here = h === product.handle;
              return <li key={h} className={here ? "here" : ""}>
                <Link to={pageOf(h)} className="su-rot-pic" tabIndex={-1} aria-hidden="true"><img src={img(p.images[0], 400)} alt="" loading="lazy" /></Link>
                <h3>{here ? o.name : <Link to={pageOf(h)}>{o.name}</Link>}</h3>
                <p className="su-rot-price">{here ? <em>{t("This one")}</em> : null}{money(p.price)}</p>
                <dl><div><dt>{t("Holds with")}</dt><dd>{t(o.holds)}</dd></div><div><dt>{t("Good for")}</dt><dd>{t(o.best)}</dd></div>{o.not && <div><dt>{t("Not for")}</dt><dd>{t(o.not)}</dd></div>}</dl>
                {f && <p className={`su-rot-fit ${f}`}>{f === "yes" ? t("Fits your machine") : f === "no" ? t("Doesn't fit your machine") : t("Ask us about your machine")}</p>}
              </li>;
            })}</ul>
          </section>}
        </More>
      </div>
      <Bar watch={btn} price={money(total)} line={variant.title || name} button={button} />
    </div>
  );
}

export default function Supply({ handle }) {
  const product = byHandle[handle];
  if (!product) return null;
  const key = SHOP ? handle : `${handle} ${askedVariant() || ""}`; // in our own preview a link to another version of the same product changes only the address
  return MATERIALS[handle] ? <Material key={key} product={product} /> : <Accessory key={key} product={product} />;
}
