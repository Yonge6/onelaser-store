import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { t, tf } from "../i18n.js";
import { byHandle, go, img, monthlyText } from "../lib.js";
import { useCart } from "../cart.jsx";
import { pickList } from "../addPicked.js";
import { FITS_ASK, MACHINE_FITS, fits } from "../data/site.js";
import { ACCESSORIES, CLOSER, ENGRAVE, FILTRA_FOR, FAMILIES, FREE_SHIP_OVER, MATERIALS, MODES, ROTARIES, ROTARY_SPECS, SHIPS_FREE, VERSION_FOR, family, part, swatch } from "../data/supplies.js";
import { SHIP_TEXT, SHIP_VARS } from "../data/shipping.js";
import colors from "../data/swatches.json";
import { Icon, Link, Price, QtyStepper, usd } from "../components/ui.jsx";
import { SHOP, SHOP_COPY, keepPart, shopData, takePart } from "../shopify/shop.js";

/* Product pages for what goes with a machine: a material (sheets in many colours) and an accessory (does it fit my
   machine?). Same frame as the machine page (.ip: gray stage, 464px column, bottom bar). Facts come from
   src/data/supplies.js, prices, options and stock from the store, questions and the long description from the product
   itself (window.__OS26__.product, sections/os26-supply.liquid). No machine selling points and no empty review box. */

/* While these pages are only tried out with "?view=os26-…", a link to another one keeps the new design. */
const trying = () => SHOP && (new URLSearchParams(window.location.search).get("view") || "").startsWith("os26-");
const pageOf = (handle) => `/products/${handle}${trying() ? `?view=os26-${MATERIALS[handle] ? "material" : "accessory"}` : ""}`;
const own = () => shopData().product || {};

function Stage({ photos, at, setAt, name }) {
  const go = (n) => setAt((at + n + photos.length) % photos.length);
  return (
    <div className="ip-stage">
      <div className="ip-stage-view">
        <img src={img(photos[at] || photos[0], 1400)} alt={name} />
        {photos.length > 1 && <>
          <button type="button" className="ip-arrow prev" aria-label={t("Previous image")} onClick={() => go(-1)}><Icon name="chevron" size={20} /></button>
          <button type="button" className="ip-arrow next" aria-label={t("Next image")} onClick={() => go(1)}><Icon name="chevron" size={20} /></button>
        </>}
      </div>
      {photos.length > 1 && <div className="ip-thumbs">
        {photos.map((p, i) => <button key={p} type="button" className={i === at ? "on" : ""} aria-label={tf("Image {n}", { n: i + 1 })} aria-current={i === at || undefined} onClick={() => setAt(i)}><img src={img(p, 160)} alt="" loading="lazy" /></button>)}
      </div>}
    </div>
  );
}

/** The bottom bar: only while the page's own button is out of view. */
function Bar({ watch, name, line, button }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!watch.current) return undefined;
    const io = new IntersectionObserver(([e]) => setOn(!e.isIntersecting));
    io.observe(watch.current);
    return () => io.disconnect();
  }, [watch]);
  if (!on) return null;
  return (
    <div className="ip-bar su-bar">
      <div className="ip-bar-name"><strong>{name}</strong><span>{line}</span></div>
      <div className="ip-bar-btns">{button}</div>
    </div>
  );
}

/** Shipping and returns. lead: the product's own ship time instead of the store's usual one; final: final sale, and
    nothing is shipped (software, training). */
function Shipping({ free, lead, final, secure }) {
  return (
    <ul className="su-notes">
      {secure && <li><Icon name="lock" size={20} /><span>{t("Safe & secure checkout")}</span></li>}
      {!final && <li><Icon name="truck" size={20} /><span><b>{free}</b>{lead ? t(lead) : tf(SHIP_TEXT.lower48[1], SHIP_VARS)}</span></li>}
      <li><Icon name="refresh" size={20} /><span>{final ? t("Final sale: this can't be returned.") : t(SHOP_COPY.returnsPromise)} <Link href="https://www.1laser.com/policies/refund-policy">{t("Refund Policy")}</Link></span></li>
    </ul>
  );
}
/* The same monthly estimate as the machine pages, from $1,000. */
/* Under $1,000 the live pages still offer to pay over time (Affirm from $50): a link to the financing page, no figure. */
const Monthly = ({ amount }) => (amount >= 1000 ? <p className="su-month">{t("or")} <b>{monthlyText(amount)}</b>{t("/mo for 24 months (est. 15% APR)")}</p>
  : amount >= 50 ? <p className="su-month"><Link to="/pages/financing">{t("Prequalify or view other financing options")}</Link></p> : null);

