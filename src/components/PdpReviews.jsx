import { OwnerReviews } from "../pages/Home.jsx";
import { tf } from "../i18n.js";

/* Store reviews on a machine page that has none of its own yet (the user, 12-17: from marketing's page, and "用户评价的
   样式 你参考首页"). The home page's own "What owners say" section, the same reviews and score, with one line above the
   reviews that says it as it is: this machine has no owner reviews yet, these are owners of other OneLaser machines,
   each naming the machine. A Hydra page shows every Hydra owner's review and
   nothing else, without that line (the user, 12-20; reviewSeries, src/data/site.js); the XRF page does the same with
   XRF owners' (12-21), and the XRF Gen2 page too (12-22), each review naming the machine it is about. The Cobras, the
   Cobra Galvo and the VertiGo have no reviews of their own yet, so their pages leave this block out (the user, 12-24: "隐藏"; hide_owners in the
   template, reviews_later in scripts/pdp-plans.py); the line above is for a page nobody has decided about. Mounted by src/shopify/entry.jsx into #os26-revs, styled like the home page
   (scripts/scope-chrome-css.mjs PLACES). The block ends with the reviews on every machine page, as on Hydra's: no link
   to the review app's list under it (the user, 12-21). */
export default function PdpReviews({ name, series }) {
  if (series) return <OwnerReviews series={series} />;
  return <OwnerReviews note={tf("The {name} doesn't have owner reviews yet. Here's what owners of other OneLaser machines say, each about the machine they bought.", { name })} />;
}
