import { toTopRule } from "../toTop.js";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LANGS, getLang, setLang, t, tf } from "../i18n.js";
import { asset, byHandle, dialogOpen, go, img, openPopup, products, frontImg, teaser } from "../lib.js";
import { useCart } from "../cart.jsx";
import { collections, nav, promo, saleOn, benefits, contact, footer, soon } from "../data/site.js";
import { Countdown, Icon, Link, usd } from "./ui.jsx";
import { goToFinder } from "./goToFinder.js";
import { fitHeader } from "./fitHeader.js";
import { findProducts, kindWords } from "./findProducts.js";
import { SHOP, cur } from "../shopify/shop.js";
import { openOldCart } from "../shopify/oldtheme.js";
import ShopNews from "../shopify/ShopNews.jsx";
/** The models of a series as links on its card in the menu. also: a machine of the series that counts for neither the card's price nor its picture
    (Cobra Galvo; the user, 12-24: "怎么没有 Galvo了"): there once its page can be opened, as its home card (teaser). */
function Models({ g }) {
  const list = [...g.items, ...(g.also || [])].map((h) => byHandle[h] || teaser(h)).filter(Boolean);
  return list.length > 1 && <p className="mega-models"><span>{t("Models")}</span>{list.map((p) => <Link key={p.handle} to={p.to || `/products/${p.handle}`} title={p.name}>{(p.name.match(/\d+/) || [p.name.split(" ").pop()])[0]}</Link>)}</p>;
}

const hasMenu = (n) => !!(n.series || n.tiles || n.groups);
/* In the store the word "Support" only opens its menu: the page behind it (book a call) still has the old design and
   is one click further, on the menu's "Book a free call" button. Remove this once that page is redesigned. */
