import { useEffect, useRef, useState } from "react";

/* A muted, chrome-less YouTube player that plays one passage of a video (start → end, in seconds) over and over, for
   the home hero and the product cards. It tells its parent when frames are really coming (onReady): YouTube shows a
   "sign in to confirm" wall or an error to some visitors, and those visitors keep the picture underneath.
   Our videos have captions burnt into their lower part, so the frame is drawn larger than its box and lifted (CSS
   .ytl), which keeps the captions and YouTube's own title bar out of sight. */
const YT_HOST = /(^|\.)youtube(-nocookie)?\.com$/;

export default function YouTubeLoop({ id, start = 0, end, className = "", onReady, paused = false }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const [hold, setHold] = useState(false); // briefly hidden again when a card is revisited, while YouTube flashes its icon
  const pausedNow = useRef(paused); // read by the message handler, which outlives renders
  const shown = useRef(false);
  const reveal = useRef(0);
  pausedNow.current = paused;
  useEffect(() => {
    const send = (func, args = []) => ref.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");
    const onMessage = (e) => {
      if (e.source !== ref.current?.contentWindow) return;
      try { if (!YT_HOST.test(new URL(e.origin).hostname)) return; } catch { return; }
      let data;
      try { data = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
      const info = data?.info || {};
      // autoplay may start the player after the pointer has already left the card: pause it again at once
      if (info.playerState === 1 && pausedNow.current) { send("pauseVideo"); send("seekTo", [start, true]); return; }
      // shown a moment after it starts: YouTube flashes its own play icon over the first frames
      if (info.playerState === 1 && !shown.current) { shown.current = true; reveal.current = setTimeout(() => { if (!pausedNow.current) { setReady(true); onReady?.(true); } else setReady(true); }, 900); }
      // the passage only: back to its start at its end, and after the video's own end
      // loop the passage, unless the card has been left meanwhile (a late message must not restart a hidden clip)
      if (!pausedNow.current && ((end && info.currentTime >= end) || info.playerState === 0)) {
        send("seekTo", [start, true]);
        if (info.playerState === 0) send("playVideo"); // a seek keeps a playing video playing; "play" again would flash the icon
      }
    };
    window.addEventListener("message", onMessage);
    return () => { window.removeEventListener("message", onMessage); clearTimeout(reveal.current); };
  }, [id, start, end]);
  useEffect(() => () => onReady?.(false), []);
  // a card's clip stays loaded after the pointer leaves: it waits at the passage's start for the next visit
  useEffect(() => {
    const send = (func, args = []) => ref.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");
    if (paused) { send("pauseVideo"); send("seekTo", [start, true]); return undefined; }
    send("playVideo");
    if (!shown.current) return undefined;
    setHold(true);
    onReady?.(false); // the card's own "clip on" look follows onReady
    const timer = setTimeout(() => { setHold(false); onReady?.(true); }, 900);
    return () => clearTimeout(timer);
  }, [paused]);
  const origin = typeof window !== "undefined" ? encodeURIComponent(window.location.origin) : "";
  const src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&controls=0&start=${Math.floor(start)}&playsinline=1&rel=0&modestbranding=1&disablekb=1&fs=0&iv_load_policy=3&cc_load_policy=0&enablejsapi=1&origin=${origin}`;
  // ask the player to report its state and time; it only starts talking after this, so ask again while it loads
  const listen = () => ref.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
  return (
    <div className={`ytl${ready && !hold ? " ready" : ""}${className ? ` ${className}` : ""}`} aria-hidden="true">
      <iframe ref={ref} src={src} title="" tabIndex={-1} allow="autoplay; encrypted-media" onLoad={() => { listen(); setTimeout(listen, 600); setTimeout(listen, 1500); }} />
    </div>
  );
}
