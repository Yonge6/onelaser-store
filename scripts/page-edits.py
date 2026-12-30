# Edits to the team's own pages in the draft (their templates stay the team's; this lists every change we make to them).
# usage: python3 -I scripts/page-edits.py <folder with freshly pulled templates> <out folder>
# Each edit names the old value: when the team has changed it since, the script stops instead of overwriting it.
# The result is kept in theme-patches/pages/ (scripts/check-old-pages.mjs reads it there).
import json, os, re, sys
src, out = sys.argv[1:3]
PIC = "shopify://shop_images/"
# XRF's slogan, as SERIES_COPY.xrf.slogan in src/data/site.js, and the wordings these pages had before
XRF = "The King of RF Desktop Lasers."
XRF_WAS = ("The New King of Desktop Lasers", "The New King of Desktop Laser", "The First and Best All-In-One RF Desktop Laser", "The First and Best All-\u2060In-\u2060One RF Desktop Laser")
HEAD = "<p><strong>%s</strong></p>"  # a whole heading: a wording the team has changed since is not taken for an old one
EDITS = {
    # Support Hub: the ticket button led to the feedback form and the phone button to nowhere
    "page.troubleshooting.json": [
        ("page_name", "Troubleshooting Page", "Support Hub"),
        ("image_pc", PIC + "One_Laser_Support_Hub.jpg", PIC + "OneLaser-support-hub-engineer.jpg"),
        ("image_mb", PIC + "One_Laser_Support_Hub_mobile.jpg", PIC + "OneLaser-support-hub-engineer.jpg"),
        ("main_title", "Quick Access to Support Solutions", "How can we help?"),
        ("main_title", "Need Additional Help?", "Still need help?"),
        ("main_text", "For personalized assistance, connect directly with our dedicated support team. Choose the best method:", "Reach our U.S. support team directly."),
        ("url", ("shopify://pages/customer-feedback", "shopify://pages/after-sales-service"), "shopify://pages/submit-a-ticket"),
        ("url", "https://www.1laser.com/pages/faq", "https://www.1laser.com/pages/knowledge"),
        ("btn_text", "Submit Now!", "Submit a ticket"),
        ("title", "Direct Contact", "Call or email us"),
        ("btn_text", ("Call Us Now!", "Call 626-800-4130"), "Call (626) 800-4130"),
        ("text", "Need immediate help? Reach out to us at ts@1laser.com or call us at 626-800-4130 for direct support.", "Need immediate help? Reach out to us at ts@1laser.com or call us at (626) 800-4130 for direct support."),
        ("url@item_yK8WBn", None, "tel:+16268004130"),
        ("url", "https://www.youtube.com/@OneLaserHQ", "https://www.youtube.com/@OneLaser"),  # the channel was renamed
    ],
    "page.user-manual.json": [("btn_url", ("https://zohodesk.1laser.com/portal/en/newticket", "https://www.1laser.com/pages/after-sales-service"), "https://www.1laser.com/pages/submit-a-ticket")],
    # three cartoon drawings → photographs
    "page.trade-up.json": [
        ("richtext_content~@product_g7rNak", tuple(HEAD % w for w in XRF_WAS), HEAD % XRF),
        ("image", PIC + "02_2233f6a2-a996-49d1-a208-ea82ecc927b7.png", PIC + "OneLaser-trade-up-old-laser.jpg"),
        ("image", PIC + "FFA987.png", PIC + "OneLaser-trade-up-offer-by-email.jpg"),
        ("image", PIC + "04_7b11b24f-f97b-429d-bb4d-d0aea1eff113.png", PIC + "OneLaser-trade-up-new-hydra-9-gen2.jpg"),
    ],
    # the phone number written as on the rest of the site (scripts/check-phone.mjs)
    "page.sample-lab.json": [("description~", "Phone: 626-800-4130", "Phone: (626) 800-4130")],
    # the machines card of Hydra 7 Gen1, which is no longer sold: no name, "$19.99" and an error for the customer (12-22)
    "page.wood-ideas.json": [
        ("off_text", XRF_WAS, XRF),
        ("main_product@product_item_MJU6FW", "onelaser-hydra-7-cabinet-dual-laser-system-with-80-glass-tube-and-38w-rf-metal-tube", "hydra-7-gen-2-70w-rf-co2-dual-laser-machine"),
        ("off_text@product_item_MJU6FW", "Dual-laser power for high demand", "High-volume engraving, fine detail"),
        ("financing_text_1@product_item_MJU6FW", "<p>Starting at\u00a0$388/mo or 0% APR with\u00a0Affirm.</p>", "<p>Pay over time with Affirm.</p>"),
        ("swiper_2@product_item_MJU6FW", PIC + "Hydra7-_1_f4047ab5-d684-4f12-9f9d-e9b28bb048de.png", PIC + "OneLaser-Hydra_Gen2-hydra-gen2-70w-deep-engraving.webp"),
        ("gallery_1@product_item_MJU6FW", PIC + "Hydra7-1100x978.png", PIC + "hydra-gen2-7-RF.png"),
        ("gallery_2@product_item_MJU6FW", PIC + "Hydra7-1100x678-1.png", PIC + "OneLaser-Hydra_Gen2-hydra-7-white-01.webp"),
        ("gallery_3@product_item_MJU6FW", PIC + "Hydra7-1100x678-2.png", PIC + "home-product-hydra-gen2-scene_5d328906-0da9-481a-8784-536420794185.webp"),
        ("gallery_4@product_item_MJU6FW", PIC + "9d623f95-92c3-45da-9ddb-19b64fb543b1.png", PIC + "OneLaser-Hydra_Gen2-hydra-gen2-70w-deep-engraving.webp"),
        # payments typed in by hand that the machine pages no longer show ($228 here, $207.59 there)
        ("financing_text_1@product_item_rRJGpC", "<p>Starting at $228/mo or 0% APR with\u00a0Affirm.</p>", "<p>Pay over time with Affirm.</p>"),
        ("financing_text_1@product_item_LdMeJp", "<p>Starting at $437/mo or 0% APR with Affirm.</p>", "<p>Pay over time with Affirm.</p>"),
        # the wood kinds: "half" made the browser fetch 120 px pictures for cards of 250 px
        ("image_width@multicolumn_eRKY4D", "half", "full"),
    ],
    # a 570 px picture over the full width: the same photograph, larger
    "page.why-choose-onelaser.json": [
        ("main_title", XRF_WAS, XRF),
        # XRF's new slogan (12-29), also in the picture of the banner
        ("image_pc@basic_banner_UNf9y8", (PIC + "1_feb54a6a-5a39-4842-a2a9-34443895dd1b.jpg", PIC + "onelaser-why-hero-first-best.jpg"), PIC + "onelaser-why-hero-king.jpg"),
        ("image_mb@basic_banner_UNf9y8", (PIC + "2_bfa1afe7-dd84-487a-b1da-13983c282887.png", PIC + "onelaser-why-hero-first-best-phone.jpg"), PIC + "onelaser-why-hero-king-phone.jpg"),
        ("img_pc@one_bright_spot_Lj6YTm", PIC + "X.png", PIC + "X_2b130549-1f06-4f3b-88f4-fe599e5e54a4.png"),
        ("img_mobile@one_bright_spot_Lj6YTm", PIC + "X.png", PIC + "X_2b130549-1f06-4f3b-88f4-fe599e5e54a4.png"),
        ("product_parame~", "Original Price starting from $4295", "Starting from $4499"),  # the XRF's price in the store (scripts/check-team-pages.mjs)
    ],
    # pages that moved
    "page.faq.json": [
        ("row_content~", ("/pages/data-sale-opt-out\" target=\"_blank\" title=\"data protection", "/pages/data-sharing-opt-out\" target=\"_blank\" title=\"data protection"), "/policies/privacy-policy\" target=\"_blank\" title=\"data protection"),
        ("row_content~", "https://www.1laser.com/pages/refund-policy", "https://www.1laser.com/policies/refund-policy"),
        # "every items": the refund policy leaves out software, leased or financed machines and other brands' products
        ("row_content~", "We offer a 30-day return window for every items. The products must be in their original condition and packaging. There will be restocking and less shipping fee for all product return unless it is confirmed with manufacture defects. All sales are final, items are not eligible for returns after 30 days. For more information, please visit our",
         "You can return most items within 30 days of delivery, in their original condition and packaging. For returns not related to damage or defects, a 25% restocking fee applies, and shipping isn't refunded. Software and services are final sale, and leased or financed equipment can't be returned for a refund. Products from other brands follow their own return policies. For more information, please visit our"),
    ],
    "page.find-demo-host.json": [
        ("main_title", "What You Gain from Our FREE Demo!", "What you get from a free demo"),
    ],
}
def walk(o, path=()):
    if isinstance(o, dict):
        for k, v in o.items():
            if isinstance(v, (dict, list)): yield from walk(v, path + (k,))
            else: yield o, k, v, path
