/* "360°" and the video of a machine page's picture area (snippets/os26-spin.liquid): two capsules beside the small pictures,
   on phones under the big picture. Both move by themselves, small (the machine turns, the video plays); a tap on either
   opens it large in one popup, with a switch between the two (the user, 12-22: "平时就自动播放，点击弹窗放大").
   The big picture itself stays as it is. The first-generation Hydras have the video only.
   The capsule's turn is one picture, turn.webp: 72 frames side by side (3d-models/tools/strip.py), moved by CSS. The large
   pictures are fetched on the first tap: c00-c35 lid closed, one every 10°; a machine that opens (XRF Gen2: its
   lid, VertiGo: its door) also has m1-m7, the lid or door on its way at one angle, and o00-o35 open. The others have no such button. Drag, swipe or the arrow keys turn it. */
(() => {
  const data = document.getElementById("os26-spin-data");
  const gallery = document.querySelector("media-gallery");
  const row = gallery?.querySelector(".product-thumbnail-has-video-wrapper"); // the small pictures, the theme's phone tabs, the video's capsule
  const chip = row?.querySelector(":scope > .product-thumbnail-video-wrapper");
  if (!data || !chip || typeof HTMLDialogElement !== "function") return; // the theme's own way stays: the video in the big picture's place
  const { opens, at, start: HERO = 3, models = [], drawn, ...base } = JSON.parse(data.textContent);
  let { first, name } = base; // first: none for a machine without 360°; opens: "lid" or "door", what its other pictures show opening; at: the picture m1-m7 were taken at; HERO: the picture it starts on; models: a machine sold in two versions, each with its own pictures and clip (version() below)
  const url = (k) => first.replace("-c00.webp", `-${k}.webp`);

  // the page's language is on <html lang>; it changes when the visitor picks another one
  const WORDS = {
    zh: { "Official video": "官方视频", "See it in 360°": "360° 查看", "Drag to turn": "拖动旋转", "Open the lid": "打开上盖", "Close the lid": "合上上盖", "Open the door": "开门", "Close the door": "关门", "Video": "视频", "Close": "关闭", "Watch the video large": "放大看视频", "Loading…": "加载中…", "Try again": "重试", "Turn the {name}": "旋转 {name}" },
    ja: { "Official video": "公式動画", "See it in 360°": "360°で見る", "Drag to turn": "ドラッグで回転", "Open the lid": "ふたを開ける", "Close the lid": "ふたを閉じる", "Open the door": "ドアを開ける", "Close the door": "ドアを閉める", "Video": "動画", "Close": "閉じる", "Watch the video large": "動画を大きく見る", "Loading…": "読み込み中…", "Try again": "もう一度", "Turn the {name}": "{name}を回す" },
    es: { "Official video": "Vídeo oficial", "See it in 360°": "Ver en 360°", "Drag to turn": "Arrastra para girar", "Open the lid": "Abrir la tapa", "Close the lid": "Cerrar la tapa", "Open the door": "Abrir la puerta", "Close the door": "Cerrar la puerta", "Video": "Vídeo", "Close": "Cerrar", "Watch the video large": "Ver el vídeo en grande", "Loading…": "Cargando…", "Try again": "Reintentar", "Turn the {name}": "Girar la {name}" },
    fr: { "Official video": "Vidéo officielle", "See it in 360°": "Voir à 360°", "Drag to turn": "Glissez pour tourner", "Open the lid": "Ouvrir le capot", "Close the lid": "Fermer le capot", "Open the door": "Ouvrir la porte", "Close the door": "Fermer la porte", "Video": "Vidéo", "Close": "Fermer", "Watch the video large": "Voir la vidéo en grand", "Loading…": "Chargement…", "Try again": "Réessayer", "Turn the {name}": "Tourner la {name}" },
    de: { "Official video": "Offizielles Video", "See it in 360°": "In 360° ansehen", "Drag to turn": "Zum Drehen ziehen", "Open the lid": "Deckel öffnen", "Close the lid": "Deckel schließen", "Open the door": "Tür öffnen", "Close the door": "Tür schließen", "Video": "Video", "Close": "Schließen", "Watch the video large": "Video groß ansehen", "Loading…": "Wird geladen…", "Try again": "Erneut versuchen", "Turn the {name}": "{name} drehen" },
  };
  const t = (s) => (WORDS[(document.documentElement.lang || "en").slice(0, 2)]?.[s] || s).replace("{name}", name);

  const make = (tag, cls, html = "") => { const e = document.createElement(tag); e.className = cls; if (tag === "button") e.type = "button"; e.innerHTML = html; return e; };

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- the two capsules ---------- */
  row.classList.add("os26-spin-row");
  let turn;
  if (first) {
    turn = make("button", "os26-spin-chip", '<span class="os26-spin-strip"><img alt="" decoding="async"></span><span aria-hidden="true">360°</span>');
    const strip = turn.firstChild, pic = strip.firstChild;
    pic.addEventListener("load", () => { // each machine has its own shape: as large as the capsule lets it be
      const r = pic.naturalWidth / 72 / pic.naturalHeight, w = Math.min(68, 50 * r);
      strip.style.width = `${w}px`; strip.style.height = `${w / r}px`;
      strip.classList.add("os26-on");
    });
    pic.src = url("turn");
    row.insertBefore(turn, chip);
  }
  let mini;
  const small = () => { if (!calm) mini?.play().catch(() => {}); };
  const settle = () => { mini = chip.querySelector("video"); if (calm) { mini?.removeAttribute("autoplay"); mini?.pause(); } };
  settle();

  /* ---------- the view itself, made on the first tap ---------- */
  const N = 36;
  let img = {}; // of the version on show; another version starts a new one, and what still arrives for the old one stays there
  let dlg, box, cv, cx, lidB, hint, film, talk = "";
  let pos = HERO, lid = false, busy = false, vel = 0, raf = 0, shown = "", started = false, hinted = false, state = "Drag to turn";
  const id = (p, i) => p + String(i).padStart(2, "0");
  const mod = (n) => ((n % N) + N) % N;
  const one = async (src) => { const m = new Image(); m.src = src; await m.decode(); return m; };
  // a picture lost on the way is asked for once more; still missing, the nearest angle stands in for it
  const get = (k) => {
    const set = img, src = url(k);
    return (set[k] ??= (async () => { try { const m = await one(src).catch(async () => { await new Promise((r) => setTimeout(r, 400)); return one(src); }); set[k].im = m; } catch { delete set[k]; } })());
  };
  const ready = (k) => img[k]?.im;
  const round = (p) => [...Array(N).keys()].sort((a, b) => (a % 3 ? 1 : 0) - (b % 3 ? 1 : 0)).map((i) => id(p, i)); // every 30° first
  const load = async (ks) => {
    const q = [...ks], set = img;
    await Promise.all([...Array(6)].map(async () => { while (q.length && img === set) await get(q.shift()); }));
    if (img !== set) return; // another version was picked meanwhile
    if (ks.filter(ready).length < ks.length / 2) throw Error("360° pictures");
  };
  const paint = (m) => {
    if (!m) return;
    const s = Math.min(cv.width / m.width, cv.height / m.height), w = m.width * s, h = m.height * s;
    cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
    cx.imageSmoothingQuality = "high";
    cx.drawImage(m, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
  };
  const draw = () => {
    const p = lid ? "o" : "c", i = mod(Math.round(pos));
    let k = id(p, i);
    if (!ready(k)) { let best = 99; for (let j = 0; j < N; j++) { const d = Math.min(mod(j - i), mod(i - j)); if (ready(id(p, j)) && d < best) { best = d; k = id(p, j); } } }
    if (k === shown) return;
    paint(ready(k)); shown = k;
    const deg = k.slice(1) * 10; // of the picture on show, which may stand in for a lost one
    cv.setAttribute("aria-valuenow", deg); cv.setAttribute("aria-valuetext", `${deg}°`);
  };
  const live = () => !!dlg?.open && !box.hidden; // the machine is on show
  const size = () => {
    if (!live()) return;
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    shown = ""; draw();
  };
  // stops whatever turns the machine; a turn that others wait for counts as finished, so nothing stays locked behind it
  let done = null;
  let drag = null;
  const halt = () => { cancelAnimationFrame(raf); const d = done; done = null; d?.(); };
  const glide = () => { halt(); const step = () => { pos += vel; vel *= 0.94; draw(); if (Math.abs(vel) > 0.01) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
  const tween = (to, ms) => new Promise((ok) => {
    halt();
    if (calm || ms < 1) { pos = to; draw(); return ok(); }
    done = ok;
    const a = pos, t0 = performance.now();
    const f = (now) => { const u = Math.min(1, Math.max(0, (now - t0) / ms)), e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2; pos = a + (to - a) * e; draw(); if (u < 1) raf = requestAnimationFrame(f); else halt(); };
    raf = requestAnimationFrame(f);
  });
  const words = () => {
    turn?.setAttribute("aria-label", t("See it in 360°"));
    chip.setAttribute("aria-label", t("Watch the video large"));
    if (!dlg) return;
    dlg.querySelector(".os26-sheet-x").setAttribute("aria-label", t("Close"));
    dlg.querySelector('[data-view="film"]').textContent = t("Video");
    cv.setAttribute("aria-label", t("Turn the {name}"));
    heading();
    hint.textContent = t(state);
    lidB.textContent = t(started ? `${lid ? "Close" : "Open"} the ${opens}` : "Try again");
  };
  const heading = () => { dlg.querySelector("p").textContent = talk && dlg.dataset.view === "film" ? `${t("Official video")} · ${talk}` : name; };
  const say = (s) => { state = s; words(); };

  const bigFilm = () => gallery.querySelector(".galleryViewer-video-wrapper video");
  // the popup's name and film: the machine's, or those of the version picked
  const dress = () => {
    const big = bigFilm();
    dlg.setAttribute("aria-label", name); heading();
    film.src = big.querySelector("source").src; film.poster = big.poster.replace("_small.", ".");
    film.setAttribute("aria-label", big.getAttribute("aria-label") || name);
  };

  function build() {
    dlg = make("dialog", "os26-sheet os26-view", '<div class="os26-sheet-head"><p></p><div class="os26-view-tabs"><button type="button" data-view="spin">360°</button><button type="button" data-view="film"></button></div><button type="button" class="os26-sheet-x"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'
      + '<div class="os26-spin" hidden><canvas tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="350" aria-valuenow="30"></canvas><div class="os26-spin-bar"><span class="os26-spin-hint" role="status"></span><button type="button" class="os26-spin-lid"></button></div></div>'
      + '<div class="os26-view-film" hidden></div>');
    dlg.dataset.os26Typed = ""; // its words are WORDS above: src/shopify/pagetext.js leaves it alone
    dlg.querySelector(".os26-view-tabs").hidden = !first;
    // the large video: the file the theme would show in the big picture's place
    const big = bigFilm();
    talk = big.dataset.os26Talk || ""; // someone explains the machine: with the sound, once; the heading says which machine is shown
    film = document.createElement("video");
    Object.assign(film, { controls: true, muted: !talk, loop: !talk, playsInline: true, preload: "none" });
    dress();
    const shape = (w, h) => w && h && dlg.style.setProperty("--ar", (w / h).toFixed(4));
    shape(+big.getAttribute("width") || 16, +big.getAttribute("height") || 9);
    film.addEventListener("loadedmetadata", () => shape(film.videoWidth, film.videoHeight));
    dlg.lastChild.append(film);
    document.body.append(dlg);
    box = dlg.querySelector(".os26-spin");
    cv = box.querySelector("canvas"); cx = cv.getContext("2d");
    hint = box.querySelector(".os26-spin-hint"); lidB = box.querySelector(".os26-spin-lid");
    cv.addEventListener("pointerdown", (e) => { if (busy || !started) return; halt(); vel = 0; drag = { x: e.clientX, t: e.timeStamp }; try { cv.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ } });
    cv.addEventListener("pointermove", (e) => {
      if (!drag || !box.clientWidth) return;
      const d = ((e.clientX - drag.x) / box.clientWidth) * N * 0.9;
      pos -= d; vel = -d * Math.min(1, 16 / Math.max(1, e.timeStamp - drag.t)); drag = { x: e.clientX, t: e.timeStamp }; draw();
    });
    const up = (e) => { if (!drag) return; if (e.timeStamp - drag.t > 80) vel = 0; drag = null; if (!calm) glide(); };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("keydown", (e) => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!s || busy || !started) return; e.preventDefault(); halt(); pos = Math.round(pos) + s; draw(); });
    lidB.addEventListener("click", () => (started ? swing() : start()));
    new ResizeObserver(size).observe(cv);
    for (const b of dlg.querySelectorAll("[data-view]")) b.addEventListener("click", () => show(b.dataset.view));
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest(".os26-sheet-x")) { dlg.close(); rest(); } }); // at once: the close event may come later
    dlg.addEventListener("close", () => { if (!dlg.open) rest(); });
  }

  // a button about to be switched off hands the keyboard to the machine, so the arrows and Escape keep working
  const handOver = () => { if (document.activeElement === lidB) cv.focus({ preventScroll: true }); };
  async function start() {
    handOver();
    lidB.hidden = true; say("Loading…");
    get(id("c", HERO)).then(size);
    const mine = img;
    try { await load(round("c").slice(0, N / 3)); } catch { if (img !== mine) return; lidB.hidden = false; say(""); return; }
    if (img !== mine) return; // another version was picked meanwhile: it loads its own
    started = true; lidB.hidden = !opens; say("Drag to turn"); size();
    load(round("c").slice(N / 3)).then(draw, () => {});
    if (live() && !hinted) { hinted = true; tween(HERO + (calm ? 0 : N), 2600); } // the first turn is a hint: a finger or a key takes over at once
  }

  async function swing() {
    if (busy) return;
    handOver(); busy = true; lidB.disabled = true; say("Loading…");
    const mid = (calm ? [] : [1, 2, 3, 4, 5, 6, 7]).map((k) => `m${k}`);
    // the lid moves only when the machine can be shown both ways: each set has to arrive, one cannot make up for the other
    try { await Promise.all([mid, [id("c", at), ...round("c").slice(0, N / 3)], [id("o", at), ...round("o").slice(0, N / 3)]].map(load)); } catch { lidB.disabled = false; busy = false; say("Try again"); return; }
    load(round("o").slice(N / 3)).then(draw, () => {});
    pos = mod(pos);
    let to = at; if (to - pos > N / 2) to -= N; if (pos - to > N / 2) to += N;
    await tween(to, Math.abs(to - pos) * 45); pos = at;
    for (const k of lid ? mid.reverse() : mid) { if (!live()) break; paint(ready(k)); await new Promise((r) => setTimeout(r, 75)); }
    lid = !lid; shown = ""; draw();
    lidB.disabled = false; busy = false; say("Drag to turn");
  }

  // what moves in the popup stops: before the other view shows, and when it closes
  function still() { halt(); vel = 0; drag = null; film.pause(); }
  function show(view) {
    still();
    box.hidden = view !== "spin"; film.parentElement.hidden = view !== "film";
    dlg.dataset.view = view; heading();
    for (const b of dlg.querySelectorAll("[data-view]")) b.setAttribute("aria-pressed", String(b.dataset.view === view));
    if (!dlg.open) return;
    if (view === "film") { if (!calm) film.play().catch(() => {}); return; }
    size();
    if (!started && state !== "Loading…") start();
  }
  function open(view) {
    if (!dlg) build();
    if (dlg.open) return;
    for (const v of gallery.querySelectorAll("video")) v.pause();
    words();
    dlg.showModal();
    document.documentElement.classList.add("os26-sheet-open");
    show(view);
    (view === "spin" ? cv : film).focus({ preventScroll: true });
  }
  function rest() {
    still(); small(); // the capsule's video goes on: open() stopped it
    if (!document.querySelector("dialog[open]")) document.documentElement.classList.remove("os26-sheet-open");
  }
  turn?.addEventListener("click", () => open("spin"));
  // the theme's own click on the video's capsule shows it in the big picture's place: the popup comes instead
  row.addEventListener("click", (e) => { if (!chip.contains(e.target)) return; e.preventDefault(); e.stopPropagation(); open("film"); }, true);
  for (const b of [turn, chip]) b?.setAttribute("aria-haspopup", "dialog");
  new MutationObserver(words).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  words();

  /* ---------- a machine sold in two versions (Cobra Galvo F30 / M60): the page shows the one picked ---------- */
  if (models.length) {
    // for this version: pictures whose text names another one, and every other version's own picture, whatever its text says (gpt-review 12-24)
    const items = (on) => [...on.away, ...models.map((o) => o.hero).filter((h) => h && h !== on.hero)].flatMap((n) => [...gallery.querySelectorAll(`[data-media-id$="-${n}"], [data-target$="-${n}"]`)]);
    const version = (m) => {
      if (gallery.dataset.os26Version === m.key) return;
      const start = !gallery.dataset.os26Version, fresh = start && m.key === drawn && m.first === first; // the version the theme drew the page with
      gallery.dataset.os26Version = m.key;
      gallery.querySelector(".os26-spin-still")?.remove();
      for (const other of models) for (const li of items(other)) li.style.display = "";
      for (const li of items(m)) li.style.display = "none"; // the store pictures that name another version
      for (const s of gallery.querySelectorAll("slider-component")) s.resetPages?.();
      // the picture in view was the other version's: the option's own (hero). The theme fetches it when the option is picked, so until it is there the first view of the 360° stands in, the same angle; an option without one gets a picture that names this version, or else the first that may show (gpt-review 12-24)
      // Only the list's own rows: the button inside a picture carries a data-media-id too, a bare number (gpt-review 12-24).
      const seen = () => {
        if (gallery.dataset.os26Version !== m.key) return; // asked for before another one was picked
        const list = gallery.querySelector(".product__media-list"), rows = [...list.children].filter((x) => x.dataset.mediaId), may = (x) => x.style.display !== "none";
        const on = () => [...list.children].some((x) => x.dataset.mediaId && may(x) && x.classList.contains("is-active"));
        if (on()) return;
        const own = models.filter((o) => o !== m).flatMap(items);
        let li = rows.find((x) => may(x) && x.dataset.mediaId.endsWith(`-${m.hero}`)) || (m.hero ? undefined : rows.find((x) => may(x) && own.includes(x)) || rows.find(may));
        for (const x of rows) x.classList.toggle("is-active", x === li);
        if (!li) {
          if (list.querySelector(".os26-spin-still")) return;
          li = make("li", "product__media-item grid__item slider__slide is-active os26-spin-still", '<img width="1000" height="1000">');
          Object.assign(li.firstChild, { src: m.first.replace("-c00.webp", `-${id("c", HERO)}.webp`), alt: m.name });
          list.append(li);
          const still = li, wait = new MutationObserver(() => { if (!on() && still.isConnected) return; still.remove(); wait.disconnect(); });
          wait.observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
        }
        for (const b of gallery.querySelectorAll("[data-target] button")) if (b.closest("[data-target]").dataset.target === li.dataset.mediaId) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
        list.scrollTo({ left: li.offsetLeft });
      };
      seen(); if (!start) setTimeout(seen, 900);
      // the page's own pictures that carry the version's mark: os26-…-f30.webp and os26-…-m60.webp are the same view. Only the theme's files
      // (os26-): a picture of the product itself, in the cart for one, says what was bought and stays (gpt-review 12-24)
      for (const other of models) if (other !== m) for (const i of document.querySelectorAll(`img[src*="/os26-"][src*="-${other.key}.webp"]`)) i.src = i.src.replace(`-${other.key}.webp`, `-${m.key}.webp`);
      if (fresh) return;
      ({ first, name } = m);
      halt(); img = {}; shown = ""; started = false; state = "Drag to turn"; // the angle stays
      turn.querySelector("img").src = url("turn");
      chip.querySelector("video").outerHTML = m.chip;
      bigFilm().outerHTML = m.big;
      settle(); small();
      if (dlg) dress();
      words();
    };
    const mine = gallery.closest("product-info") || document; // another product's choices on the page are not this machine's
    const picked = () => [...mine.querySelectorAll("variant-selects input:checked, variant-selects option:checked")].map((i) => i.value).join(" / ");
    const follow = () => { const p = picked(), m = models.find((x) => x.options.includes(p)); if (m) version(m); };
    follow();
    document.addEventListener("change", (e) => { if (e.target.closest?.("variant-selects") && mine.contains(e.target)) follow(); });
    window.addEventListener("pageshow", follow); // coming back, the browser may tick what was ticked before
  }
})();
