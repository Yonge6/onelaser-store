/* What the three Support pages show that comes from the live store, word for word or by address
   (read from the live templates page.contact, page.community and page.user-testimonial on 2026-12-13):
   mailboxes, phone, the message form's address and consent wording, the makers' pictures and the videos.
   Pictures are the store's own files (Content > Files), never copies: a replaced file shows here too. */
const FILES = "https://www.1laser.com/cdn/shop/files/";
/** A store file at a given width (the store's image server scales it). */
export const storePic = (name, width) => `${FILES}${name}?width=${width}`;

export const PHONE = { text: "626-800-4130", href: "tel:+16268004130" };
export const MAIL = { support: "cs@1laser.com", sales: "sales@1laser.com", media: "bd@1laser.com", reseller: "cs@1laser.com" };
export const TICKET = "https://zohodesk.1laser.com/portal/en/newticket";
export const FACEBOOK_GROUP = "https://www.facebook.com/groups/onelaserofficial/";
export const FACEBOOK_PAGE = "https://www.facebook.com/onelaser.official";
export const MAKER_PLAYLIST = "https://www.youtube.com/watch?v=RxgWwJg5kAk&list=PLs2zh-VtJKZIlNuyOBusoZl9SvN68aLDZ";

/* The message form of the live contact page (a "custom liquid" block of the team's): same address, same field names,
   same topics. The topic is sent in English whatever language the page is in (the team's inbox rules read it).
   SMS_CONSENT is the wording the visitor agrees to and is sent along as the record of that consent: it stays word for
   word and in English in every language (scripts/check-support-pages.mjs compares it with the saved live wording). */
export const MESSAGE_HOOK = "https://hooks.zapier.com/hooks/catch/20175189/3Vv3chg5Nb7EoroF/";
export const TOPICS = ["Sales question", "Quote request", "Order or shipping", "Technical support", "Other"];
export const SMS_CONSENT = ["Yes, I agree to receive conversational text messages from OneLaser. Message types: one-to-one conversations with OneLaser sales and support staff about my inquiry, including product questions, quote follow-ups, order updates, call scheduling and technical support. No marketing messages. Message frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out. Consent is not a condition of purchase. See our ", ["Privacy Policy", "/pages/privacy-policy"], " and ", ["SMS Terms", "/pages/sms-terms"], "."];
export const smsConsentText = SMS_CONSENT.map((part) => (Array.isArray(part) ? part[0] : part)).join("");

/* Community page: projects made on OneLaser machines, [file, maker]. The maker's name is also printed on each picture. */
export const MADE = [
  ["One_Laser_Engraved_Leather-1.jpg", "Colby Sechelski"],
  ["One_Laser_Engraved_Logo.jpg", "Brandt Workman"],
  ["One_Laser_Engraved_Pokemon_Card.jpg", "@peachypopcreations"],
  ["One_Laser_Engraved_Wood_Decoration.jpg", "Kaydee Grant"],
  ["One_Laser_Engraved_Leather.jpg", "Colby Sechelski"],
  ["One_Laser_Engraved_Wood_Photo.jpg", "OneLaser"],
  ["One_Laser_Engraved_Phone_Case.jpg", "OneLaser"],
  ["One_Laser_Engraved_Wooden_Ornaments.jpg", "OneLaser"],
  ["One_Laser_Engraved_Wooden_Coasters.jpg", "OneLaser"],
  ["One_Laser_Engraved_Wood_and_Acrylic_Photo.jpg", "OneLaser"],
];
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
