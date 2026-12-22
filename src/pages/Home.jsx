import { useEffect, useRef, useState } from "react";
import { t, tf } from "../i18n.js";
import { asset, byHandle, img, lockScroll, money, openPopup, popupLink, products, frontImg, useFocusTrap, isTopDialog, FIN_APR, monthlyText, perMonth } from "../lib.js";
import { buildQuality, cardVideo, contact, footer, heroSlides, ownerVideos, homeFaq, homeReviews, homeStandard, homeTabs, reviewSet, trustpilot, shortSlogans, soon, wallMoreFilms } from "../data/site.js";
import { AddButton, Icon, Link, useDragScroll } from "../components/ui.jsx";
import FinderCard, { FinderHelp } from "../components/Finder.jsx";
import { SHOP, CREDIT_NOTE, HOME_H1, PRERENDER, SHOP_COPY } from "../shopify/shop.js";

/* A page has one main heading. In the preview each slide title is one (only one slide shows at a time); inside the theme
   the page gets a single heading of its own (HOME_H1) and the slide titles are sub-headings. */
const SlideTitle = SHOP ? "h2" : "h1";

/* A picture is either a file in public/assets or a full address (store files). */
const pic = (name) => (/^https?:/.test(name) ? name : asset(name));

/* Module order, sizes and type follow the insta360.com homepage (measured 2026-11-17 at 1440 and 375):
   full-bleed hero 660 with segmented progress → headline + sticky pill tabs + 3-column product cards (416×554, radius 24)
   → feature banner 480 → Shop by interest (310×480 tiles) → two half cards 640×480 → image banner 480
   → story carousel (864×486) → business band 376 → four support tiles 240. 64px gutters, 64px between blocks.
   Typeface is Poppins, as on Insta360. Only the brand red is OneLaser's own (Insta360 uses yellow). */

/* A slide with a clip lasts exactly as long as its clip, as the team asked: the clip plays once (no loop), the slide changes
   when it ends, and the progress bar runs on the clip's own length and stops whenever the clip stops. `ms` in heroSlides
   is only the fallback for visitors who turn motion off (no clip) and a guard if a clip never loads. */
const SLIDE_MS = 10000;
const slideMs = (s) => s.ms || SLIDE_MS;
const NO_MOTION = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* One button per machine slide, as the team asked: "Learn more", to the product or series page. */
/** The machine stills share one strip size (styles.css .ih-band); the campaign slide's picture keeps filling the banner. */
const BAND = /^hero-still-[a-z0-9-]+\.webp$/;
const TABLET = "(min-width: 600px) and (max-width: 860px)"; // same range as the tablet rule in styles.css

function HeroButtons({ s, tab }) {
  return (
    <div className="ih-btns">
      <Link to={s.to} className="ih-btn light" tabIndex={tab}>{t(s.cta || "Learn more")}</Link>
    </div>
  );
}

/** Background clip for a hero slide: loads and plays once while its slide is showing (`run`), holds while the banner is
    off screen, rewinds when the slide leaves. Neither the mouse resting on it nor a finger on it (phones) holds it. It tells the banner its length, whether it is
    moving, and when it ends. Phones get the smaller copy (`small`). The page drawn ahead of time names no clip at all
    (it cannot tell a phone from a desktop): the slide's picture shows until the page starts and picks the right one. */
/* `soon`: this is the next slide, so its clip starts loading now and plays at once when its turn comes. */
function HeroVideo({ src, small, poster, posterSmall, posterMid, active, soon, run, onLength, onMoving, onEnd }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const phone = small && typeof window !== "undefined" && window.matchMedia?.("(max-width: 860px)").matches;
  const mid = phone && window.matchMedia?.(TABLET).matches; // tablets keep the phone clip, but their poster is the tablet still, like the picture under it
  useEffect(() => {
    const v = ref.current;
    if (!v || NO_MOTION) return;
    if (active && v.duration) onLength(Math.round(v.duration * 1000)); // loaded early (soon): its length is known already
    if (active && run) v.play().catch(() => onMoving(false));
    else if (active) v.pause();
    else { v.pause(); try { v.currentTime = 0; } catch { /* not loaded yet */ } }
  }, [active, run]); // eslint-disable-line react-hooks/exhaustive-deps
  if (NO_MOTION) return null;
  const mine = (f) => (e) => { if (active) f(e); };
  return (
    <video ref={ref} className={ready ? "ready" : ""} src={typeof window !== "undefined" && (active || soon || ready) ? (phone ? small : src) : undefined} poster={typeof window === "undefined" ? undefined : mid && posterMid ? posterMid : phone && posterSmall ? posterSmall : poster} muted playsInline preload={active || soon ? "auto" : "none"} aria-hidden="true"
      onLoadedMetadata={mine((e) => onLength(Math.round(e.currentTarget.duration * 1000)))}
      onPlaying={(e) => { setReady(true); mine(() => onMoving(true))(e); }}
      onWaiting={mine(() => onMoving(false))} onPause={mine(() => onMoving(false))} onEnded={mine(onEnd)} />
  );
}