/** The product's own questions and long description, as written in the store. */
/** A fact's value in the visitor's language; "Up to 4.5×" is one sentence with any figure in it. */
const fact = (v) => (v.startsWith("Up to ") && t(v) === v ? tf("Up to {x}", { x: v.slice(6) }) : t(v));

function More({ children }) {
  const { faq = [], desc = "" } = own();
  return (
    <>
      {children}
      {faq.length > 0 && <section className="su-sec"><h2>{t("Common questions")}</h2><div className="su-faq">{faq.map((f) => <details key={f.q}><summary>{f.q}<Icon name="chevron" size={18} /></summary><p>{f.a}</p></details>)}</div></section>}
      {desc && <section className="su-sec"><details className="su-desc" open={desc.replace(/<[^>]+>/g, "").length < 900 || undefined}><summary>{t("Full description")}<Icon name="chevron" size={18} /></summary><div dangerouslySetInnerHTML={{ __html: desc.replace(/<img(?![^>]*\ssrc=)[^>]*>/gi, "") }} /></details></section>}
    </>
  );
}

const pictureOf = (v) => v.image || own().pics?.[v.id] || null;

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
  const asked = SHOP ? new URLSearchParams(window.location.search).get("variant") : null;
  const [id, setId] = useState(() => (product.variants.find((v) => v.id === asked) || product.variants.find((v) => v.available) || product.variants[0]).id);
  const [qty, setQty] = useState(1);
  const [many, setMany] = useState(false);
  const [picks, showPicks] = useState({}); // option id → packs, while several colours are being picked
  const keep = useRef(null); // the same list as it is this very moment (src/addPicked.js)
  const picked = (keep.current ||= pickList(showPicks));
  useEffect(() => onArrival?.(picked.arrived), [onArrival]); // colours still to be added: the cart is not opened yet
  const [group, setGroup] = useState("");
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const btn = useRef(null);
  const variant = product.variants.find((v) => v.id === id);
  const photos = [...new Set([pictureOf(variant), ...(m.photos || []), ...(m.photos ? [] : product.images.slice(0, 4))].filter(Boolean))];

  const choose = (v) => {
    setId(v.id); setAt(0);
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
  const family4 = Object.keys(MATERIALS).filter((h) => MATERIALS[h].group === m.group && byHandle[h]);
  const label = !variant.available && !many ? t("Sold Out") : busy ? t("Adding…") : many && !packs ? t("Pick your colors") : t("Add to Cart");
  const button = <><button type="button" className="buy" disabled={!ready} onClick={() => commit(false)}>{label}</button>{ready && <button type="button" className="buy-now" onClick={() => commit(true)}>{t("Buy Now")}</button>}</>;

  const table = <table><thead><tr><th scope="col">{t("Job")}</th><th scope="col">{t("Laser speed")}</th><th scope="col">{t("Laser power")}</th></tr></thead><tbody>
                <tr><th scope="row">{t("Engrave")}<small>{ENGRAVE[2]}</small></th><td>{ENGRAVE[0]}</td><td>{ENGRAVE[1]}</td></tr>
                {m.settings.cut && <tr><th scope="row">{t("Cut through")}<small>{m.settings.cut[0]}</small></th><td>{m.settings.cut[1]}</td><td>{m.settings.cut[2]}</td></tr>}
              </tbody></table>;
  const notes = <div className="su-set-note"><p>{t(m.tip)}</p><p>{t("Every machine and wattage is a little different, so adjust from here.")}</p><Link to="/wiki/materials">{t("Settings for every material")}</Link></div>;

  return (
    <div className="su">
      <section className="ip">
        <Stage photos={photos} at={Math.min(at, photos.length - 1)} setAt={setAt} name={`${m.name}, ${variant.title}`} />
        <div className="ip-col">
          <p className="su-crumb"><Link to="/collections/materials">{t("Materials")}</Link> / <Link to={`/collections/${m.group}`}>{m.group === "acrylic" ? t("Acrylic") : t("Leatherette")}</Link></p>
          <h1>{product.title || m.name}</h1>
          <p className="ip-sub"><span>{m.size}</span>{m.thick && <span>{m.thick}</span>}<span>{tf("{n} sheets", { n: m.sheets })}</span></p>
          <p className="su-line">{t(m.line)}</p>
          <p className="su-price"><Price product={product} variant={variant} /><small>{tf("{price} a sheet", { price: usd(variant.price / m.sheets) })}</small></p>

          {family4.length > 1 && <>
            <div className="ip-label"><span>{m.group === "acrylic" ? t("Acrylic type") : t("Leatherette type")}</span></div>
            <div className="su-types">{family4.map((h) => <Link key={h} to={pageOf(h)} className={h === product.handle ? "on" : ""} aria-current={h === product.handle ? "page" : undefined}>{t(MATERIALS[h].short)}</Link>)}</div>
          </>}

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

          {many
            ? packs > 0 && <ul className="su-picks">{chosen.map(([v, n]) => <li key={v.id}><img src={swatch(pictureOf(v), m.group, 96)} alt="" /><span>{v.title}</span><QtyStepper value={n} min={0} disabled={busy} onChange={(q) => picked.edit((p) => { const x = { ...p }; if (q) x[v.id] = q; else delete x[v.id]; return x; })} /></li>)}</ul>
            : <div className="su-qty"><span>{t("Packs")}</span><QtyStepper value={qty} min={1} disabled={busy} onChange={setQty} /></div>}

          {(many || qty > 1) && packs > 0 && <p className="su-total"><span>{packsText}</span><b>{usd(total)}</b></p>}
          <div className="su-add" ref={btn}>{button}</div>
          {m.group === "acrylic" && <div className="su-free">
            <p>{more > 0 ? (more === 1 ? t("Add 1 more pack and it all ships free.") : tf("Add {n} more packs and it all ships free.", { n: more })) : t("Your acrylic ships free.")}</p>
            <i><b style={{ width: `${Math.min(100, Math.round((sum / FREE_SHIP_OVER) * 100))}%` }} /></i>
          </div>}
          <Shipping free={m.group === "acrylic" ? tf("Acrylic orders over {price} ship free in the lower 48 states.", { price: `$${FREE_SHIP_OVER}` }) : t("Shipping is calculated at checkout.")} />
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
      <Bar watch={btn} name={m.name} line={many ? packsText : variant.title} button={button} />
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
  document.getElementById("appointo-btn")?.click();
};
/* The app's button is a plain <div>: made reachable and usable from the keyboard like a button, and its English label
   (the app writes it again after loading its calendar) shown in the page's language, as the bottom bar's. */
const labelBooking = (el) => {
  const b = el?.querySelector("#appointo-btn, .appointo-custom-btn");
  if (!b) return;
  if (!b.hasAttribute("role")) { b.setAttribute("role", "button"); b.tabIndex = 0; }
  const now = b.textContent.trim();
  if ((now === "Schedule Your Time" || now === b.dataset.os26Label) && now !== t("Schedule Your Time")) { b.textContent = t("Schedule Your Time"); b.dataset.os26Label = b.textContent; }
};
function BookButton({ handle }) {
  const host = useRef(null);
  useLayoutEffect(() => {
    const el = host.current;
    if (!el || !SHOP) return undefined;
    const pre = takePart("booking-btn");
    if (pre) el.append(...pre.childNodes);
    else {
      const b = document.createElement("div");
      b.classList.add("appointo-custom-btn", "buy-now");
      b.dataset.appointoProductHandle = handle;
      b.textContent = t("Schedule Your Time");
      el.append(b);
    }
    const key = (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.id === "appointo-btn") { e.preventDefault(); e.target.click(); } };
    /* came here to book (bookingUrl, src/data/supplies.js: cart suggestions, home, assistant): the calendar opens as soon
       as the app has made its button, once */
    let open = window.location.hash === "#book";
    const ready = () => {
      labelBooking(el);
      const b = open && el.querySelector("#appointo-btn");
      if (!b) return;
      open = false;
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      setTimeout(() => b.click());
    };
    const watch = new MutationObserver(ready);
    watch.observe(el, { childList: true, subtree: true });
    ready();
    el.addEventListener("keydown", key);
    return () => { watch.disconnect(); el.removeEventListener("keydown", key); const held = document.createElement("div"); held.append(...el.childNodes); keepPart("booking-btn", held); };
  }, [handle]);
  useEffect(() => labelBooking(host.current)); // a language picked later: drawn again in it
  if (!SHOP) return <div className="su-add su-book"><button type="button" className="buy-now">{t("Schedule Your Time")}</button></div>;
  return <div className="su-add su-book" ref={host} onClick={openBooking} />;
}

