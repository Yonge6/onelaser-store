import { useId, useState } from "react";
import { t } from "../i18n.js";

/* Real power calculator (the team's rule, 2026-12-10): of an RF source's rated power, 88–90% reaches the work surface
   (the rest is lost in the beam expander, combiner and mirrors); the middle of that range, rounded to 0.1 W, times
   1.40–1.67 is the glass-tube power it compares to. 38 W → 33.4–34.2 W → 47.3–56.4 W. The 1.40–1.67 factor itself is
   never shown on the page. scripts/check-real-power.mjs holds these figures. */
export const REAL_SHARE = [0.88, 0.9];
const GLASS_FACTOR = [1.4, 1.67];
const r1 = (n) => Math.round(n * 10) / 10;
export function realPower(rated) {
  if (!(rated > 0)) return null;
  const real = REAL_SHARE.map((s) => r1(rated * s));
  const mid = r1(rated * ((REAL_SHARE[0] + REAL_SHARE[1]) / 2));
  return { rated: r1(rated), real, glass: GLASS_FACTOR.map((f) => r1(mid * f)) };
}
const w = (n) => n.toFixed(1);

function Row({ label, note, value, bar, from = null, hot = false }) {
  return (
    <div className={`rp-row${hot ? " hot" : ""}`}>
      <div className="rp-row-text"><b>{label}</b><span>{note}</span></div>
      <strong>{value}</strong>
      <div className="rp-track" aria-hidden="true">
        {from != null && <i className="rp-fill soft" style={{ width: `${bar}%` }} />}
        <i className="rp-fill" style={{ width: `${from ?? bar}%` }} />
      </div>
    </div>
  );
}

export default function RealPower({ copy, presets = [38, 70], start = 38, note }) {
  const [text, setText] = useState(String(start));
  const id = useId();
  const n = Number(String(text).replace(",", "."));
  const res = realPower(n > 0 && n <= 1000 ? n : 0);
  const top = res ? res.glass[1] * 1.04 : 1;
  const pct = (v) => Math.min(100, (v / top) * 100);
  return (
    <div className="rp" id="real-power">
      <header className="rp-head">
        <span className="rp-eyebrow">{t(copy.eyebrow)}</span>
        <h2>{t(copy.title)}</h2>
        <p>{t(copy.intro)}</p>
      </header>
      <div className="rp-body">
        <div className="rp-card" aria-live="polite">
          {res ? (
            <>
              <Row label={t(copy.rated)} note={t(copy.ratedNote)} value={`${w(res.rated)} W`} bar={pct(res.rated)} />
              <Row label={t(copy.real)} note={t(copy.realNote)} value={`${w(res.real[0])}–${w(res.real[1])} W`} bar={pct(res.real[1])} from={pct(res.real[0])} />
              <Row label={t(copy.glass)} note={t(copy.glassNote)} value={`${w(res.glass[0])}–${w(res.glass[1])} W`} bar={pct(res.glass[1])} from={pct(res.glass[0])} hot />
            </>
          ) : <p className="rp-empty">{t(copy.empty)}</p>}
        </div>
        <div className="rp-input">
          <label htmlFor={id}>{t(copy.input)}</label>
          <div className="rp-field">
            <input id={id} type="number" inputMode="decimal" min="1" max="1000" step="1" value={text} onChange={(e) => setText(e.target.value)} />
            <span>W</span>
          </div>
          <div className="rp-chips" role="group" aria-label={t(copy.input)}>
            {presets.map((p) => <button key={p} type="button" className={n === p ? "on" : ""} aria-pressed={n === p} onClick={() => setText(String(p))}>{p} W</button>)}
          </div>
          {note && <p className="rp-note">{t(note)}</p>}
        </div>
      </div>
    </div>
  );
}