function Hero() {
  const [i, setI] = useState(0);
  /* Only rotate slides and run the slide videos while the banner is on screen. */
  const box = useRef(null);
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    const el = box.current;
    if (!el || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const next = () => setI((n) => (n + 1) % heroSlides.length);
  // the showing slide's clip: its real length and whether it is moving right now (drives the progress bar)
  const [clip, setClip] = useState({ i: -1, len: 0, moving: false });
  const withClip = !!heroSlides[i].video && !NO_MOTION;
  const len = clip.i === i && clip.len ? clip.len : slideMs(heroSlides[i]);
  const moving = clip.i === i && clip.moving;
  useEffect(() => {
    if (!seen) return undefined;
    // A clip slide moves on when its clip ends. While the clip plays there is no timer at all; the guard only runs while it
    // has not started (its length plus 8 s) or has stalled (8 s), so a slow start never cuts a playing clip short.
    if (withClip && moving) return undefined;
    const started = clip.i === i && clip.len > 0;
    const t = setTimeout(next, !withClip ? slideMs(heroSlides[i]) : started ? 8000 : slideMs(heroSlides[i]) + 8000);
    return () => clearTimeout(t);
  }, [i, seen, withClip, moving]); // eslint-disable-line react-hooks/exhaustive-deps
  // Finger swipe (phones and tablets): a mostly horizontal move of 40px or more changes the slide; vertical moves still scroll the page.
  const touch = useRef(null);
  const n = heroSlides.length;
  const onTouchStart = (e) => { const p = e.touches[0]; touch.current = { x: p.clientX, y: p.clientY }; };
  const onTouchEnd = (e) => {
    const s = touch.current; touch.current = null;
    if (!s) return;
    const p = e.changedTouches[0]; const dx = p.clientX - s.x; const dy = p.clientY - s.y;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) setI((k) => (k + (dx < 0 ? 1 : n - 1)) % n);
  };
  return (
    <section ref={box} className="ih-hero" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onTouchCancel={() => { touch.current = null; }} aria-roledescription="carousel">
      {heroSlides.map((s, n) => (
        <article key={s.title} className={`ih-slide${n === i ? " on" : ""}${s.cls ? ` ${s.cls}` : ""}`} aria-hidden={n !== i}>
          <>
              {s.imagePhone ? (
                <picture>
                  {s.imageTablet && <source media={TABLET} srcSet={pic(s.imageTablet)} />}
                  <source media="(max-width: 860px)" srcSet={pic(s.imagePhone)} />
                  <img src={pic(s.image)} alt="" className={BAND.test(s.image) ? "ih-band" : undefined} />
                </picture>
              ) : <img src={pic(s.image)} alt="" />}
              {s.video && <HeroVideo src={pic(s.video)} small={s.videoPhone || s.videoSmall} poster={pic(s.image)} posterSmall={s.imagePhone && pic(s.imagePhone)} posterMid={s.imageTablet && pic(s.imageTablet)} active={n === i} soon={seen && n === (i + 1) % heroSlides.length} run={seen}
                onLength={(l) => setClip((c) => ({ ...c, i: n, len: l }))} onMoving={(m) => setClip((c) => ({ ...c, i: n, len: c.i === n ? c.len : 0, moving: m }))} onEnd={next} />}
              <div className="ih-slide-copy">
                <p className="ih-top">{t(s.eyebrow)}</p>
                <SlideTitle>{t(s.title)}</SlideTitle>
                <p className={`ih-slogan${s.long ? " long" : ""}`}>{t(s.text)}</p>
                <HeroButtons s={s} tab={n === i ? 0 : -1} />
              </div>
          </>
        </article>
      ))}
      <button type="button" className="ih-hero-arrow prev" aria-label={t("Previous slide")} onClick={() => setI((i + heroSlides.length - 1) % heroSlides.length)}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M16 5L9 12L16 19" stroke="white" strokeWidth="2.5" strokeLinejoin="round" /></svg>
      </button>
      <button type="button" className="ih-hero-arrow next" aria-label={t("Next slide")} onClick={() => setI((i + 1) % heroSlides.length)}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M8 5L15 12L8 19" stroke="white" strokeWidth="2.5" strokeLinejoin="round" /></svg>
      </button>
      <div className="ih-pages">
        {heroSlides.map((s, n) => (
          <button key={s.title} type="button" aria-label={`${n + 1} / ${heroSlides.length}: ${t(s.title)}`} className={n === i ? "on" : ""} onClick={() => setI(n)}>
            <em>{t(s.title)}</em>
            <i><span style={n === i ? { animationDuration: `${len}ms`, animationPlayState: !seen || (withClip && !moving) ? "paused" : "running" } : undefined} /></i>
          </button>
        ))}
      </div>
    </section>
  );
}

/* Insta360's card has "Learn more" + "Buy now", both leading to the product page. Here the left control adds to the cart instead:
   it adds the first available option (the one the product page preselects), stays on the page and confirms for a moment.
   The right one leads to the product page and says so ("Learn more"): nothing is bought by clicking it. */
// Monthly figure = price ÷ 24, the same "24-month payment" 1laser.com shows on its product pages ($4,399 → $183.29/mo.).
// It is an illustration, not an offer: the real rate and term depend on the lender's approval.

/* A machine's card turns the machine by itself while the card is on screen (cardVideo in site.js), on white that the card
   blends into its own colour, so the words and buttons stay as they are; the pointer on the card (or the keyboard in it)
   stops it where it is, and it goes on when the pointer leaves (the user, 12-22: "自动播放，鼠标放上去暂停"). A clip may be
   a passage of a longer video: it starts at "start", starts over at "end", and may run slower ("rate"). It is fetched once
   the page itself has loaded and the card is seen, and not at all for visitors who asked for less motion or less data:
   they, and phones that refuse to play, keep the still picture. */
const mayTurn = () => !NO_MOTION && "IntersectionObserver" in window && !navigator.connection?.saveData && !/(^|-)2g$/.test(navigator.connection?.effectiveType || "");
function useCardClip(clip) {
  const card = useRef(null);
  const ref = useRef(null);
  const [seen, setSeen] = useState(false); // at least half of the card is on screen
  const [armed, setArmed] = useState(false); // it has been: the clip is in the page
  const [held, setHeld] = useState(false); // the pointer or the keyboard is on the card
  const [shown, setShown] = useState(false); // the first frames came: the clip covers the still picture from here on
  const start = clip?.start || 0;
  useEffect(() => {
    if (!clip || !mayTurn()) return undefined;
    const io = new IntersectionObserver((es) => setSeen(es[es.length - 1].isIntersecting), { threshold: 0.5 });
    const watch = () => { if (card.current) io.observe(card.current); };
    if (document.readyState === "complete") watch(); else window.addEventListener("load", watch, { once: true });
    return () => { window.removeEventListener("load", watch); io.disconnect(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (seen) setArmed(true); }, [seen]);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (seen && !held) { v.playbackRate = clip?.rate || 1; v.play().catch(() => {}); } // refused or interrupted: the card stays as it is
    else v.pause(); // where it is, not back at the front
  }, [seen, held, armed]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!clip) return { cls: "", card: {}, clip: null };
  const again = (e) => { const v = e.currentTarget; if ((clip.end && v.currentTime >= clip.end) || v.currentTime < start - 0.5) v.currentTime = start; }; // the passage only, also after the video's own end
  const mouse = (on) => (e) => { if (e.pointerType === "mouse") setHeld(on); }; // a finger only passes over a card
  return {
    cls: shown ? " clip-on" : "",
    card: {
      ref: card, onPointerEnter: mouse(true), onPointerLeave: mouse(false),
      onFocus: (e) => { if (e.target.matches(":focus-visible")) setHeld(true); },
      onBlur: (e) => { if (!e.currentTarget.contains(e.relatedTarget) && !e.currentTarget.matches(":hover")) setHeld(false); },
    },
    clip: !armed ? null : <video ref={ref} className="ih-card-clip" src={start ? `${clip.src}#t=${start}` : clip.src} style={clip.pos ? { objectPosition: clip.pos } : undefined} muted loop playsInline preload="auto" tabIndex={-1} aria-hidden="true" onPlaying={() => setShown(true)} onTimeUpdate={again} />,
  };
}

