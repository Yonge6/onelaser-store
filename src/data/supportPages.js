/* What the three Support pages show that comes from the live store, word for word or by address
   (read from the live templates page.contact, page.community and page.user-testimonial on 2026-12-13):
   mailboxes, phone, the message form's address and consent wording, the makers' pictures and the videos.
   Pictures are the store's own files (Content > Files), never copies: a replaced file shows here too. */
const FILES = "https://www.1laser.com/cdn/shop/files/";
/** A store file at a given width (the store's image server scales it). */
export const storePic = (name, width) => `${FILES}${name}?width=${width}`;

export const PHONE = { text: "(626) 800-4130", href: "tel:+16268004130" };
export const MAIL = { support: "cs@1laser.com", sales: "sales@1laser.com", media: "bd@1laser.com", reseller: "cs@1laser.com" };
/* Submit a ticket (src/pages/Ticket.jsx, template page.os26-ticket): a page of the store, with the store's menu. Every link to
   a ticket uses TICKET (scripts/check-support-pages.mjs). */
export const TICKET = "/pages/after-sales-service";
export const FACEBOOK_GROUP = "https://www.facebook.com/groups/onelaserofficial/";
export const FACEBOOK_PAGE = "https://www.facebook.com/onelaser.official";
export const MAKER_PLAYLIST = "https://www.youtube.com/watch?v=RxgWwJg5kAk&list=PLs2zh-VtJKZIlNuyOBusoZl9SvN68aLDZ";

/* The message form of the live contact page (a "custom liquid" block of the team's): same address, same field names,
   same topics. The topic is sent in English whatever language the page is in (the team's inbox rules read it).
   SMS_CONSENT is the wording the visitor agrees to and is sent along as the record of that consent: it stays word for
   word and in English in every language (scripts/check-support-pages.mjs compares it with the saved live wording). */
export const MESSAGE_HOOK = "https://hooks.zapier.com/hooks/catch/20175189/3Vv3chg5Nb7EoroF/";
export const TOPICS = ["Sales question", "Quote request", "Order or shipping", "Technical support", "Other"];
/* The help desk's own web form (Zoho Desk), as the team put it on this page (sections/zoho-after-sale.liquid, a copy in
   scripts/fixtures): the same address, hidden fields and names, so what is sent becomes a ticket there. A new form made in
   Zoho means new values here (scripts/check-support-pages.mjs compares them with the copy). */
export const TICKET_FORM = {
  action: "https://desk.zoho.com/support/WebToCase", captcha: "https://desk.zoho.com/support/GenerateCaptcha?action=getNewCaptcha&_=",
  hidden: { xnQsjsdp: "edbsn64789a9443d1dd7e0c27c48596e797c2", xmIwtLD: "edbsn4e05d3411742ac67018458d5da557a127c41ab6313e278627a78facdc1873cdd", actionType: "Q2FzZXM=", returnURL: "https://www.1laser.com" },
  files: 5, fileMB: 20, // per file
  refused: ["ade", "adp", "apk", "appx", "appxbundle", "bat", "cab", "cer", "chm", "cmd", "com", "cpl", "dll", "dmg", "exe", "hlp", "hta", "ins", "iso", "isp", "jar", "js", "jse", "lnk", "mde", "msc", "msi", "msix", "msixbundle", "msp", "mst", "nsh", "pif", "ps1", "pst", "reg", "scr", "sct", "shb", "sys", "tmp", "url", "vb", "vbe", "vbs", "vxd", "wsc", "wsf", "wsh", "terminal"],
};
/* "Classification" of that form: value is what Zoho takes, word for word; the page shows it in everyday words (typeName). */
export const TICKET_TYPES = [
  { id: "hardware", icon: "bolt", value: "Hardware/ Functionality Issue and Questions" },
  { id: "software", icon: "tv", value: "Software Usage/ Setting Issue and Questions" },
  { id: "setup", icon: "box", value: "First Time Setup Support" },
  { id: "alignment", icon: "target", value: "Alignment Issue and Questions" },
  { id: "accessory", icon: "layers", value: "Accessories Usage/ Setting Issue and Questions" },
  { id: "other", icon: "help", value: "Others" },
];
/* Zoho takes no form without these; "said" is the page's own name for what becomes the Description. */
export const TICKET_NEEDED = ["Classification", "Subject", "said", "First Name", "Contact Name", "Email", "Phone", "zsWebFormCaptchaWord"];
export const TICKET_KEPT = ["Order Number", "Subject", "First Name", "Contact Name", "Email", "Phone"]; // put back as typed after a wrong code
export const TICKET_MACHINES = ["XRF", "XT", "Hydra 7", "Hydra 9", "Hydra 13", "Hydra 16", "Hydra 7 Gen2", "Hydra 9 Gen2", "Hydra 13 Gen2", "Hydra 16 Gen2", "Cobra 8", "Cobra 10", "Cobra 14", "VertiGo"];
/** The description as the team reads it: Zoho's form has no field for the machine, so it stands on top. */
export const ticketText = (machine, text) => (machine ? `Machine: ${machine}\n\n${text}` : text);
/* The ticket on its way to Zoho, kept for this tab (an hour at most): what was filled in, so neither a wrong code nor a stopped
   upload costs the visitor their words. Zoho leads to the home page only once the ticket is in; on a wrong code it shows a page
   of its own. It takes only the return address of its form, so no number of ours can come back with it. The home page knows it by
   how it was reached: the browser tells a page it came to through another site only our address ("https://www.1laser.com/"), and
   the whole address of the page when a link of ours was followed. A visitor who leaves the page while the files are still going
   out, or stops them, makes the ticket "unsure": then nobody says that it is in, and the draft stays (gpt-review 12-23, twice). */
