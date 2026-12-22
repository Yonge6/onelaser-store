/* "360°" in a machine page's picture area (snippets/os26-spin.liquid, only on machines that have the pictures): a way in
   of its own next to the video's, not one of the small pictures (the user, 12-22): a capsule on computers, a third tab
   beside "Image / Video" on phones. A machine without a video has no such row: there a button lies on the big picture.
   Nothing but the capsule's small picture is fetched before that tap. Drag, swipe or the arrow keys turn the machine; "Open the lid" plays the lid and
   turns the open machine. A small picture, the Image or Video tab, or ×, closes it.
   The pictures: c00-c35 lid closed, one every 10°; a machine that opens (XRF Gen2) also has m1-m7, the lid going up
   at 30°, and o00-o35 lid open. The others have no lid button. */
(() => {
  const data = document.getElementById("os26-spin-data");
  const gallery = document.querySelector("media-gallery");
  const viewer = gallery?.querySelector("slider-component[id^='GalleryViewer']");
  const list = viewer?.querySelector(".product__media-list");
  if (!data || !list) return;
  const { first, name, opens } = JSON.parse(data.textContent); // opens: this machine also has the pictures of its lid opening
  const url = (k) => first.replace("-c00.webp", `-${k}.webp`);

  // the page's language is on <html lang>; it changes when the visitor picks another one
  const WORDS = {
    zh: { "See it in 360°": "360° 查看", "Drag to turn": "拖动旋转", "Open the lid": "打开上盖", "Close the lid": "合上上盖", "Close 360° view": "关闭 360° 查看", "Loading…": "加载中…", "Try again": "重试", "Turn the {name}": "旋转 {name}" },
    ja: { "See it in 360°": "360°で見る", "Drag to turn": "ドラッグで回転", "Open the lid": "ふたを開ける", "Close the lid": "ふたを閉じる", "Close 360° view": "360°表示を閉じる", "Loading…": "読み込み中…", "Try again": "もう一度", "Turn the {name}": "{name}を回す" },
    es: { "See it in 360°": "Ver en 360°", "Drag to turn": "Arrastra para girar", "Open the lid": "Abrir la tapa", "Close the lid": "Cerrar la tapa", "Close 360° view": "Cerrar la vista 360°", "Loading…": "Cargando…", "Try again": "Reintentar", "Turn the {name}": "Girar la {name}" },
    fr: { "See it in 360°": "Voir à 360°", "Drag to turn": "Glissez pour tourner", "Open the lid": "Ouvrir le capot", "Close the lid": "Fermer le capot", "Close 360° view": "Fermer la vue 360°", "Loading…": "Chargement…", "Try again": "Réessayer", "Turn the {name}": "Tourner la {name}" },
    de: { "See it in 360°": "In 360° ansehen", "Drag to turn": "Zum Drehen ziehen", "Open the lid": "Deckel öffnen", "Close the lid": "Deckel schließen", "Close 360° view": "360°-Ansicht schließen", "Loading…": "Wird geladen…", "Try again": "Erneut versuchen", "Turn the {name}": "{name} drehen" },
  };
  const t = (s) => (WORDS[(document.documentElement.lang || "en").slice(0, 2)]?.[s] || s).replace("{name}", name);

  const RING = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 9.5C19 7.400 15.800 6 12 6c-5 0-9 2.500-9 5.500S7 17 12 17h1.500M11 14.500l2.500 2.500-2.500 2.500"/><path d="M21 11.500c0 1.700-1.300 3.200-3.400 4.200"/></svg>';
  const make = (tag, cls, html = "") => { const e = document.createElement(tag); e.className = cls; if (tag === "button") e.type = "button"; e.innerHTML = html; return e; };

  /* ---------- the ways in ---------- */
  const rail = gallery.querySelector(".thumbnail-list");
  const row = gallery.querySelector(".product-thumbnail-has-video-wrapper"); // the small pictures, the tabs, the video
  const tabs = row?.querySelector(".product-thumbnail-tabs-content");
  const ways = [];
  if (row) {
    const film = row.querySelector(":scope > .product-thumbnail-video-wrapper");
    const chip = make("button", "os26-spin-chip custom-hidden-mobile", `<img src="${url("c03")}" alt="" width="48" height="36" loading="lazy"><span aria-hidden="true">360°</span>`);
    row.insertBefore(chip, film);
    row.classList.add("os26-spin-row");
    ways.push(chip);
    if (tabs) {
      const tab = make("button", "os26-spin-tab", "<span aria-hidden=\"true\">360°</span>");
      tabs.insertBefore(tab, tabs.querySelector(".product-thumbnail-video-wrapper"));
      ways.push(tab);
    }
  } else {
    const pill = make("button", "os26-spin-pill", `${RING}<span aria-hidden="true">360°</span>`);
    viewer.append(pill);
    ways.push(pill);
  }

  /* ---------- the view itself, made on the first tap ---------- */
  const N = 36, HERO = 3;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const img = {};
  let box, cv, cx, lidB, hint, xB, from = ways[0];
  let pos = HERO, lid = false, busy = false, vel = 0, raf = 0, shown = "", started = false, state = "Drag to turn";
  const id = (p, i) => p + String(i).padStart(2, "0");
  const mod = (n) => ((n % N) + N) % N;
  const one = async (k) => { const m = new Image(); m.src = url(k); await m.decode(); return m; };
  // a picture lost on the way is asked for once more; still missing, the nearest angle stands in for it
  const get = (k) => (img[k] ??= (async () => { try { const m = await one(k).catch(async () => { await new Promise((r) => setTimeout(r, 400)); return one(k); }); img[k].im = m; } catch { delete img[k]; } })());
  const ready = (k) => img[k]?.im;
  const round = (p) => [...Array(N).keys()].sort((a, b) => (a % 3 ? 1 : 0) - (b % 3 ? 1 : 0)).map((i) => id(p, i)); // every 30° first
  const load = async (ks) => {
    const q = [...ks];
    await Promise.all([...Array(6)].map(async () => { while (q.length) await get(q.shift()); }));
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
  const size = () => {
    if (!box || box.hidden) return;
    box.style.height = `${list.offsetHeight}px`; // the big picture's own height: on phones a counter stands under it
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
    for (const b of ways) b.setAttribute("aria-label", t("See it in 360°"));
    if (!box) return;
    box.setAttribute("aria-label", t("See it in 360°"));
    cv.setAttribute("aria-label", t("Turn the {name}"));
    xB.setAttribute("aria-label", t("Close 360° view"));
    hint.textContent = t(state);
    lidB.textContent = t(started ? (lid ? "Close the lid" : "Open the lid") : "Try again");
  };
  const say = (s) => { state = s; words(); };

  function build() {
    box = make("div", "os26-spin", '<canvas tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="350" aria-valuenow="30"></canvas><div class="os26-spin-bar"><span class="os26-spin-hint" role="status"></span><button type="button" class="os26-spin-lid"></button></div><button type="button" class="os26-spin-x"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>');
    box.setAttribute("role", "group");
    box.hidden = true;
    viewer.append(box);
    cv = box.querySelector("canvas"); cx = cv.getContext("2d");
    hint = box.querySelector(".os26-spin-hint"); lidB = box.querySelector(".os26-spin-lid"); xB = box.querySelector(".os26-spin-x");
    cv.addEventListener("pointerdown", (e) => { if (busy || !started) return; halt(); vel = 0; drag = { x: e.clientX, t: e.timeStamp }; try { cv.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ } });
    cv.addEventListener("pointermove", (e) => {
      if (!drag || !box.clientWidth) return;
      const d = ((e.clientX - drag.x) / box.clientWidth) * N * 0.9;
      pos -= d; vel = -d * Math.min(1, 16 / Math.max(1, e.timeStamp - drag.t)); drag = { x: e.clientX, t: e.timeStamp }; draw();
    });
    const up = (e) => { if (!drag) return; if (e.timeStamp - drag.t > 80) vel = 0; drag = null; if (!calm) glide(); };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("keydown", (e) => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!s || busy || !started) return; e.preventDefault(); halt(); pos = Math.round(pos) + s; draw(); });
    box.addEventListener("keydown", (e) => { if (e.key === "Escape") close(true); });
    xB.addEventListener("click", () => close(true));
    lidB.addEventListener("click", () => (started ? swing() : start()));
    new ResizeObserver(size).observe(list);
  }

  // a button about to be switched off hands the keyboard to the machine, so the arrows and Escape keep working
  const handOver = () => { if (document.activeElement === lidB) cv.focus({ preventScroll: true }); };
  async function start() {
    handOver();
    lidB.hidden = true; say("Loading…");
    get("c03").then(size);
    try { await load(round("c").slice(0, N / 3)); } catch { lidB.hidden = false; say(""); return; }
    started = true; lidB.hidden = !opens; say("Drag to turn"); size();
    load(round("c").slice(N / 3)).then(draw, () => {});
    if (!box.hidden) tween(HERO + (calm ? 0 : N), 2600); // the first turn is a hint: a finger or a key takes over at once
  }

  async function swing() {
    if (busy) return;
    handOver(); busy = true; lidB.disabled = true; say("Loading…");
    const mid = (calm ? [] : [1, 2, 3, 4, 5, 6, 7]).map((k) => `m${k}`);
    // the lid moves only when the machine can be shown both ways: each set has to arrive, one cannot make up for the other
    try { await Promise.all([mid, round("c").slice(0, N / 3), round("o").slice(0, N / 3)].map(load)); } catch { lidB.disabled = false; busy = false; say("Try again"); return; }
    load(round("o").slice(N / 3)).then(draw, () => {});
    pos = mod(pos);
    let to = HERO; if (to - pos > N / 2) to -= N; if (pos - to > N / 2) to += N;
    await tween(to, Math.abs(to - pos) * 45); pos = HERO;
    for (const k of lid ? mid.reverse() : mid) { if (box.hidden) break; paint(ready(k)); await new Promise((r) => setTimeout(r, 75)); }
    lid = !lid; shown = ""; draw();
    lidB.disabled = false; busy = false; say("Drag to turn");
  }

  function press(on) { for (const b of ways) b.setAttribute("aria-pressed", String(on)); }
  function open(e) {
    from = e.currentTarget;
    if (row?.classList.contains("galleryViewer-video-active")) window.showImageWrapper?.(); // the theme's: puts the video away
    if (!box) build();
    for (const v of gallery.querySelectorAll("video")) v.pause();
    box.hidden = false; gallery.classList.add("os26-spinning"); press(true);
    words(); size();
    if (!started && state !== "Loading…") start();
    cv.focus({ preventScroll: true });
  }
  function close(back) {
    if (!box || box.hidden) return;
    halt(); vel = 0; drag = null;
    box.hidden = true; gallery.classList.remove("os26-spinning"); press(false);
    if (back) from.focus({ preventScroll: true });
    if (!calm) row?.querySelector(":scope > .product-thumbnail-video-wrapper video")?.play().catch(() => {}); // the capsule's small video goes on: open() stopped it
  }
  press(false);
  for (const b of ways) b.addEventListener("click", open);
  // the Image and Video tabs and the video's capsule carry the theme's own click; ours only steps aside first
  row?.addEventListener("click", (e) => { if (e.target.closest(".product-thumbnail-images-wrapper, .product-thumbnail-video-wrapper")) close(); }, true);
  // another small picture, or another version of the machine that brings its own picture, takes the place back
  rail?.addEventListener("click", (e) => { if (e.target.closest(".thumbnail")) close(); });
  if (rail) new MutationObserver(() => close()).observe(rail, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  new MutationObserver(words).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  words();
})();