fails, done = [], []
for name, edits in EDITS.items():
    raw = open(os.path.join(src, name), encoding="utf8").read()
    head = re.match(r"\s*/\*.*?\*/\s*", raw, re.S)
    d = json.loads(raw[head.end():] if head else raw)
    for key, old, new in edits:
        if "~" in key:  # a piece of a longer text, with ~@ only in that block
            key, _, where = key.partition("~")
            where = where.removeprefix("@")
            olds = old if isinstance(old, tuple) else (old,)
            hits = [(o, k) for o, k, v, path in walk(d["sections"]) if k == key and isinstance(v, str) and any(p in v for p in olds) and (not where or where in path)]
            if not hits and not any(k == key and isinstance(v, str) and new in v and (not where or where in path) for _, k, v, path in walk(d["sections"])): fails.append(f"{name}: {key} {olds[0][:50]!r} is not there any more")
            for o, k in hits:
                for p in olds: o[k] = o[k].replace(p, new)
            continue
        key, _, where = key.partition("@")
        olds = old if isinstance(old, tuple) else (old,)  # several earlier wordings
        if where:  # a named block or section: the setting may be missing there
            box = next((b for b in [*d["sections"].items(), *[i for s in d["sections"].values() for i in s.get("blocks", {}).items()]] if b[0].startswith(where) and b[1].get("type") != "assist-banner"), None)
            if not box: fails.append(f"{name}: no {where}"); continue
            now = box[1]["settings"].get(key) or ""
            if now not in (*[o or "" for o in olds], new): fails.append(f"{name}: {where}.{key} is now {now!r}"); continue
            box[1]["settings"][key] = new; continue
        hits = [(o, k) for o, k, v, _ in walk(d["sections"]) if k == key and v in olds]
        if not hits and not any(k == key and v == new for _, k, v, _ in walk(d["sections"])): fails.append(f"{name}: {key} {str(old)[:50]!r} is not there any more")
        if len(hits) > 1: fails.append(f"{name}: {key} {str(old)[:50]!r} stands in {len(hits)} places: name its block with @"); continue
        for o, k in hits: o[k] = new
    done.append((name, (head.group(0) if head else "") + json.dumps(d, indent=2, ensure_ascii=False) + "\n"))
if fails: sys.exit("page edits stopped, the team changed these since:\n  " + "\n  ".join(fails))
os.makedirs(out, exist_ok=True)
for name, body in done: open(os.path.join(out, name), "w", encoding="utf8").write(body)  # all or none
print(f"{len(EDITS)} pages edited")
