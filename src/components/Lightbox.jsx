import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { t } from "../i18n.js";
import { img } from "../lib.js";
import { Icon } from "./ui.jsx";

/** 1 → "01", as the machine pages count their pictures. */
export const two = (n) => String(n).padStart(2, "0");

/** The pictures full screen, the same as on the machine pages (src/shopify/pdp.js, "os26-lightbox"): arrows, a swipe with a
    finger or on a trackpad, a click to look closer and another to step back, Escape or a click beside the picture to close. */
export default function Lightbox({ photos, from = 0, name, onClose }) {
  const box = useRef(null), swipe = useRef({ x: null, moved: false, sum: 0, last: 0 });
  const [at, setAt] = useState(from);
  const [near, setNear] = useState(""); // the spot looked at closer, "40% 60%"
  const many = photos.length > 1;
  const step = (d) => { if (!many) return; setNear(""); setAt((i) => (i + d + photos.length) % photos.length); };
  const live = useRef({}); live.current = { step, near };
  useEffect(() => {
    const el = box.current, back = document.activeElement;
    el.showModal();
    const lock = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const wheel = (e) => { // one picture for one sideways swipe on a trackpad
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 2) return;
      e.preventDefault();
      const s = swipe.current, now = performance.now();
      if (now - s.last < 450) { s.last = now; return; }
      s.sum += e.deltaX;
      if (Math.abs(s.sum) > 40) { if (!live.current.near) live.current.step(s.sum > 0 ? 1 : -1); s.sum = 0; s.last = now; }
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { el.removeEventListener("wheel", wheel); document.documentElement.style.overflow = lock; back?.focus?.({ preventScroll: true }); };
  }, []);
  useEffect(() => { if (many) for (const d of [1, -1]) new Image().src = img(photos[(at + d + photos.length) % photos.length], 2000); }, [at]);
  const spot = (e) => { const r = e.currentTarget.getBoundingClientRect(); return `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; };
  return createPortal(
    <dialog ref={box} className="lb" aria-label={name} onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget || e.target.classList.contains("lb-stage")) box.current.close(); }}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }}>
      {many && <span className="lb-count" aria-live="polite">{two(at + 1)} / {two(photos.length)}</span>}
      <div className={`lb-stage${near ? " near" : ""}`}
        onTouchStart={(e) => { swipe.current.moved = false; swipe.current.x = e.touches.length === 1 ? e.touches[0].clientX : null; }}
        onTouchMove={(e) => { const s = swipe.current, dx = s.x === null ? 0 : e.touches[0].clientX - s.x; if (Math.abs(dx) > 50 && !near) { s.moved = true; s.x = null; step(dx < 0 ? 1 : -1); } }}
        onTouchEnd={() => setTimeout(() => { swipe.current.moved = false; }, 50)}>
        <img src={img(photos[at], 2000)} alt={name} draggable="false" style={near ? { transformOrigin: near } : undefined}
          onClick={(e) => { if (!swipe.current.moved) setNear(near ? "" : spot(e)); }} onMouseMove={(e) => near && setNear(spot(e))} />
      </div>
      <button type="button" className="lb-x" aria-label={t("Close")} onClick={() => box.current.close()}><Icon name="close" size={18} /></button>
      {many && <>
        <button type="button" className="lb-arrow prev" aria-label={t("Previous image")} onClick={() => step(-1)}><Icon name="chevron" size={24} /></button>
        <button type="button" className="lb-arrow next" aria-label={t("Next image")} onClick={() => step(1)}><Icon name="chevron" size={24} /></button>
      </>}
    </dialog>, document.body);
}