function HomeCard({ p }) {
  const turn = useCardClip(p.kind === "machine" ? cardVideo[p.handle] : null);
  return (
    <article className={`ih-card${turn.cls}`} {...turn.card}>
      {turn.clip}
      <div className="ih-card-info">
        <h3><Link to={`/products/${p.handle}`}>{p.name}</Link></h3>
        <p>{t(shortSlogans[p.handle] || p.tagline)}</p>
      </div>
      <Link to={`/products/${p.handle}`} className="ih-card-media" tabIndex={-1} aria-hidden="true"><img src={img(frontImg(p), 700)} alt="" loading="lazy" className={p.kind === "machine" ? "front" : undefined} /></Link>
      {/* drawn ahead of time by the theme build: the theme prints today's price here (snippets/os26-card-price.liquid) */}
      {PRERENDER ? <p className="ih-card-price" data-os26-price={p.handle} data-os26-kind={soon(p.handle) ? "soon" : p.kind} /> : <><p className="ih-card-price">
        {p.priceVaries && <span>{t("From")}</span>}
        <b>{money(p.price)}</b>
        {p.compareAt > p.price && <s>{money(p.compareAt)}</s>}
        {p.compareAt > p.price && <><span className="ih-card-break" aria-hidden="true" /><em>{t("Save")} {money(p.compareAt - p.price)}</em></>}
      </p>
      {p.kind === "machine" && !soon(p.handle) && ( /* not for sale yet: no payment plan */
        <p className="ih-card-monthly">{t("or")} <b>{monthlyText(p.price)}</b>{t("/mo for 24 months (est. 15% APR)")}</p>
      )}</>}
      <div className="ih-card-btns">
        <AddButton product={p} className="ih-btn line sm" />
        <Link to={`/products/${p.handle}`} className="ih-btn dark sm">{t("Learn more")}</Link>
      </div>
    </article>
  );
}

function ProductBlock() {
  const tabsRef = useDragScroll({ wheel: true });
  const [ti, setTi] = useState(0);
  const tab = homeTabs[ti];
  const machines = !!tab.picks; // the finder only belongs with the machine tabs
  useEffect(() => {
    const back = () => setTi((n) => (homeTabs[n].picks ? n : 0));
    window.addEventListener("onelaser:finder", back);
    return () => window.removeEventListener("onelaser:finder", back);
  }, []);
  const list = (tab.picks ? tab.picks.map((h) => byHandle[h]) : products.filter((p) => p.category === tab.collection || (tab.collection === "materials" && p.kind === "material"))).filter(Boolean).slice(0, 6);
  return (
    <section className="ih-products">
      <div className="ih-wrap"><h2 className="ih-h2 narrow">{t("Find the laser that fits your work.")}</h2></div>
      <div className="ih-sticky">
        <div className="ih-wrap">
          <div className="ih-tabs" role="tablist" ref={tabsRef}>
            {homeTabs.map((x, n) => <button key={x.label} type="button" role="tab" aria-selected={n === ti} className={n === ti ? "on" : ""} onClick={(e) => { setTi(n); const b = e.currentTarget.getBoundingClientRect(), r = e.currentTarget.parentElement; r.scrollTo({ left: r.scrollLeft + b.left - r.getBoundingClientRect().left - (r.clientWidth - b.width) / 2, behavior: "smooth" }); /* phones: bring the tapped tab fully into view */ }}>{t(x.label)}</button>)}
          </div>
        </div>
      </div>
      <div className="ih-wrap">
        {tab.note && <p className="ih-tab-note" key={`n${ti}`}>{t(tab.note)} · {t("from")} <b>{money(Math.min(...list.map((p) => p.price)))}</b></p>}
        <div className="ih-grid" key={ti}>
          <div className="ih-row">
            {list.slice(0, machines ? 4 : 6).map((p) => (
              <HomeCard key={p.handle} p={p} />
            ))}
          </div>
          {machines && <FinderCard />}
        </div>
        {machines && <div id="fc-result" />}
        <div className="ih-viewall"><Link to={tab.all}>{t("View all")}</Link></div>
        <p className="ih-acc">
          <span>{t("Accessories")}:</span>
          {[["Rotary attachments", "/collections/rotary"], ["Fume extractors", "/collections/fume"], ["Chillers", "/collections/cooling"], ["Lenses & optics", "/collections/optics"], ["Materials", "/collections/materials"]].map(([l, u]) => <Link key={u} to={u}>{t(l)}</Link>)}
        </p>
        {machines && <FinderHelp />}
      </div>
    </section>
  );
}

/* Video module: pill tabs per product line, one large player on the left and the rest of the list on the right.
   Clicking a row loads it into the player; nothing from YouTube loads until a video is played (privacy-enhanced embed). */
const thumb = (id) => `https://i.ytimg.com/vi/${id}/hq720.jpg`;
const thumbSet = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg 320w, https://i.ytimg.com/vi/${id}/hqdefault.jpg 480w`; // the list shows ~140px frames (desktop and phone): 320-480px is plenty (was 1280px, ~1.6 MB for the list); hqdefault's letterbox bars fall outside the 16:9 crop
const thumbFallback = (e, id) => { if (!e.target.dataset.fb) { e.target.dataset.fb = 1; e.target.removeAttribute("srcset"); e.target.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; } };

/* Trust strip right above the videos: four facts, each a door to its proof. All real:
   Judge.me owner rating (homeReviews), U.S. company (homeStandard), 3-2-1 warranty on XRF + Hydra and 30-day returns
   (homeFaq), FOX & Discovery coverage (the OneLaser videos below). */
const faqText = (q) => homeFaq.find(([k]) => k.startsWith(q))?.[1] || "";

/** One dialog per trust fact or promise, so visitors stay on the home page; each ends with a link to the full page.
    Everything shown is real: Judge.me averages, homeStandard, footer contacts, homeFaq answers, the training product,
    the financing options and OneLaser's own videos. The payment figure is a plain estimate, marked as such. */
