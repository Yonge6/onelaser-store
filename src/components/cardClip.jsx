import { useEffect, useRef, useState } from "react";
import { useHeld } from "../lib.js";

const NO_MOTION = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* Used by the home cards (Home.jsx) and by every machine comparison (CompareMachines.jsx; the user, 12-23: "所有机器对比 都用旋转的"). */
/* A machine's card turns the machine by itself while the card is on screen (cardVideo in site.js), on white that the card
   blends into its own colour, so the words and buttons stay as they are; the pointer on the card (or the keyboard in it)
   stops it where it is, and it goes on when the pointer leaves (the user, 12-22: "自动播放，鼠标放上去暂停"). A clip may be
   a passage of a longer video: it starts at "start", starts over at "end", and may run slower ("rate"). It is fetched once
   the page itself has loaded and the card is seen, and not at all for visitors who asked for less motion or less data:
   they, and phones that refuse to play, keep the still picture. */
export const mayMove = () => !NO_MOTION && "IntersectionObserver" in window;
const mayTurn = () => !NO_MOTION && "IntersectionObserver" in window && !navigator.connection?.saveData && !/(^|-)2g$/.test(navigator.connection?.effectiveType || "");
export function useCardClip(clip) {
  const card = useRef(null);
  const ref = useRef(null);
  const [seen, setSeen] = useState(false); // at least half of the card is on screen
  const [armed, setArmed] = useState(false); // it has been: the clip is in the page
  const [held, hold] = useHeld(); // the pointer or the keyboard is on the card
  const [shown, setShown] = useState(false); // the first frames came: the clip covers the still picture from here on
  const start = clip?.start || 0;
  useEffect(() => {
    if (!clip || !mayTurn()) return undefined;
    const io = new IntersectionObserver((es) => { const e = es[es.length - 1]; setSeen(e.isIntersecting && e.intersectionRatio >= 0.5); }, { threshold: 0.5 });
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
  return {
    cls: shown ? " clip-on" : "",
    card: { ref: card, ...hold },
    clip: !armed ? null : <video ref={ref} className="ih-card-clip" src={start ? `${clip.src}#t=${start}` : clip.src} style={clip.pos ? { objectPosition: clip.pos } : undefined} muted loop playsInline preload="auto" tabIndex={-1} aria-hidden="true" onPlaying={() => setShown(true)} onTimeUpdate={again} />,
  };
}