const SENT = "os26-ticket-sent", KEEP = 3600000;
const put = (n) => { try { sessionStorage.setItem(SENT, JSON.stringify(n)); } catch { /* no message then */ } };
const note = () => { try { const n = JSON.parse(sessionStorage.getItem(SENT) || "null"); return n && Date.now() - n.at < KEEP ? n : null; } catch { return null; } };
const drop = () => { try { sessionStorage.removeItem(SENT); } catch { /* nothing kept */ } };
export const noteTicket = (draft) => put({ at: Date.now(), draft });
/** The page was left, or the sending stopped, before Zoho answered. */
export const ticketUnsure = () => { const n = note(); if (n?.draft) put({ ...n, unsure: true }); };
const throughZoho = () => {
  try {
    const from = new URL(document.referrer), site = (h) => h.replace(/^www\./, "");
    return site(from.hostname) === site(window.location.hostname) && from.pathname === "/" && !from.search && (performance.getEntriesByType("navigation")[0]?.type ?? "navigate") === "navigate";
  } catch { return false; }
};
/** The home page: did a ticket just get in? Said once; not known, the draft stays. */
export const ticketJustSent = () => {
  const n = note();
  if (!n?.draft) return false;
  if (n.unsure || !throughZoho()) { ticketUnsure(); return false; }
  put({ at: Date.now(), done: true }); // for the ticket page, should the Back button lead there
  return true;
};
/** The ticket page again: { done } it got in, { draft, unsure } what was filled in, null nothing known. Asked once. */
export const ticketBack = () => { const n = note(); drop(); return n; };
export const SMS_CONSENT = ["Yes, I agree to receive conversational text messages from OneLaser. Message types: one-to-one conversations with OneLaser sales and support staff about my inquiry, including product questions, quote follow-ups, order updates, call scheduling and technical support. No marketing messages. Message frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out. Consent is not a condition of purchase. See our ", ["Privacy Policy", "/pages/privacy-policy"], " and ", ["SMS Terms", "/pages/sms-terms"], "."];
export const smsConsentText = SMS_CONSENT.map((part) => (Array.isArray(part) ? part[0] : part)).join("");

/* Community page: real projects only, all store files (Content > Files).
   OWNERS_MADE: work of OneLaser owners, [file, maker, what it is]: the maker's name is also printed on each picture.
   WORKSHOP: pieces made by the OneLaser team, [file, what it is, machine or null, "square" for square pictures (the rest
   are 2:3 upright); four upright ones fill a row, six square ones fill a row]. The machine is named only where it
   is known (the team's December 2026 shoot: told apart by the laser head in its clips); otherwise none is named.
   COMMUNITY_HERO: the hero's pictures, from WORKSHOP. */