const fitOf = (handle, machine) => (!machine ? "" : FITS_ASK.includes(handle) ? "ask" : (fits[handle] || []).includes(machine) ? "yes" : fits[handle] ? "no" : "ask");

function Accessory({ product }) {
  const r = ROTARIES[product.handle];
  const name = r?.name || product.name;
  const { add, gone = () => false } = useCart();
  const [machine, setMachine0] = useState(mine);
  const setMachine = (k) => { setMachine0(k); try { localStorage.setItem(MINE, k); } catch { /* only not remembered */ } };
  const [picked, setPicked0] = useState(() => (SHOP ? new URLSearchParams(window.location.search).get("variant") : null)); // a version the address names (a search find, a shared link)
  // the address follows the choice, so a reload or a shared link shows the same version
  const setPicked = (v) => { setPicked0(v); if (SHOP) { const u = new URL(window.location.href); if (v) u.searchParams.set("variant", v); else u.searchParams.delete("variant"); window.history.replaceState(window.history.state, "", u); } };
  const [qty, setQty] = useState(1);
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const btn = useRef(null);
  const suits = (VERSION_FOR[product.handle]?.[machine] || []).map((x) => product.variants.find((v) => v.title === x)).filter(Boolean); // the versions made for this machine, the one to start on first
  const forMine = suits.find((v) => v.available) || suits[0];
  const variant = product.variants.find((v) => v.id === picked) || forMine || product.variants.find((v) => v.available) || product.variants[0];
  // every picture the store has for this product (window.__OS26__.product.images), as the live page shows them
  const pics = own().handle === product.handle && own().images?.length ? own().images : product.images;
  const photos = [...new Set([variant.title ? pictureOf(variant) : null, ...pics].filter(Boolean))];
  const other = !!forMine && !suits.includes(variant); // made for this machine, but in another version than the one shown
  const fit = other ? "no" : fitOf(product.handle, machine);
  const label = MACHINE_FITS.find((m) => m[0] === machine)?.[1];
  const a = ACCESSORIES[product.handle] || {};
  const commit = async (thenCheckout) => { setBusy(true); const ok = await add(product.handle, variant.id, qty), all = ok !== false && ok !== null; if (all || gone(variant.id)) setQty(1); setBusy(false); if (all && thenCheckout === true) go("/checkout"); };
  const ready = variant.available && !busy;
  const button = a.booked ? <button type="button" className="buy-now" onClick={() => openBooking()}>{t("Schedule Your Time")}</button>
    : <><button type="button" className="buy" disabled={!ready} onClick={() => commit(false)}>{!variant.available ? t("Sold Out") : busy ? t("Adding…") : t("Add to Cart")}</button>{ready && <button type="button" className="buy-now" onClick={() => commit(true)}>{t("Buy Now")}</button>}</>;
  const save = variant.compareAt > variant.price ? variant.compareAt - variant.price : 0;
  const specs = [...(a.specs || []), ...(Object.entries(a.version || {}).find(([k]) => variant.title?.startsWith(k))?.[1] || [])];
  const need = a.needs && byHandle[a.needs[0]];
  const filtra = FILTRA_FOR[product.handle] ? Object.keys(FILTRA_FOR).filter((h) => byHandle[h]) : [];
  const others = r ? Object.keys(ROTARIES).filter((h) => byHandle[h]) : [];
  const multi = product.handle === "multi-function-rotary-axis-57-motor";

  return (
    <div className="su">
      <section className="ip">
        <Stage photos={photos} at={Math.min(at, photos.length - 1)} setAt={setAt} name={name} />
        <div className="ip-col">
          <p className="su-crumb"><Link to="/collections/accessories">{t("Accessories")}</Link>{r && <> / <Link to="/collections/rotary">{t("Rotary attachments")}</Link></>}</p>
          <h1>{product.title || name}</h1>
          <p className="su-line">{t(r?.line || product.tagline)}</p>
          <p className="su-price"><Price product={product} variant={variant} />{save > 0 && <span className="su-save">{t("Save")} {usd(save)}</span>}</p>
          <Monthly amount={variant.price * qty} />

          {a.works ? <p className="su-fit info"><Icon name="check" size={20} /><span>{t(a.works)}{need && !a.needs[1] && <> <Link to={pageOf(need.handle)}>{tf("See the {name}", { name: need.name })}</Link></>}</span></p> : <>
          <div className="ip-label"><span>{t("Which machine do you have?")}</span></div>
          <div className="su-types" role="group" aria-label={t("Which machine do you have?")}>{MACHINE_FITS.map(([k, l]) => <button key={k} type="button" aria-pressed={k === machine} className={k === machine ? "on" : ""} onClick={() => { setMachine(k === machine ? "" : k); const made = k !== machine && VERSION_FOR[product.handle]?.[k]; if (made && !made.includes(variant.title)) setPicked(null); /* a version that fits stays; only where we know the version for each machine: a chosen C150 tube must not turn into a C100 */ }}>{t(l)}</button>)}</div>
          <div aria-live="polite">{fit && <p className={`su-fit ${fit}`}><Icon name={fit === "yes" ? "check" : fit === "no" ? "close" : "help"} size={20} /><span>
            {other ? tf("This version doesn't fit {machine}. Pick {version}.", { machine: t(label), version: forMine.title }) : fit === "yes" ? tf("Fits your {machine}.", { machine: t(label) }) : fit === "no" ? tf("Doesn't fit {machine}.", { machine: t(label) }) : tf("We're not sure about {machine}. Ask us before you order.", { machine: t(label) })}
            {fit === "no" && machine === "vertigo" && r && ` ${t("VertiGo already has a rotary built in.")}`}
            {fit !== "yes" && <> <Link to="/pages/sales-consultation">{t("Ask an expert")}</Link></>}
          </span></p>}</div></>}

          {product.variants.length > 1 && <>
            <div className="ip-label"><span>{t(product.optionName || "Version")}</span></div>
            <div className="su-types">{product.variants.map((v) => <button key={v.id} type="button" aria-pressed={v.id === variant.id} className={v.id === variant.id ? "on" : ""} onClick={() => { setPicked(v.id); setAt(0); }}>{v.title}</button>)}</div>
          </>}

          {a.booked ? <div ref={btn}><BookButton handle={product.handle} /></div> : <>
          <div className="su-qty"><span>{t("Quantity")}</span><QtyStepper value={qty} min={1} onChange={setQty} /></div>
          {qty > 1 && <p className="su-total"><span>{tf("Quantity {n}", { n: qty })}</span><b>{usd(variant.price * qty)}</b></p>}
          <div className="su-add" ref={btn}>{button}</div></>}
          <Shipping free={SHIPS_FREE.includes(product.handle) ? t("Ships free in the lower 48 states.") : t("Shipping is calculated at checkout.")} lead={a.lead} final={a.final} secure={a.secure} />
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
          {need && a.needs[1] && <section className="su-sec">
            <h2>{t("Goes with it")}</h2>
            <Link to={pageOf(need.handle)} className="su-need"><img src={img(need.images[0], 240)} alt="" loading="lazy" /><span><b>{need.name}</b><small>{t(a.needs[1])}</small></span><em>{usd(need.price)}</em></Link>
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
                <p className="su-rot-price">{here ? <em>{t("This one")}</em> : null}{usd(p.price)}</p>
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
                <p className="su-rot-price">{here ? <em>{t("This one")}</em> : null}{usd(p.price)}</p>
                <dl><div><dt>{t("Holds with")}</dt><dd>{t(o.holds)}</dd></div><div><dt>{t("Good for")}</dt><dd>{t(o.best)}</dd></div>{o.not && <div><dt>{t("Not for")}</dt><dd>{t(o.not)}</dd></div>}</dl>
                {f && <p className={`su-rot-fit ${f}`}>{f === "yes" ? t("Fits your machine") : f === "no" ? t("Doesn't fit your machine") : t("Ask us about your machine")}</p>}
              </li>;
            })}</ul>
          </section>}
        </More>
      </div>
      <Bar watch={btn} name={name} line={variant.title || (label && fit === "yes" ? tf("Fits your {machine}.", { machine: t(label) }) : "")} button={button} />
    </div>
  );
}

export default function Supply({ handle }) {
  const product = byHandle[handle];
  if (!product) return null;
  return MATERIALS[handle] ? <Material key={handle} product={product} /> : <Accessory key={handle} product={product} />;
}
