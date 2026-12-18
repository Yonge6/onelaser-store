import { OwnerReviews } from "../pages/Home.jsx";
import { tf } from "../i18n.js";

/* Store reviews on a machine page that has none of its own yet (the user, 12-17: from marketing's page, and "用户评价的
   样式 你参考首页"). The home page's own "What owners say" section, the same reviews and score, with one line above the
   reviews that says it as it is: this machine has no owner reviews yet, these are owners of other OneLaser machines,
   each naming the machine. Mounted by src/shopify/entry.jsx into #os26-revs, styled like the home page
   (scripts/scope-chrome-css.mjs PLACES). */
export default function PdpReviews({ name }) {
  return <OwnerReviews note={tf("The {name} doesn't have owner reviews yet. Here's what owners of other OneLaser machines say, each about the machine they bought.", { name })} />;
}