export const OWNERS_MADE = [
  ["One_Laser_Engraved_Leather-1.jpg", "Colby Sechelski", "Leather coaster"],
  ["One_Laser_Engraved_Logo.jpg", "Brandt Workman", "Team plaque"],
  ["One_Laser_Engraved_Pokemon_Card.jpg", "@peachypopcreations", "Layered wooden card"],
  ["One_Laser_Engraved_Wood_Decoration.jpg", "Kaydee Grant", "Birth announcement sign"],
  ["One_Laser_Engraved_Leather.jpg", "Colby Sechelski", "Engraved leather"],
];
export const WORKSHOP = [
  ["community-xrf-tumblers-under-tree.jpg", "Engraved tumblers", "XRF"],
  ["community-xrf-recipe-cutting-board-2.jpg", "Recipe cutting board", "XRF"],
  ["community-hydra-mirror-snowflake-ornaments.jpg", "Mirror acrylic name ornaments", "Hydra"],
  ["community-xrf-christmas-tumblers.jpg", "Christmas tumblers", "XRF"],
  ["community-xrf-tumbler-and-photo-heart.jpg", "Tumbler and photo heart", "XRF"],
  ["community-xrf-photo-heart-on-tree.jpg", "Photo heart ornament", "XRF"],
  ["community-snowflake-name-ornaments.jpg", "Acrylic name ornaments", null],
  ["community-xrf-recipe-cutting-board.jpg", "Recipe cutting boards", "XRF"],
  ["community-xrf-family-photo-heart.jpg", "Family photo on wood", "XRF", "square"],
  ["One_Laser_Engraved_Wood_Photo.jpg", "Layered stadium picture", null, "square"],
  ["One_Laser_Engraved_Wood_and_Acrylic_Photo.jpg", "Photo frame, wood and acrylic", null, "square"],
  ["One_Laser_Engraved_Wooden_Ornaments.jpg", "Wooden wall sign", null, "square"],
  ["One_Laser_Engraved_Phone_Case.jpg", "Wooden phone case", null, "square"],
  ["One_Laser_Engraved_Wooden_Coasters.jpg", "Wooden coaster", null, "square"],
];
export const COMMUNITY_HERO = ["community-xrf-tumblers-under-tree.jpg", "community-xrf-recipe-cutting-board-2.jpg", "community-hydra-mirror-snowflake-ornaments.jpg",
  "community-xrf-family-photo-heart.jpg", "community-xrf-tumbler-and-photo-heart.jpg", "community-xrf-photo-heart-on-tree.jpg"];
/* Videos: titles and channels as published on YouTube (read 2026-12-13), never translated. { id, title, by, cover, avatar } */
export const VOICES = [
  { id: "UdkIgzlrEV0", title: "New Release! OneLaser, the one laser you need?", by: "Bearded Builds Co", cover: "Thumbnail_YT_OneLaser_the_one_laser_you_need.jpg", avatar: "Bearded_Builds_Co.png" },
  { id: "5q2-Iy9Nhdc", title: "OneLaser XRF Unboxing", by: "Bearded Builds Co", cover: "Thumbnail_YT_OneLaser_XRF_Unboxing.jpg", avatar: "Bearded_Builds_Co.png" },
  { id: "f2cJ7G0t_cw", title: "Install Riser Base on your XT / XRF | OneLaser", by: "Edmonds Woodshop", cover: "Thumbnail_YT_Unlock_Capabilities_of_the_XT_XRF.jpg", avatar: "Edmonds_Woodshop.png" },
  { id: "Zv_uGtDd__o", title: "Too good to be true? - OneLaser X Desktop Laser", by: "Make or Break Shop", cover: "Thumbnail_YT_OneLaser_X_Desktop_Laser.jpg", avatar: "Make_or_Break_Shop.png" },
];
export const STORIES = [
  { id: "RxgWwJg5kAk", title: "ONELASER | Behind The Maker Ep. 001 | Holly Whiteside", by: "OneLaser", cover: "RxgWwJg5kAk-HD.jpg" },
  { id: "Fqtlsk_NsKM", title: "Is the OneLaser Hydra 13 Worth It? A Pottery Owner's Honest Review", by: "OneLaser", cover: "hydra_testimonial1.jpg" },
  { id: "vf5KO_kGgmU", title: "How We Built The Fast & Furious Supra Interior (And How We Do It Now)", by: "OneLaser", cover: "OneLaser_Hydra_16_Gen2_review.jpg" },
  { id: "HdP62cQVzs0", title: "The Machine Behind His Best‑Selling Maps | OneLaser Hydra 16 Testimonial", by: "OneLaser", cover: "hydra_testimonial2.jpg" },
];

/* Rewards page (src/pages/Rewards.jsx). The programme is the store's loyalty app (BON Loyalty): these are its own rules,
   copied from the live page's app data (window.bonLpInfo on www.1laser.com/pages/onelaser-rewards, read 2026-12-13).
   scripts/check-support-pages.mjs --live compares them with the app today: change them only when the app changed.
   EARN: [rule name in the app, points, group]; "Complete an order" gives 1 point per $1 spent. */