const DLG_HEAD = {
  reviews: ["star", "Owner reviews"], company: ["flag", "U.S. company"], warranty: ["shield", "Warranty and returns"],
  returns: ["refresh", "Picked the wrong one?"], support: ["headset", "Stuck on a job?"], training: ["user", "First laser?"],
  financing: ["card", "Budget tight?"], fox: ["tv", "TV feature"], call: ["calendar", "How the call works"], sources: ["search", "Sources"], book: ["calendar", "Book a free call"], policy: ["shield", "Policies"],
};
const FIN_MACHINES = ["onelaser-xrf-desktop-laser-machine", "cobra-10-100w-co2-laser-engraver-cutter", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", "hydra-16-gen-2-70w-rf-co2-dual-laser-machine"];
const Faces = () => <span className="tdlg-faces" aria-hidden="true">{[1, 2, 3].map((n) => <img key={n} src={asset(`team-${n}.jpg`)} alt="" />)}</span>;

/** Phone sheets: drag down from the top (sheet scrolled to its top) to close; a short drag springs back. */
function useSwipeClose(onClose) {
  const st = useRef(null);
  return {
    onTouchStart: (e) => { const el = e.currentTarget; st.current = el.scrollTop <= 0 ? { y: e.touches[0].clientY, el, dy: 0 } : null; },
    onTouchMove: (e) => {
      const s = st.current; if (!s) return;
      s.dy = Math.max(0, e.touches[0].clientY - s.y);
      if (s.dy > 0 && s.el.scrollTop <= 0) { s.el.style.transition = "none"; s.el.style.transform = `translateY(${s.dy}px)`; }
    },
    onTouchEnd: () => {
      const s = st.current; st.current = null; if (!s) return;
      s.el.style.transition = "transform .25s ease"; s.el.style.transform = "";
      if (s.dy > 110) onClose();
    },
  };
}

export function TrustDialog({ kind, onClose, onTrustpilot, onBook, start, children }) {
  const [film, setFilm] = useState(false);
  const [clip, setClip] = useState(PRESS[0]);
  /* financing: opened from a cart or a machine, it starts on that amount or machine (start = { h, amount }) */
  // only machines the store sells right now can be picked; the estimate starts on one of them, never on a machine that is gone
  const finList = (start?.h && byHandle[start.h] && !FIN_MACHINES.includes(start.h) ? [start.h, ...FIN_MACHINES] : FIN_MACHINES).filter((h) => byHandle[h]);
  const [fin, setFin] = useState({ h: start?.amount > 0 ? "cart" : start?.h && byHandle[start.h] ? start.h : byHandle[FIN_MACHINES[2]] ? FIN_MACHINES[2] : finList[0] || "", n: start?.amount > 0 || start?.h ? 24 : 36 });
  const quotes = useRef(null);
  const swipe = useSwipeClose(onClose);
  const box = useRef(null);
  useFocusTrap(box);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && isTopDialog(box.current) && onClose();
    window.addEventListener("keydown", onKey);
    const unlock = lockScroll();
    return () => { window.removeEventListener("keydown", onKey); unlock(); };
  }, [onClose]);
  const More = ({ href, to, ghost, children }) => (href ? <Link href={href} className={`tdlg-more${ghost ? " ghost" : ""}`}>{children} <Icon name="arrow" size={16} /></Link> : <Link to={to} className={`tdlg-more${ghost ? " ghost" : ""}`}>{children} <Icon name="arrow" size={16} /></Link>);
  const Head = ({ title, sub }) => {
    const [, kicker] = DLG_HEAD[kind];
    return (
      <header className="tdlg-head">
        <p className="tdlg-kicker">{t(kicker)}</p>
        <h3>{title}</h3>
        {sub && <p className="tdlg-sub">{sub}</p>}
      </header>
    );
  };
  const Contacts = () => (
    <ul className="tdlg-contact">
      {footer.contact.map(([label, value, href]) => <li key={label}><a href={href}><Icon name={/^tel:/.test(href) ? "phone" : "mail"} size={20} /><span><b>{value}</b><small>{t(label)}</small></span></a></li>)}
    </ul>
  );
  let body;
  if (children) {
    body = children;
  } else if (kind === "finder") {
    body = (
      <>
        <div className="tdlg-finder"><FinderCard modal /></div>
        <div id="fc-result-modal" className="tdlg-finder-result" />
      </>
    );
  } else if (kind === "reviews") {
    const own = reviewSet(start?.series); // opened on a Hydra page: Hydra owners only, and no Trustpilot (its reviews are about other machines)
    body = (
      <>
        <Head title={<span className="tdlg-score"><b>{own.average}</b><span className="tdlg-stars" aria-hidden="true">★★★★★</span></span>} sub={`${t("Average of")} ${own.count} ${t("owner reviews on 1laser.com product pages (Judge.me).")}`} />
        {/* where the average comes from: each machine's own score, linked to that machine's review section on 1laser.com */}
        <ul className="tdlg-rated">
          {own.machines.map((m) => (
            <li key={m.handle}><Link href={m.url}><b>{m.name}</b><span className="tdlg-stars sm" aria-hidden="true">★</span><em>{m.avg}</em><small>{m.count} {t("reviews")}</small><Icon name="arrow" size={14} /></Link></li>
          ))}
        </ul>
        <div className="tdlg-qhead"><b>{t("In their words")}</b><span><button type="button" aria-label={t("Previous")} onClick={() => quotes.current?.scrollBy({ left: -300, behavior: "smooth" })}><Icon name="chevron" size={16} /></button><button type="button" aria-label={t("Next")} onClick={() => quotes.current?.scrollBy({ left: 300, behavior: "smooth" })}><Icon name="chevron" size={16} /></button></span></div>
        <ul className="tdlg-quotes row" ref={quotes}>
          {own.items.map((r) => <li key={r.name}><span className="tdlg-stars sm" aria-label={`${r.rating || 5} / 5`}>{"★".repeat(r.rating || 5)}</span><p>“{r.text}”</p><small>{r.name} · {r.product} · {r.date}</small></li>)}
        </ul>
        {!start?.series && <div className="tdlg-links">
          <button type="button" className="tdlg-more ghost" onClick={onTrustpilot}>{t("Trustpilot")}: {trustpilot.score} · {trustpilot.count} {t("reviews")} <Icon name="arrow" size={16} /></button>
        </div>}
      </>
    );
  } else if (kind === "company") {
    body = (
      <>
        <div className={`tdlg-photo${film ? " film" : ""}`}>
          {film ? embed(...BRAND_FILM) : (
            <>
              <img src={img(homeStandard.image, 1400)} alt={t("OneLaser headquarters in the United States")} />
              <button type="button" className="icred-film" onClick={() => setFilm(true)}>
                <i aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg></i>
                <span><small>{t("Brand film")}</small><b>{t("What makes OneLaser different")}</b></span>
              </button>
            </>
          )}
        </div>
        <Head title={t("A U.S. company you can reach")} sub={t(homeStandard.text)} />
        <div className="tdlg-team"><Faces /><span><b>{t("Real people, ready to help you compare machines and plan your next step.")}</b></span></div>
        <ul className="tdlg-points two">{homeStandard.points.map(([h, x]) => <li key={h}><Icon name="check" size={18} /><span><b>{t(h)}</b>{t(x)}</span></li>)}</ul>
        <p className="tdlg-addr"><Icon name="pin" size={18} /><span><b>{t("Headquarters")}</b>{footer.address}</span></p>
        <Contacts />
        <div className="tdlg-links"><More href="https://www.1laser.com/pages/about-us">{t("About OneLaser")}</More></div>
      </>
    );
  } else if (kind === "warranty") {
    body = (
      <>
        <Head title={t("Covered after you buy")} />
        <div className="tdlg-timeline">
          {[[3, "years mechanical", "Frame, motion system and mechanical parts"], [2, "years electrical", "Power, control board and electronics"], [1, "year optics", "Optical components and laser source parts"]].map(([n, l, x]) => (
            <div key={l}><b>{n}</b><span><strong>{t(l)}</strong><small>{t(x)}</small></span><i><em style={{ width: `${(n / 3) * 100}%` }} /></i></div>
          ))}
          <p>{t("X Series (XRF, XT) and Hydra machines.")}</p>
        </div>
        <div className="tdlg-terms">
          <div><b>Cobra</b><span>{t("1 year on mechanical and electrical parts. Optical lenses are not covered.")}</span></div>
          <div><b>VertiGo</b><span>{t("1 year on mechanical and electrical parts, 6 months on the laser source, 1 month on lens and mirror.")}</span></div>
        </div>
        <div className="tdlg-cards"><section><b className="tdlg-big">30</b><p className="tdlg-days">{t("day returns")}</p><p>{t(faqText("Can I return"))}</p></section>
          <section><Faces /><p className="tdlg-days">{t("U.S.-based support")}</p><p>{t(faqText("How does support"))}</p></section></div>
        <div className="tdlg-links">
          <More href="https://www.1laser.com/pages/warranty-policy">{t("Warranty policy")}</More>
          <More href="https://www.1laser.com/pages/refund-policy" ghost>{t("Refund policy")}</More>
        </div>
      </>
    );
  } else if (kind === "returns") {
    body = (
      <>
        <Head title={SHOP ? t(SHOP_COPY.returnsHead) : t("Use it on real jobs first")} />
        <ol className="tdlg-steps">
          <li><b>1</b><span><strong>{t("Order your machine")}</strong><small>{SHOP ? t(SHOP_COPY.returnsOrder) : t("Pay in full, or spread the cost with financing.")}</small></span></li>
          <li><b>2</b><span><strong>{t("Put it to work")}</strong><small>{t("Run real jobs on your own materials.")}</small></span></li>
          <li><b>3</b><span><strong>{t("Not right? Return it within 30 days")}</strong><small>{t(faqText("Can I return"))}</small></span></li>
        </ol>
        <div className="tdlg-callout"><Faces /><span><b>{t("Want to pick right the first time?")}</b><small>{t("Not sure it is the right machine? A free call with a laser expert before you order is the surest way to pick right.")}</small></span></div>
        <div className="tdlg-links">
          <More to="/pages/sales-consultation">{t("Book a free call")}</More>
          <More href="https://www.1laser.com/pages/refund-policy" ghost>{t("Refund policy")}</More>
        </div>
      </>
    );
  } else if (kind === "support") {
    const tr = byHandle["engineer-1-on-1-training-support"];
    body = (
      <>
        <Head title={t("Real people who know these machines")} sub={t(faqText("How does support"))} />
        <div className="tdlg-team"><Faces /><span><b>{t("U.S.-based support")}</b><small>{t("Talk to real laser engineers.")}</small></span></div>
        <Contacts />
        {tr && (
          <div className="tdlg-upsell">
            <img src={img(tr.images[0], 300)} alt="" />
            <span><b>{t("One engineer, one-on-one, for your machine")}</b><small>{money(tr.price)}{tr.compareAt > tr.price && <s>{money(tr.compareAt)}</s>}</small></span>
            <AddButton product={tr} className="ih-btn line sm" drop="up" />
          </div>
        )}
        <div className="tdlg-links">
          <More href="https://zohodesk.1laser.com/portal/en/newticket">{t("Open a support ticket")}</More>
          <More to="/wiki" ghost>{t("Product knowledge base")}</More>
        </div>
      </>
    );
  } else if (kind === "training") {
    const p = byHandle["engineer-1-on-1-training-support"];
    body = (
      <>
        <div className="tdlg-train">
          {p && <div className="tdlg-train-pic"><img src={img(p.images[0], 1000)} alt="" /></div>}
          <div className="tdlg-train-body">
            <p className="tdlg-kicker">{t("First laser?")}</p>
            <h3>{t("One engineer, one-on-one, for your machine")}</h3>
            <p className="tdlg-chips"><span><Icon name="calendar" size={16} />{t("Live video")}</span><span><Icon name="user" size={16} />{t("One-on-one")}</span></p>
            <p className="tdlg-sub">{t("A live video session with an experienced OneLaser technician: machine assembly, software setup and troubleshooting, so you start cutting and engraving faster and avoid costly mistakes.")}</p>
            <ul className="tdlg-train-points">{["Machine assembly", "Software setup", "Troubleshooting", "Fine-tuning your workflow"].map((x) => <li key={x}><Icon name="check" size={16} />{t(x)}</li>)}</ul>
            {p && <div className="tdlg-train-buy">
              <p className="tdlg-price"><b>{money(p.price)}</b>{p.compareAt > p.price && <><s>{money(p.compareAt)}</s><em>{t("Save")} {money(p.compareAt - p.price)}</em></>}</p>
              <div className="tdlg-links">
                <AddButton product={p} className="tdlg-more" drop="up" />
                <More to={`/products/${p.handle}`} ghost>{t("Full details")}</More>
              </div>
            </div>}
          </div>
        </div>
      </>
    );
  } else if (kind === "call") {
    // Hours and steps are the consultation page's (1laser.com/pages/sales-consultation): 30 minutes, Mon–Fri, Pacific time.
    body = (
      <>
        <Head title={t("Free 30-minute phone call")} sub={t("Monday to Friday, 10:00–11:30 AM and 2:00–4:30 PM Pacific time. No obligation to buy.")} />
        <ol className="tdlg-steps">
          {[["Tell us what you want to make", "Share your materials, production goals, available space and budget."], ["Find the right setup", "Talk through suitable machines, configurations and accessories with our team."], ["Know your next steps", "Discuss pricing, setup needs and what to consider before making a decision."]].map(([h, x], n) => (
            <li key={h}><b>{n + 1}</b><span><strong>{t(h)}</strong><small>{t(x)}</small></span></li>
          ))}
        </ol>
        <div className="tdlg-callout"><Faces /><span><b>{t("Do I need to know which machine I want?")}</b><small>{t("No. A rough idea of what you want to make is enough.")}</small></span></div>
        <div className="tdlg-links">
          {onBook ? <button type="button" className="tdlg-more" onClick={onBook}>{t("Pick a time")} <Icon name="arrow" size={16} /></button> : <More to="/pages/sales-consultation">{t("Pick a time")}</More>}
        </div>
      </>
    );
  } else if (kind === "financing") {
    const m = byHandle[fin.h];
    const amount = fin.h === "cart" ? start.amount : m?.price || 0;
    const pay = amount ? perMonth(amount, FIN_APR, fin.n) : 0;
    body = (
      <>
        <Head title={t("Spread the cost four ways")} />
        <div className="tdlg-calc">
          <label><span>{t("Machine")}</span><select value={fin.h} onChange={(e) => setFin((f) => ({ ...f, h: e.target.value }))}>{start?.amount > 0 && <option value="cart">{start.label || t("My cart")} · {money(start.amount)}</option>}{finList.map((h) => <option key={h} value={h}>{byHandle[h].name} · {money(byHandle[h].price)}</option>)}</select></label>
          <div className="tdlg-seg">{[12, 24, 36, 60].map((n) => <button key={n} type="button" className={fin.n === n ? "on" : ""} onClick={() => setFin((f) => ({ ...f, n }))}>{tf("{n} months", { n })}</button>)}</div>
          {amount > 0 && <p className="tdlg-pay"><b>{money(Math.round(pay))}</b><span>/{t("mo")}</span><small>{t("Estimate at 15% APR. Your rate is set by the lender.")}{SHOP && CREDIT_NOTE}</small></p>}
        </div>
        <ul className="tdlg-fin">
          <li><b>{t("OneLaser Subsidy Loan")}</b><span>{t("$0 down, first 3 months payment-free, up to 60 months.")}</span></li>
          <li><b>{t("First Citizens Bank")}</b><span>{t("Equipment finance for established businesses.")}</span></li>
          <li><b>{t("Shop Pay Installments")}</b><span>{t("3, 6 or 12 monthly payments, chosen at checkout.")}</span></li>
          <li><b>ClickLease</b><span>{t("Lease to own, $0 down, approval in minutes.")}</span></li>
        </ul>
        <div className="tdlg-links"><More to={fin.h === "cart" ? `/pages/financing?amount=${start.amount}&n=${fin.n}${start.h ? `&p=${start.h}` : ""}` : `/pages/financing?p=${fin.h}&n=${fin.n}`}>{t("Compare all financing options")}</More></div>
      </>
    );
  } else {
    body = (
      <>
        <div className="tdlg-video"><iframe key={clip[0]} src={`https://www.youtube-nocookie.com/embed/${clip[0]}?autoplay=1&rel=0${CLIP_START[clip[0]] ? `&start=${CLIP_START[clip[0]]}` : ""}`} title={clip[2]} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen /></div>
        <Head title={t(clip[2])} />
        <ul className="tdlg-clips">
          {PRESS.map((c) => (
            <li key={c[0]}><button type="button" className={c[0] === clip[0] ? "on" : ""} onClick={() => setClip(c)}>
              <img src={thumb(c[0])} onError={(e) => thumbFallback(e, c[0])} alt="" /><span><small>{t(c[1])}</small><b>{t(c[2])}</b></span>
            </button></li>
          ))}
        </ul>
      </>
    );
  }
  return (
    <div className="tdlg-scrim" onClick={onClose}>
      <div ref={box} className={`tdlg tdlg-${kind}`} role="dialog" aria-modal="true" aria-label={t(DLG_HEAD[kind]?.[1] || "Find my machine")} onClick={(e) => e.stopPropagation()} {...swipe}>
        <span className="tdlg-grab" aria-hidden="true" />
        <button type="button" className="tdlg-x" aria-label={t("Close")} onClick={onClose}><Icon name="close" size={20} /></button>
        {body}
      </div>
    </div>
  );
}