const menuOnly = (n) => SHOP && !!n.groups;
/* Lowest price in a collection, for a tile's "From $". */
const fromPrice = (key) => { const c = collections[key]; const list = c ? products.filter((p) => c.filter(p) && p.available !== false) : []; return list.length ? Math.min(...list.map((p) => p.price)) : null; };
/** The one action of a menu (bottom of "More"): the booking popup ("book"), a call, or a page. */
function MenuAction({ action: [label, to], onDone, soft }) {
  const cls = soft ? "mnav-soft" : "mega-help";
  // on the booking page itself, go to its own form (one booking draft, never two forms at once); elsewhere the popup
  if (to === "book") return <button type="button" className={cls} onClick={() => { onDone(); if (/sales-consultation/.test(window.location.hash + window.location.pathname)) document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" }); else openPopup("book"); }}>{t(label)}</button>;
  return <Go url={to} className={cls} onClick={onDone}>{t(label)}</Go>;
}
/** The picture of a menu tile: a product's photo, a store image or an icon (one style per menu). */
function TileArt({ tile, size = 800 }) {
  if (tile.icon) return <span className="mega-tile-icon"><Icon name={tile.icon} size={34} /></span>;
  if (tile.image) return <img className="mega-tile-cover" src={asset(tile.image)} alt="" />;
  const p = byHandle[tile.product];
  return p ? <img className="mega-tile-product" src={img(p.kind === "machine" ? frontImg(p) : p.images[0], size)} alt="" /> : null;
}
/** Internal store route or external official-site URL. */
const Go = ({ url, children, ...rest }) => (/^(https?:|mailto:|tel:)/.test(url) ? <Link href={url} {...rest}>{children}</Link> : <Link to={url} {...rest}>{children}</Link>);

/* Places a product photo in a 3:2 tile so that the machine itself (crop box) fills 84% of the width or 78% of the height. */
const fitCrop = (c) => {
  if (!c) return undefined;
  const [l, t, r, b, a] = c;
  const size = Math.min(0.84 / (r - l), (0.78 * (2 / 3) * a) / (b - t)); // photo width in tile widths
  const pct = (v) => `${(v * 100).toFixed(2)}%`;
  return { width: pct(size), left: pct(0.5 - (size * (l + r)) / 2), top: pct((1 / 3 - ((size / a) * (t + b)) / 2) * 1.5) };
};

/** On the booking page the "Book a free call" button would link to itself; there it scrolls to the calendar instead. */
const toBooking = (e, before) => {
  const book = document.getElementById("book");
  // Ctrl/Cmd/Shift/middle click keep their normal meaning (open in a new tab or window).
  if (!book || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  before?.(); // e.g. close the phone menu first, so it does not cover the calendar
  requestAnimationFrame(() => {
    book.scrollIntoView({ behavior: "smooth", block: "start" });
    book.querySelector(".cs-soon button, .cs-days button, input[name=first]")?.focus({ preventScroll: true });
  });
};

export function Header({ path }) {
  const { count } = useCart();
  const [open, setOpen] = useState(null); // mega menu label
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [q, setQ] = useState("");
  const [langOpen, setLangOpen] = useState(false);
  const [far, setFar] = useState(false);
  const [hover, setHover] = useState(false); // Insta360: the bar turns white as soon as the pointer is on it
  const [promoOn, setPromoOn] = useState(() => { if (!saleOn) return false; try { return sessionStorage.getItem("onelaser-promo-closed") !== "1"; } catch { return true; } });
  useEffect(() => {
    document.documentElement.classList.toggle("has-promo", promoOn);
    return () => document.documentElement.classList.remove("has-promo");
  }, [promoOn]);
  // "Find my machine" / "Help me choose": go to the home page and bring the machine finder card into view.
  // (The Figma 4-question version lives on its own page, /find-my-machine, for side-by-side comparison.)
  const openFinder = () => { setOpen(null); setMobile(false); goToFinder(); };
  const closePromo = () => { setPromoOn(false); try { sessionStorage.setItem("onelaser-promo-closed", "1"); } catch { /* keep it closed for this view only */ } };
  const current = LANGS.find((l) => l.code === getLang()) || LANGS[0];
  const [top, setTop] = useState(true);
  useEffect(() => {
    setOpen(null); setMobile(false); setSearch(false); setLangOpen(false);
  }, [path]);
  useEffect(() => {
    const rule = toTopRule(window.scrollY);
    const onScroll = () => {
      const y = window.scrollY, show = rule(y, window.matchMedia("(max-width: 860px)").matches);
      setTop(y < 8);
      if (show !== null) setFar(show);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Insta360: the bar floats transparent over the home hero and turns white once the page scrolls or a menu opens.
  const overlay = path === "/" && top && !open && !search && !hover;
  const hits = search ? findProducts(products.filter((p) => !soon(p.handle)), q, kindWords(collections, t)) : [];
  /* A menu changes a moment after the pointer rests on another word: on the way from "Lasers" down to the right side of its
     menu the pointer crosses "Accessories" and "Materials", and the menu must not change under it (12-22). Reaching the open
     menu, or coming back to the bar, calls the change off. */
  const later = useRef(0);
  const stay = () => clearTimeout(later.current);
  const aim = (label, wait) => { stay(); if (search && label) return; if (label !== open) later.current = setTimeout(() => setOpen(label), wait); };
  useEffect(() => () => clearTimeout(later.current), []);
  const tapped = useRef(false); // this focus must not open the menu: a tap decides for itself, or Escape has just closed it
  // Escape closes what is open in the header; a popup on top of it has its own Escape
  const shown = !!open || search || mobile || langOpen;
  useEffect(() => {
    if (!shown) return undefined;
    const esc = (e) => { if (e.key !== "Escape" || dialogOpen()) return;
      // the keyboard stays where it was: on the menu's word, or on the search button
      const bar = barRef.current, at = document.activeElement, back = at?.closest?.(".search-panel") ? bar?.querySelector("[data-search]") : at?.closest?.(".mega") ? bar?.querySelector(".site-nav > a.open") : at?.closest?.(".lang-menu") ? bar?.querySelector(".lang-btn") : null;
      stay(); setOpen(null); setSearch(false); setMobile(false); setLangOpen(false);
      if (back) { tapped.current = true; back.focus(); tapped.current = false; }
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [shown]);
  // a finger has no "rest on it": the first tap on a word with a menu opens the menu, the next one follows the link
  const menuProps = (n) => (!hasMenu(n) ? { onMouseEnter: () => aim(null, 180), onFocus: () => { stay(); setOpen(null); } } : {
    onMouseEnter: () => aim(n.label, open ? 180 : 60),
    onFocus: () => { if (!tapped.current) { stay(); setSearch(false); setOpen(n.label); } },
    onPointerDown: (e) => { tapped.current = e.pointerType === "touch" && open !== n.label; },
    onPointerCancel: () => { tapped.current = false; },
    onClick: (e) => { const first = tapped.current; tapped.current = false; if (first || menuOnly(n)) { e.preventDefault(); stay(); setSearch(false); setOpen(n.label); } },
    onKeyDown: (e) => { if (e.key === "ArrowDown" && open === n.label) { e.preventDefault(); e.currentTarget.closest(".site-header").querySelector(".mega a, .mega button")?.focus(); } }, // Tab goes on to the next word, the arrow into the menu
    "aria-haspopup": "true", "aria-expanded": open === n.label,
  });
  // the language list: a mouse opens it by resting on it, a finger or the keyboard with the button; only langOpen shows it, so Escape can close it
  const overLang = useRef(false);
  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) { setSearch(false); go(`/search?q=${encodeURIComponent(q.trim())}`); }
  };
  /* The bar is tightened by measuring, not by screen width (fitHeader.js): after every drawing whose words or width
     differ from the last one measured, when the window changes size, and once the web font has arrived. */
  const barRef = useRef(null);
  const fitted = useRef("");
  const fit = (again) => {
    const bar = barRef.current;
    if (!bar) return;
    const now = `${bar.clientWidth}|${bar.textContent}`;
    if (!again && now === fitted.current) return;
    fitted.current = now;
    fitHeader(bar);
  };
  useLayoutEffect(() => { fit(); });
  useEffect(() => {
    const again = () => fit(true);
    window.addEventListener("resize", again);
    document.fonts?.ready?.then(again);
    return () => window.removeEventListener("resize", again);
  }, []);
  return (
    <>
      <header className={`site-header${overlay ? " overlay" : ""}`} onMouseEnter={stay} onMouseLeave={() => { aim(null, 160); setHover(false); }} onBlur={(e) => { if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) { stay(); setOpen(null); } }}>
        {promoOn && (
          <div className={`promo-bar${top ? "" : " away"}`}>
            <Link to={promo.link} className="promo-bar-link" tabIndex={top ? 0 : -1}>
              <span className="promo-bar-copy"><small>{t(promo.label)}</small><b>{t(promo.headline)}</b></span>
              <Countdown endsAt={promo.endsAt} />
              <img src={img(promo.image, 400)} alt="" />
            </Link>
            <button type="button" className="promo-bar-close" aria-label={t("Close")} tabIndex={top ? 0 : -1} onClick={closePromo}><Icon name="close" size={16} /></button>
          </div>
        )}
        <div className="site-header-bar" ref={barRef} onMouseEnter={() => setHover(true)}>
          <button type="button" className="icon-btn only-mobile" aria-label={t("Menu")} onClick={() => setMobile(true)}><Icon name="menu" /></button>
          <Link to="/" className="brand" aria-label={t("OneLaser Store home")}><img src={asset(overlay ? "onelaser-logo-red-white.svg" : "onelaser-logo-transparent.svg")} alt="OneLaser" /></Link>
          <nav className="site-nav" aria-label={t("Primary")}>
            {nav.map((n) => (
              <Link key={n.label} to={n.to} href={n.href} className={`${n.hot ? "hot" : ""}${hasMenu(n) ? " has-menu" : ""}${open === n.label ? " open" : ""}`} {...menuProps(n)}>{n.mark && <span className="nav-mark" aria-hidden="true">{n.mark}</span>}{t(n.label)}{hasMenu(n) && <Icon name="chevron" size={12} />}</Link>
            ))}
          </nav>
          <div className="site-actions">
            <button type="button" className="finder-pill" onClick={openFinder} aria-label={t("Find my machine")}><Icon name="sparkle" size={16} /><span>{t("Find my machine")}</span></button>
            <Link href={`tel:${contact.tel}`} className="header-phone" aria-label={tf("Call {phone}", { phone: contact.phone })}><Icon name="phone" size={18} /><span>{contact.phone}</span></Link>
            <Link to="/pages/sales-consultation" className="store-btn" aria-label={t("Book a free call")} onClick={toBooking}><Icon name="calendar" size={16} /><span>{t("Book a free call")}</span></Link>
            <button type="button" className="icon-btn" data-search="" aria-label={t("Search")} aria-expanded={search} onClick={() => { stay(); setOpen(null); setSearch((s) => !s); }}><Icon name="search" size={22} /></button>
            <Link href="https://www.1laser.com/account/login" className="icon-btn hide-mobile" aria-label={t("Account")}><Icon name="user" size={22} /></Link>
            <Link to="/cart" className="icon-btn cart-btn" aria-label={`Cart, ${count} items`} onClick={SHOP ? openOldCart : undefined}><Icon name="cart" size={22} />{count > 0 && <em>{count}</em>}</Link>
            {<div className={`lang-menu hide-mobile${langOpen ? " open" : ""}`} onPointerEnter={(e) => { if (e.pointerType === "mouse") { overLang.current = true; setLangOpen(true); } }} onMouseLeave={() => { overLang.current = false; setLangOpen(false); }} onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setLangOpen(false); }}>
              <button type="button" className="icon-btn lang-btn" aria-haspopup="menu" aria-expanded={langOpen} aria-label={t("Choose your language")} onClick={() => setLangOpen((v) => overLang.current || !v)}><Icon name="globe" size={22} /></button>
              <ul role="menu">
                {LANGS.map((l) => (
                  <li key={l.code} role="none"><button type="button" role="menuitemradio" aria-checked={l.code === current.code} lang={l.code === "zh" ? "zh-CN" : l.code} className={l.code === current.code ? "on" : ""} onClick={() => { setLang(l.code); setLangOpen(false); }}><span>{l.label}</span>{l.code === current.code && <Icon name="check" size={16} />}</button></li>
                ))}
              </ul>
            </div>}
          </div>
        </div>
        {nav.filter((n) => n.label === open).map((n) => (
          <div key={n.label} className="mega" onMouseEnter={stay}>
            {n.series ? (
              <div className="mega-machines">
                <div className="mega-series">
                  {n.series.map((g) => {
                    const list = g.items.map((h) => byHandle[h]).filter(Boolean);
                    if (!list.length) return null;
                    const from = Math.min(...list.map((p) => p.price));
                    return (
                      <article key={g.title}>
                        <Go url={g.to} className="mega-series-main">
                          <span className="mega-series-img"><img src={img(frontImg(list.find((x) => g.to.endsWith(x.handle)) || list[0]), 800)} alt="" style={fitCrop(g.crop)} /></span>
                          <b>{t(g.title)}</b>
                          <em>{t(g.desc)}</em>
                          <strong>{tf("From {price}", { price: usd(from).replace(".00", "") })}</strong>
                        </Go>
                        <Models g={g} />
                      </article>
                    );
                  })}
                </div>
                <div className="mega-more">
                  <p>{t("More")}</p>
                  <ul>{n.more.map(([label, url]) => <li key={label}><Go url={url}>{t(label)}<Icon name="chevron" size={16} /></Go></li>)}</ul>
                  <button type="button" className="mega-help" onClick={openFinder}>{t("Help me choose")}</button>
                </div>
              </div>
            ) : n.groups ? (
              <div className="mega-machines mega-support">
                {n.groups.map((g) => (
                  <section key={g.title} className={`msup-group ${g.kind}`}>
                    <p className="msup-title">{t(g.title)}</p>
                    <div className="msup-list">
                      {g.tiles.map((tile) => (
                        <Go key={tile.title} url={tile.to} className="msup-item">
                          <span className="msup-pic"><img src={img(tile.photo, g.kind === "cards" ? 480 : 240)} alt="" loading="lazy" /></span>
                          <span className="msup-text"><b>{t(tile.title)}</b>{tile.desc && <em>{t(tile.desc)}</em>}</span>
                          {g.kind === "cards" && <Icon name="chevron" size={16} />}
                        </Go>
                      ))}
                    </div>
                  </section>
                ))}
                <div className="mega-more msup-contact">
                  <p>{t("Contact")}</p>
                  <ul>
                    {n.contact.map(([label, url]) => <li key={label}><Go url={url}>{t(label)}<Icon name="chevron" size={16} /></Go></li>)}
                    <li><Link href={`tel:${contact.tel}`} className="msup-phone" aria-label={tf("Call {phone}", { phone: contact.phone })}><span>{contact.phone}</span><i><Icon name="phone" size={16} /></i></Link></li>
                  </ul>
                  <MenuAction action={n.action} onDone={() => setOpen(null)} />
                </div>
              </div>
            ) : (
              <div className="mega-machines">
                <div className={`mega-series mega-tiles n${n.tiles.length}`}>
                  {n.tiles.map((tile) => {
                    const from = tile.from ? fromPrice(tile.from) : null;
                    return (
                      <article key={tile.title}>
                        <Go url={tile.to} className="mega-series-main">
                          <span className={`mega-series-img${tile.icon ? " icon" : ""}`}><TileArt tile={tile} /></span>
                          <b>{t(tile.title)}</b>
                          <em>{t(tile.desc)}</em>
                          {from != null && <strong>{tf("From {price}", { price: usd(from).replace(".00", "") })}</strong>}
                        </Go>
                      </article>
                    );
                  })}
                </div>
                <div className="mega-more">
                  <p>{t("More")}</p>
                  <ul>{n.more.map(([label, url]) => <li key={label}><Go url={url}>{t(label)}<Icon name="chevron" size={16} /></Go></li>)}</ul>
                  {n.action && <MenuAction action={n.action} onDone={() => setOpen(null)} />}
                </div>
              </div>
            )}
          </div>
        ))}
        {search && (
          <div className="mega search-panel">
            {/* any link in it closes it: from one result page to another only the "?q=" changes, and the panel stood over the new results */}
            <form className="mega-inner" onSubmit={submit} onClick={(e) => { if (e.target.closest("a")) setSearch(false); }}>
              <div className="search-field">
                <Icon name="search" />
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search machines, accessories, materials")} aria-label={t("Search")} />
                <button type="button" className="icon-btn" aria-label={t("Close search")} onClick={() => setSearch(false)}><Icon name="close" /></button>
              </div>
              {hits.length > 0 && (
                <ul className="search-hits">
                  {hits.map((p) => <li key={p.handle}><Link to={`/products/${p.handle}`}><img src={img(p.images[0], 120)} alt="" /><span>{p.name}</span><b>{p.priceVaries ? tf("From {price}", { price: usd(p.price).replace(".00", "") }) : usd(p.price).replace(".00", "")}</b></Link></li>)}
                </ul>
              )}
              {q.trim() && <Link to={`/search?q=${encodeURIComponent(q.trim())}`} className="search-all">{tf("See all results for “{q}”", { q: q.trim() })}<Icon name="chevron" size={14} /></Link>}
            </form>
          </div>
        )}
      </header>
      <div className={`header-spacer${path === "/" ? " home" : ""}`} />
      <button type="button" className={`to-top${far ? " show" : ""}`} aria-label={t("Back to top")} title={t("Back to top")} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><Icon name="chevron" size={20} /></button>
      {mobile && (
        <div className="drawer-scrim" onClick={() => setMobile(false)}>
          {/* Mobile menu after thunderlaserusa.com: accordion sections; Machines lists every series as a row with thumbnail,
              one-line description and starting price, then a full-width compare button. */}
          <aside className="nav-drawer" onClick={(e) => e.stopPropagation()} aria-label={t("Menu")}>
            <div className="drawer-head">
              <Link to="/" className="brand"><img src={asset("onelaser-logo-transparent.svg")} alt="OneLaser" /></Link>
              <button type="button" className="icon-btn" aria-label={t("Close")} onClick={() => setMobile(false)}><Icon name="close" /></button>
            </div>
            <div className="mobile-nav">
              {nav.map((n, k) => !hasMenu(n) ? (
                <Link key={n.label} to={n.to} href={n.href} className={`mnav-link${n.hot ? " hot" : ""}`}><span>{n.mark && <span className="nav-mark" aria-hidden="true">{n.mark}</span>}{t(n.label)}</span><Icon name="chevron" size={16} /></Link>
              ) : (
                <details key={n.label} open={k === 0}>
                  <summary>{t(n.label)}<Icon name="chevron" size={18} /></summary>
                  {n.series ? (
                    <div className="mnav-machines">
                      {n.series.map((g) => {
                        const list = g.items.map((h) => byHandle[h]).filter(Boolean);
                        if (!list.length) return null;
                        return (
                          <article key={g.title}>
                            <Go url={g.to} className="mnav-row">
                              <span className="mnav-thumb"><img src={img(frontImg(list.find((x) => g.to.endsWith(x.handle)) || list[0]), 200)} alt="" /></span>
                              <span className="mnav-text"><b>{t(g.title)}</b><em>{t(g.desc)}</em></span>
                              <strong>{tf("From {price}", { price: usd(Math.min(...list.map((p) => p.price))).replace(".00", "") })}</strong>
                            </Go>
                            <Models g={g} />
                          </article>
                        );
                      })}
                      {!SHOP && <Link to="/compare" className="mnav-soft">{t("Compare all machines")}</Link>}
                      <div className="mnav-links">{n.more.map(([label, url]) => <Go key={label} url={url} onClick={() => setMobile(false)}>{t(label)}<Icon name="chevron" size={14} /></Go>)}</div>
                    </div>
                  ) : n.groups ? (
                    <div className="mnav-machines">
                      {n.groups.map((g, gi) => [
                        gi > 0 && <p key={g.title} className="mnav-group">{t(g.title)}</p>,
                        ...g.tiles.map((tile) => (
                          <article key={tile.title}>
                            <Go url={tile.to} className="mnav-row" onClick={() => setMobile(false)}>
                              <span className="mnav-thumb"><img className="mega-tile-cover" src={img(tile.photo, 200)} alt="" loading="lazy" /></span>
                              <span className="mnav-text"><b>{t(tile.title)}</b>{tile.desc && <em>{t(tile.desc)}</em>}</span>
                            </Go>
                          </article>
                        )),
                      ])}
                      <p className="mnav-group">{t("Contact")}</p>
                      <div className="mnav-links">
                        {n.contact.map(([label, url]) => <Go key={label} url={url} onClick={() => setMobile(false)}>{t(label)}<Icon name="chevron" size={14} /></Go>)}
                        <Link href={`tel:${contact.tel}`}>{contact.phone}<Icon name="phone" size={14} /></Link>
                      </div>
                    </div>
                  ) : (
                    <div className="mnav-machines">
                      {n.tiles.map((tile) => {
                        const from = tile.from ? fromPrice(tile.from) : null;
                        return (
                          <article key={tile.title}>
                            <Go url={tile.to} className="mnav-row" onClick={() => setMobile(false)}>
                              <span className={`mnav-thumb${tile.icon ? " icon" : ""}`}><TileArt tile={tile} size={200} /></span>
                              <span className="mnav-text"><b>{t(tile.title)}</b><em>{t(tile.desc)}</em></span>
                              {from != null && <strong>{tf("From {price}", { price: usd(from).replace(".00", "") })}</strong>}
                            </Go>
                          </article>
                        );
                      })}
                      <div className="mnav-links">{n.more.map(([label, url]) => <Go key={label} url={url} onClick={() => setMobile(false)}>{t(label)}<Icon name="chevron" size={14} /></Go>)}</div>
                      {n.action && <MenuAction action={n.action} onDone={() => setMobile(false)} soft />}
                    </div>
                  )}
                </details>
              ))}
            </div>
            <div className="drawer-foot">
              <button type="button" className="finder-pill wide" onClick={openFinder}><Icon name="sparkle" size={16} /><span>{t("Find my machine")}</span></button>
              <Link to="/pages/sales-consultation" className="store-btn" onClick={(e) => toBooking(e, () => setMobile(false))}><Icon name="calendar" size={16} /><span>{t("Book a free call")}</span></Link>
              <Link href={`tel:${contact.tel}`} className="drawer-phone"><Icon name="phone" size={16} />{contact.phone}</Link>
              {<details className="drawer-lang">
                <summary><Icon name="globe" size={20} /><span>{current.label}</span><Icon name="chevron" size={16} /></summary>
                {LANGS.map((l) => <button key={l.code} type="button" lang={l.code === "zh" ? "zh-CN" : l.code} className={l.code === current.code ? "on" : ""} onClick={() => { setLang(l.code); setMobile(false); }}>{l.label}</button>)}
              </details>}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

/** Minimal header for cart and checkout (DJI cart-v2 store header). */
export function MiniHeader() {
  return (
    <header className="store-header">
      <div className="container">
        <Link to="/" className="brand" aria-label={t("OneLaser Store home")}><img src={asset("onelaser-logo-transparent.svg")} alt="OneLaser" /><span>{t("Store")}</span></Link>
        <Link href="https://www.1laser.com/account/login">{t("Sign In")}</Link>
      </div>
    </header>
  );
}

/* Two-tone illustrations for the "Why shop" tiles: brand-red line work on a soft tint, one dark accent each. */
const R = "#e7310e", T = "#ffe4dc", D = "#1d1d1f";
const ART = {
  returns: (
    <>
      <ellipse cx="70" cy="62" rx="52" ry="38" fill="#fff4f0" />
      <path d="M38 46 70 32l32 14v34L70 94 38 80z" fill={T} stroke={R} strokeWidth="3" strokeLinejoin="round" />
      <path d="M38 46l32 14 32-14M70 60v34" stroke={R} strokeWidth="3" strokeLinejoin="round" />
      <path d="M54 39l32 14v11" stroke={D} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M96 24a30 30 0 0 0-50-6" stroke={D} strokeWidth="3" strokeLinecap="round" />
      <path d="M44 6v13h13" stroke={D} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  warranty: (
    <>
      <ellipse cx="70" cy="58" rx="54" ry="40" fill="#fff4f0" />
      <path d="M70 12 40 24v24c0 21 12 36 30 46 18-10 30-25 30-46V24z" fill={T} stroke={R} strokeWidth="3" strokeLinejoin="round" />
      <path d="M57 51l10 10 18-20" stroke={R} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M112 20v10M107 25h10M24 62v8M20 66h8" stroke={D} strokeWidth="3" strokeLinecap="round" />
      <circle cx="26" cy="30" r="3.5" fill={D} />
    </>
  ),
  support: (
    <>
      <ellipse cx="68" cy="60" rx="54" ry="38" fill="#fff4f0" />
      <path d="M36 62V52a30 30 0 0 1 60 0v10" stroke={R} strokeWidth="3" strokeLinecap="round" />
      <rect x="28" y="56" width="16" height="26" rx="7" fill={T} stroke={R} strokeWidth="3" />
      <rect x="88" y="56" width="16" height="26" rx="7" fill={T} stroke={R} strokeWidth="3" />
      <path d="M96 82c0 8-8 12-20 12" stroke={R} strokeWidth="3" strokeLinecap="round" />
      <rect x="62" y="89" width="14" height="9" rx="4.5" fill={R} />
      <path d="M100 8h24a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5h-12l-8 7v-7h-4a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5z" fill="#fff" stroke={D} strokeWidth="3" strokeLinejoin="round" />
      <path d="M105 20h.01M112 20h.01M119 20h.01" stroke={D} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  payment: (
    <>
      <ellipse cx="68" cy="60" rx="54" ry="38" fill="#fff4f0" />
      <rect x="20" y="28" width="84" height="56" rx="9" fill={T} stroke={R} strokeWidth="3" />
      <path d="M20 46h84" stroke={R} strokeWidth="8" />
      <path d="M32 68h22" stroke={R} strokeWidth="4" strokeLinecap="round" />
      <circle cx="102" cy="76" r="20" fill="#fff" stroke={D} strokeWidth="3" />
      <rect x="93" y="74" width="18" height="13" rx="3" fill={D} />
      <path d="M97 74v-4a5 5 0 0 1 10 0v4" stroke={D} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
};
export const BenefitArt = ({ name }) => <svg className="benefit-art" viewBox="0 0 140 104" fill="none" aria-hidden="true">{ART[name]}</svg>;

/** "Why shop" bento (DJI figma-benefits): three columns, tiles 178+266 / 222+222 / 460. */
export function Benefits() {
  const icons = { "30-Day Easy Returns": "returns", "3-2-1 Warranty": "warranty", "U.S.-Based Support": "support", "Secure Payment": "payment" };
  const tile = ([title, text]) => (
    <div key={title} className="benefit-tile">
      <strong>{title}</strong>
      <span className="benefit-text">{text}</span>
      <span className="benefit-media">
        {icons[title] ? <BenefitArt name={icons[title]} /> : <img src={img(byHandle["piburn-omni-for-onelaser"].images[0], 700)} alt="" loading="lazy" />}
      </span>
    </div>
  );
  const [returns, warranty, support, accessories, payment] = benefits;
  return (
    <section className="module">
      <div className="page">
        <h2>{t("Why shop with OneLaser Store")}</h2>
        <div className="benefits">
          <div className="benefits-col a">{[returns, support].map(tile)}</div>
          <div className="benefits-col b">{[warranty, payment].map(tile)}</div>
          <div className="benefits-col c">{[accessories].map(tile)}</div>
        </div>
      </div>
    </section>
  );
}

export const ServiceStrip = () => (
  <div className="service-strip">
    <div className="page">
      <div><Icon name="truck" size={40} /><p>{t("Shipping Options at Checkout")}<br />{t("Delivery Estimated by Address")}</p></div>
      <div><Icon name="card" size={40} /><p>{t("We accept credit cards, PayPal")}<br />{t("and financing")}</p></div>
      <div><Icon name="headset" size={40} /><p>{t("U.S.-Based Support:")} <Link href="https://www.1laser.com/pages/contact-us">{t("Contact Us")}</Link></p></div>
    </div>
  </div>
);

const SOCIAL = {
  Facebook: <path d="M14 8.5V7c0-.8.5-1 1-1h2V3h-3c-2.8 0-4 1.9-4 4v1.5H8V12h2v9h4v-9h2.6l.4-3.5z" fill="currentColor" stroke="none" />,
  Instagram: <><rect x="4" y="4" width="16" height="16" rx="4.5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.8" cy="7.2" r=".9" fill="currentColor" stroke="none" /></>,
  YouTube: <><rect x="3" y="6" width="18" height="12" rx="3.5" /><path d="m10.5 9.5 4.5 2.5-4.5 2.5z" fill="currentColor" stroke="none" /></>,
  TikTok: <path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.4 1.9 3.9 4.5 4.2" />,
  "X (Twitter)": <path d="M5 4l14 16M19 4 5 20" />,
};

/** Footer content and grouping follow www.1laser.com: Community, Machines, Support, Policy, Contact Us, social links, legal line. */
export function Footer() {
  const [sent, setSent] = useState(false);
  const [col, setCol] = useState(null); // phones: which link group is open
  return (
    <footer className="site-footer">
      <div className="footer-cta">
        <div className="footer-rep">
          <h2>{t("Talk to a person")}</h2>
          <p>{t("Questions? We're happy to help.")}</p>
          <Link to="/pages/sales-consultation" className="footer-pill">{t("Book a free call")}</Link>
        </div>
        {SHOP ? <ShopNews /> : <form className="footer-news" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <h2>{t("Get deals and project ideas by email.")}</h2>
          <p>{t("Occasional laser tips and sales.")}</p>
          <div className="footer-field">
            <input type="email" required placeholder={t("Email")} aria-label={t("Email")} onChange={() => sent && setSent(false)} />
            <button type="submit" className="footer-pill">{t("Subscribe")}</button>
          </div>
          <small role="status">{sent ? t("Design draft — sign-up is not connected yet. Nothing was sent.") : t("By submitting, you agree to receive follow-ups from the OneLaser team (human or AI) by email, phone, or text regarding your inquiry.")}</small>
        </form>}
      </div>
      <div className="footer-top">
        {footer.groups.map(([title, links]) => (
          <div key={title} className={`footer-col${col === title ? " open" : ""}`}>
            <h3><button type="button" aria-expanded={col === title} onClick={() => setCol(col === title ? null : title)}>{t(title)}<Icon name="chevron" size={16} /></button></h3>
            {links.map(([l, url]) => <Go key={l} url={url}>{t(l)}</Go>)}
          </div>
        ))}
        <div className={`footer-col footer-contact${col === "Contact Us" ? " open" : ""}`}>
          <h3><button type="button" aria-expanded={col === "Contact Us"} onClick={() => setCol(col === "Contact Us" ? null : "Contact Us")}>{t("Contact Us")}<Icon name="chevron" size={16} /></button></h3>
          {footer.contact.map(([label, value, url]) => <p key={label}><Icon name={/^tel:/.test(url) ? "phone" : "mail"} size={16} /><span>{t(label)}: <Go url={url}>{value}</Go></span></p>)}
          <p><Icon name="pin" size={16} /><span>{t("Headquarters")}: {footer.address}</span></p>
          <div className="footer-social">
            {footer.social.map(([name, url]) => (
              <Link key={name} href={url} aria-label={name} title={name}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{SOCIAL[name]}</svg>
              </Link>
            ))}
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <p>{`© 2026 OneLaser. ${t("All rights reserved.")}`}</p>
        <p>{footer.legal.map(([l, url]) => <Go key={l} url={url}>{t(l)}</Go>)}<button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>{t("Back to top")} ↑</button></p>
        {!SHOP && <small>{t("Design draft for internal review — not the live store. Content and prices from 1laser.com.")}</small>}
      </div>
    </footer>
  );
}