export const EARN = [
  ["Create an account", 1000, "account"],
  ["Complete profile", 500, "account"],
  ["Subscribe to newsletter", 500, "account"],
  ["Happy birthday", 250, "account"],
  ["Complete an order", 1, "order"],
  ["Follow on Instagram", 250, "social"],
  ["Like on Facebook", 250, "social"],
  ["Join a Facebook group", 250, "social"],
  ["Subscribe on Youtube", 250, "social"],
  ["Follow on X", 100, "social"],
  ["Follow on Tiktok", 100, "social"],
  ["Follow on LinkedIn", 100, "social"],
  ["Follow on Pinterest", 100, "social"],
  ["Share on Facebook", 10, "social"],
];
/* REDEEM: [points, dollars off, minimum order in dollars] */
export const REDEEM = [[2000, 25, 250], [3000, 50, 500], [5000, 100, 1000], [8888, 200, 2000], [20000, 500, 5000], [38888, 1000, 10000]];
/* The app's own questions and answers (bonLoyaltyPageInfo … faqs), word for word in English: they are the programme's
   rules. Other languages show a translation (src/locales/support-pages). */
export const REWARDS_FAQ = [
  ["How do I unlock the free $100 off and start earning OneLaser Points?", "After creating your account, complete all required actions — such as filling out your profile, entering your birthday, and subscribing to our newsletter — to unlock the $100 reward and start earning points. You’ll also earn 1 point per $1 spent at our store."],
  ["When will I receive my OneLaser Points, and where can I track them?", "Points are added to your account immediately after completing each qualifying action or purchase. You can view your balance and reward history anytime on your profile page. Complete all setup actions to earn up to 5,000 bonus points, and keep earning as you shop."],
  ["Can I transfer, exchange, or get refunded for OneLaser Points?", "No, OneLaser Points can’t be transferred or exchanged, and they won’t be refunded if your order is canceled or returned."],
  ["Can I return products purchased with OneLaser Points?", "Yes, you can return items bought with points from the OneClub store, but the points will not be returned to your account after the return."],
  ["Can I get rewards points for orders I placed before the program started?", "Our rewards program began on May 15, 2025, and only purchases made after that date are eligible for points. While we can’t apply points retroactively, we’re grateful for your support and excited to reward you on all future orders!"],
  ["When will I receive my points for completing an order?", "Points are added 7–10 days after your order has been delivered. This ensures any refunds or cancellations are accounted for, so your rewards are always accurate."],
  ["Is there a minimum purchase requirement for using my points?", "Yes, there is a $1,000 minimum purchase required to apply your reward points at checkout. We set this threshold to ensure the points are used for significant investments and to maintain the integrity of our rewards program."],
  ["Can I use rewards points during campaigns (like Black Friday) or special promotions?", "Rewards points can always be earned on purchases made during campaigns, but they cannot be redeemed at the same time as major promotional discounts. This ensures you get the best available campaign deal now, while saving your points for future upgrades or purchases."],
];

/* Partners page (src/pages/Partners.jsx): the affiliate sign-up (UpPromote) and the creators' videos of the live page,
   which are the store's own video files (Content > Files), shown as they are: vertical, played on the page. */
export const PARTNER_SIGNUP = "https://af.uppromote.com/OneLaser/register";
const VIDS = "https://www.1laser.com/cdn/shop/videos/c/vp/";
export const PARTNER_VIDEOS = [
  { by: "CraftyKari", src: `${VIDS}b359fca95dc54780a117d9f85304768a/b359fca95dc54780a117d9f85304768a.HD-1080p-7.2Mbps-42175896.mp4?v=0`, cover: "preview_images/CraftyKari_Cover.png" },
  { by: "Handcrafted by Trey", src: `${VIDS}203ce8a9168c45119a69845986bde53d/203ce8a9168c45119a69845986bde53d.HD-1080p-2.5Mbps-42175897.mp4?v=0`, cover: "preview_images/handcrafted_by_trey_thumbnail.jpg" },
  { by: "MAKINGATHOME", src: `${VIDS}50efec1ce107465891020f040c215d78/50efec1ce107465891020f040c215d78.HD-1080p-2.5Mbps-42175898.mp4?v=0`, cover: "preview_images/50efec1ce107465891020f040c215d78.thumbnail.0000000000.jpg" },
];