/* Press and brand-film clips, shown in the company and FOX dialogs. Real OneLaser videos only. */
const PRESS = [
  ["seseyuxIZt4", "TV feature", "As seen on FOX & Discovery"],
  ["8tn7O69iCnQ", "FOX News", "Picked as a best holiday DIY gift"],
  ["KAtO7_wkmMk", "Trade show", "APA Show 2025, International Personalization Expo"],
  ["waBw5gDMPIM", "Conference", "Hands-on at the Next Level Maker Conference"],
];
const BRAND_FILM = ["_dv0xXmHSiA", "Engineered in the USA: What Makes OneLaser Different"];
// where a clip starts when it plays: past the intro of the TV feature, at OneLaser's booth in the trade-show video
const CLIP_START = { seseyuxIZt4: 3, KAtO7_wkmMk: 353 };
const embed = (id, title) => <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${CLIP_START[id] ? `&start=${CLIP_START[id]}` : ""}`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />;
/* Video wall: one large player and a list of OneLaser's own clips (brand film, TV, news, trade show, conference).
   Picking a clip loads it into the player and plays it there; nothing leaves the page. */
const CLIPS = [[BRAND_FILM[0], "Brand film", "What makes OneLaser different"], ...PRESS, ...wallMoreFilms];
function Credibility() {
  const [cur, setCur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [id, tag, title] = CLIPS[cur];
  const pick = (n) => { setCur(n); setPlaying(true); };
  /* The list holds more clips than fit beside the player: up/down buttons under it say so and page through it (on a
     phone the list is a sideways swipe row, and the same buttons page it left and right). They hide when everything fits. */
  const list = useRef(null);
  const [nav, setNav] = useState({ axis: "", start: true, end: false });
  useEffect(() => {
    const el = list.current; if (!el) return;
    const read = () => {
      const axis = el.scrollHeight > el.clientHeight + 2 ? "y" : el.scrollWidth > el.clientWidth + 2 ? "x" : "";
      const pos = axis === "y" ? el.scrollTop : el.scrollLeft, max = axis === "y" ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      setNav({ axis, start: pos <= 2, end: pos >= max - 2 });
    };
    read();
    el.addEventListener("scroll", read, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(read) : null; // older browsers: read on window resize instead
    if (ro) ro.observe(el); else window.addEventListener("resize", read);
    return () => { el.removeEventListener("scroll", read); if (ro) ro.disconnect(); else window.removeEventListener("resize", read); };
  }, []);
  const page = (dir) => {
    const el = list.current; if (!el) return;
    if (nav.axis === "y") el.scrollBy({ top: dir * el.clientHeight * 0.8, behavior: "smooth" });
    else el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  return (
    <section className="ih-block icred">
      <div className="ih-wrap">
        <p className="icred-kicker">{t("California HQ · U.S. support")}</p>
        <h2 className="ih-h2 narrow">{t("See why OneLaser leads the way in CO₂ lasers.")}</h2>
        <div className="icv">
          <div className="icv-main">
            <div className="icv-player">
              {playing ? embed(id, title) : (
                <button type="button" onClick={() => setPlaying(true)} aria-label={`${t("Play video")}: ${t(title)}`}>
                  <img src={cur === 0 ? img(homeStandard.image, 1400) : thumb(id)} onError={(e) => thumbFallback(e, id)} alt="" loading="lazy" />
                  <span className="icv-play" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg></span>
                </button>
              )}
            </div>
            <p className="icv-meta"><small>{t(tag)}</small><b>{t(title)}</b></p>
          </div>
          <div className="icv-side">
          <ol className={`icv-list${nav.axis && !nav.end ? " more" : ""}`} ref={list}>
            {CLIPS.map(([cid, ctag, ctitle], n) => (
              <li key={cid}>
                <button type="button" className={n === cur ? "on" : ""} aria-current={n === cur ? "true" : undefined} onClick={() => pick(n)}>
                  <span className="icv-thumb"><img src={thumb(cid)} srcSet={thumbSet(cid)} sizes="150px" onError={(e) => thumbFallback(e, cid)} alt="" loading="lazy" />{n === cur && playing ? <em>{t("Playing")}</em> : <i aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg></i>}</span>
                  <span className="icv-text"><small>{t(ctag)}</small><b>{t(ctitle)}</b></span>
                </button>
              </li>
            ))}
          </ol>
          {nav.axis && (
            <div className={`icv-nav icv-nav-${nav.axis}`}>
              <span>{tf("{n} videos", { n: CLIPS.length })}</span>
              <button type="button" aria-label={t("Previous videos")} disabled={nav.start} onClick={() => page(-1)}><Icon name="chevron" size={18} /></button>
              <button type="button" aria-label={t("More videos")} disabled={nav.end} onClick={() => page(1)}><Icon name="chevron" size={18} /></button>
            </div>
          )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Read all reviews": the Trustpilot profile figures and a selection of reviews in a dialog, so the visitor stays on the page. */
/* Owners band: a full-width dark band of owners' videos, one tall card each (a frame from inside the video, the owner,
   the machine, what they make). A card plays its video in a dialog; arrows and drag scroll the row (ownerVideos). */
function OwnerReel() {
  const row = useDragScroll();
  const slide = (dir) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: "smooth" });
  const [video, setVideo] = useState(null);
  const box = useRef(null);
  useFocusTrap(box, !!video);
  useEffect(() => {
    if (!video) return undefined;
    const unlock = lockScroll();
    const close = (e) => e.key === "Escape" && isTopDialog(box.current) && setVideo(null);
    window.addEventListener("keydown", close);
    return () => { unlock(); window.removeEventListener("keydown", close); };
  }, [video]);
  return (
    <section className="ih-block iown">
      <div className="ih-wrap iown-head">
        <div>
          <p className="ist-kicker">{t("Straight from owners")}</p>
          <h2 className="ih-h2">{t("Watch owners put OneLaser to work.")}</h2>
          <p className="iown-sub">{t("Car interiors, wooden maps, pottery and hat patches. Owners show what they make and how the machine fits in.")}</p>
        </div>
        <div className="ih-arrows iown-arrows">
          <button type="button" aria-label={t("Previous")} onClick={() => slide(-1)}><Icon name="chevron" size={16} /></button>
          <button type="button" aria-label={t("Next")} onClick={() => slide(1)}><Icon name="chevron" size={16} /></button>
        </div>
      </div>
      <ul className="ih-scroller iown-row" ref={row}>
        {ownerVideos.map((v) => (
          <li key={v.id}>
            <button type="button" className="iown-card" onClick={() => setVideo(v)} aria-label={`${t("Play video")}: ${t(v.who)}, ${t(v.what)}`}>
              <img src={`https://i.ytimg.com/vi/${v.id}/${v.frame}.jpg`} onError={(e) => thumbFallback(e, v.id)} alt="" loading="lazy" style={{ objectPosition: `${v.pos} 0` }} />
              <span className="iown-tag">{t(v.machine)}</span>
              <span className="iown-play" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg></span>
              <span className="iown-text"><b>{t(v.who)}</b>{v.where && <small>{v.where}</small>}<em>{t(v.what)}</em></span>
            </button>
          </li>
        ))}
      </ul>
      {video && (
        <div ref={box} className="is-modal" role="dialog" aria-modal="true" aria-label={t(video.who)} onClick={() => setVideo(null)}>
          <button type="button" aria-label={t("Close video")}><Icon name="close" size={18} /></button>
          <div onClick={(e) => e.stopPropagation()}>
            <iframe src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0${video.start ? `&start=${video.start}` : ""}`} title={t(video.who)} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          </div>
        </div>
      )}
    </section>
  );
}

/* Built to last: what keeps a OneLaser running for years. A big machine picture, four points, then three close-ups
   with captions (buildQuality). */
function BuildQuality() {
  const { machine, points, details } = buildQuality;
  return (
    <section className="ih-block ibq">
      <div className="ih-wrap">
        <p className="ist-kicker">{t("Built to last")}</p>
        <h2 className="ih-h2 ibq-h">{t("Built for the long haul.")}<br /><span>{t("Year one and every year after.")}</span></h2>
        <p className="ibq-sub">{t("Every OneLaser is built around a long-life laser source, a rigid frame and safety sensors, so it keeps working through your busiest seasons.")}</p>
        <div className="ibq-machine"><img src={asset(machine)} alt={t("OneLaser Hydra 16 Gen2")} loading="lazy" /></div>
        <ul className="ibq-points">
          {points.map(([head, text]) => (
            <li key={head}><b>{t(head)}</b><p>{t(text)}</p></li>
          ))}
        </ul>
        <ul className="ibq-details">
          {details.map(([src, head, text]) => (
            <li key={head}><figure><img src={img(src, 900)} alt="" loading="lazy" /><figcaption><b>{t(head)}</b> {t(text)}</figcaption></figure></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ReviewsDialog({ onClose }) {
  const box = useRef(null);
  useFocusTrap(box);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && isTopDialog(box.current) && onClose();
    window.addEventListener("keydown", onKey);
    const unlock = lockScroll();
    return () => { window.removeEventListener("keydown", onKey); unlock(); };
  }, [onClose]);
  const tp = trustpilot;
  const Stars = ({ n }) => <span className="tp-stars" aria-label={`${n} / 5`}>{[1, 2, 3, 4, 5].map((k) => <i key={k} className={k <= n ? "on" : ""}>★</i>)}</span>;
  return (
    <div className="tp-scrim" onClick={onClose}>
      <div ref={box} className="tp-dialog" role="dialog" aria-modal="true" aria-label={t("Reviews on Trustpilot")} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="tp-close" aria-label={t("Close")} onClick={onClose}><Icon name="close" size={22} /></button>
        <header className="tp-head">
          <div>
            <p className="tp-kicker">{t("Reviews on Trustpilot")}</p>
            <p className="tp-score"><b>{tp.score}</b><span>/ 5</span><Stars n={Math.round(Number(tp.score))} /></p>
            <p className="tp-count">{t("TrustScore")} · {tp.count} {t("reviews")} · {tp.asOf}</p>
          </div>
          <ul className="tp-bars">
            {tp.stars.map(([n, c]) => <li key={n}><span>{n}★</span><i><b style={{ width: `${(c / tp.count) * 100}%` }} /></i><em>{c}</em></li>)}
          </ul>
        </header>
        <p className="tp-note">{t("Showing a selection of our 4 and 5-star reviews.")}</p>
        <div className="tp-list">
          {tp.items.map((r) => (
            <article key={r.name}>
              <Stars n={r.rating} />
              <h3>{r.title}</h3>
              <p>{r.text}</p>
              <footer><b>{r.name}</b><span>{r.date}</span></footer>
            </article>
          ))}
        </div>
        <p className="tp-foot"><Link href={tp.url}>{t("See all reviews on Trustpilot")} ↗</Link></p>
      </div>
    </div>
  );
}


/* Featured owner quotes (site.js, reviewSet): lines of the real reviews, word for word. They rotate every
   few seconds (paused while the pointer or focus is on them, and not at all with reduced motion); the dots pick one. */

/* Split a quote for the word-by-word reveal: on spaces for Latin text, in pairs of characters for Chinese / Japanese. */
const words = (s) => (/\s/.test(s) ? s.split(/(?<=\s)/) : s.match(/.{1,2}/gu) || [s]);
function QuoteReel({ quotes: QUOTES, items }) {
  const [i, setI] = useState(0);
  const touch = useRef(null); // swipe left / right on phones
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = setTimeout(() => setI((n) => (n + 1) % QUOTES.length), 3800);
    return () => clearTimeout(id);
  }, [i, hold]);
  const r = QUOTES[i];
  // stars from the same review the quote is taken from (Trustpilot ones can be 4 stars)
  const stars = items.find((x) => x.name === r.name)?.rating || 5;
  return (
    <blockquote className="iowners-quote" onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; setHold(true); }} onTouchEnd={(e) => { const s = touch.current; touch.current = null; setHold(false); if (!s) return; const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) setI((n) => (n + (dx < 0 ? 1 : QUOTES.length - 1)) % QUOTES.length); }} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)} aria-live="polite">
      <span className="iowners-mark" aria-hidden="true">“</span>
      <div className="iowners-q" key={i}>
        <span className="iowners-stars" aria-label={`${stars} / 5`}>{[0, 1, 2, 3, 4].map((n) => <i key={n} className={n < stars ? undefined : "off"} style={{ "--s": n }} aria-hidden="true">★</i>)}</span>
        <p aria-label={t(r.q)}>{words(t(r.q)).map((w, n) => <span key={n} aria-hidden="true" style={{ "--w": n }}>{w}</span>)}</p>
        <footer>
          <span className="iowners-avatar" aria-hidden="true">{r.name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("")}</span>
          <span><b>{r.name}</b><small>{r.product}</small></span>
        </footer>
      </div>
      <div className="iowners-nav">
        <button type="button" className="iowners-step" aria-label={t("Previous")} onClick={() => setI((i + QUOTES.length - 1) % QUOTES.length)}><Icon name="chevron" size={16} /></button>
        <div className="iowners-dots" role="tablist" aria-label={t("Owner quotes")}>
          {QUOTES.map((x, n) => <button key={n} type="button" role="tab" aria-selected={n === i} aria-label={`${n + 1} / ${QUOTES.length}`} className={n === i ? (hold ? "on held" : "on") : ""} onClick={() => setI(n)}><i /></button>)}
        </div>
        <button type="button" className="iowners-step next" aria-label={t("Next")} onClick={() => setI((i + 1) % QUOTES.length)}><Icon name="chevron" size={16} /></button>
      </div>
    </blockquote>
  );
}

/* "What owners say": the score of the owners' reviews, the rotating featured quote and the row of reviews (Judge.me
   homeReviews and Trustpilot, word for word). On the home page, and on a machine page that has no reviews of its own
   yet (src/components/PdpReviews.jsx), where `note` says so above the reviews. The score opens the reviews dialog on both:
   the page's one Popup draws it (openPopup), so no page can show the score without it. `series` "hydra": Hydra owners only, in the
   section and in its dialog. */
export function OwnerReviews({ note, series = "" }) {
  const own = reviewSet(series);
  const all = series ? own.items : [...own.items, ...trustpilot.items.map((r) => ({ ...r, product: "Trustpilot" }))];
  /* On a machine page the row starts with the reviews that fill a card (a few lines), then the long ones, then the one-liners:
     the same picture on every machine's page as on the Hydra's (the user, 12-21). */
  const size = (r) => (r.text.length < 120 ? 2 : r.text.length > 260 ? 1 : 0);
  const rows = series || note ? [...all].sort((a, b) => size(a) - size(b)) : all;
  const rv = useDragScroll();
  const rvSlide = (dir) => rv.current?.scrollBy({ left: dir * rv.current.clientWidth * 0.8, behavior: "smooth" });
  const score = (
    <>
      <span className="irv-stars" aria-hidden="true">★★★★★</span>
      <b>{own.average}</b>
      <em>{t("out of 5")} · {series ? tf("{n} {name} reviews", { n: own.count, name: series === "hydra" ? "Hydra" : series.toUpperCase() }) : `${own.count} ${t("machine reviews")}`}</em>
    </>
  );
  return (
    <section className="ih-block irv iowners">
      <div className="ih-wrap">
        <p className="ist-kicker">{t("Real owner reviews")}</p>
        <div className="irv-head">
          <h2 className="ih-h2">{t("What owners say.")}</h2>
          {/* 4.92 is the Judge.me owner average, so it opens the dialog about those reviews (same number); Trustpilot is a
              separate source with its own score and is labelled as such below and inside that dialog. */}
          <button type="button" className="irv-score" aria-haspopup="dialog" onClick={() => openPopup("reviews", { series })}>{score}</button>
        </div>
        {note && <p className="irv-note">{note}</p>}
        <QuoteReel quotes={own.quotes} items={rows} />
        <div className="ih-arrows irv-arrows">
          <button type="button" aria-label={t("Previous")} onClick={() => rvSlide(-1)}><Icon name="chevron" size={16} /></button>
          <button type="button" aria-label={t("Next")} onClick={() => rvSlide(1)}><Icon name="chevron" size={16} /></button>
        </div>
      </div>
      <div className="ih-scroller irv-row" ref={rv}>
          {/* reviews already shown in the big quote above are marked "irv-dup": hidden on wide screens, shown on phones,
              where the big quote is left out */}
          {rows.map((r) => (
            <figure key={r.product + r.name} className={own.quotes.some((x) => x.name === r.name) ? "irv-dup" : undefined}>
              <span className="irv-stars" aria-label={`${r.rating || 5} / 5`}>{"★".repeat(r.rating || 5)}</span>
              <blockquote>“{r.text}”</blockquote>
              <figcaption><b>{r.name}</b><span>{r.product} · {r.date}</span></figcaption>
            </figure>
          ))}
      </div>
    </section>
  );
}

export default function Home() {
  const toFinder = () => {
    window.dispatchEvent(new Event("onelaser:finder")); // switches the product tabs back to a machine tab
    setTimeout(() => document.querySelector(".fx")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };
  return (
    <div className="ih">
      {SHOP && <h1 className="il-sr">{HOME_H1}</h1>}
      <Hero />
      <ProductBlock />


      <BuildQuality />

      <Credibility />

      <OwnerReel />

      {/* Owners: real words on top, what they make below (OwnerReviews, also on machine pages without reviews) */}
      <OwnerReviews />

      {/* Next step: talk to a specialist. The live store's closing block, redrawn: why on the left, how on the right.
          Booking opens the time picker over the page (popupLink); the phone number is the other way in. */}
      <section className="ih-block ibook">
        <div className="ih-wrap">
          <div className="ibook-panel">
            <div className="ibook-copy">
              <p className="ist-kicker">{t("Not sure which one fits?")}</p>
              <h2 className="ih-h2">{t("Find the right OneLaser for you.")}</h2>
              <p className="ibook-sub">{t("Tell us about your projects, your materials and how much you plan to make. A OneLaser specialist will recommend the right machine, with no pressure and no obligation.")}</p>
              <ul className="ibook-facts">
                <li><Icon name="headset" size={18} />{t("Free 1:1 consultation")}</li>
                <li><Icon name="flag" size={18} />{t("U.S.-based engineers")}</li>
                <li><Icon name="shield" size={18} />{t("Lifetime technical support")}</li>
              </ul>
            </div>
            <div className="ibook-card">
              <p className="ibook-card-head"><span className="ibook-dot" aria-hidden="true" />{t("Talk to a laser specialist")}</p>
              <ol className="ibook-steps">
                <li><span>1</span>{t("Pick a time that works for you.")}</li>
                <li><span>2</span>{t("We call you at that time. It's free.")}</li>
                <li><span>3</span>{t("Get a machine recommendation for your work.")}</li>
              </ol>
              <a {...popupLink("book", {}, contact.call)} className="ibook-cta" aria-haspopup="dialog"><Icon name="calendar" size={18} />{t("Book a free call")}</a>
              <a href={`tel:${contact.tel}`} className="ibook-tel"><Icon name="phone" size={16} />{t("Or call")} {contact.phone}</a>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
