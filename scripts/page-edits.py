# Edits to the team's own pages in the draft (their templates stay the team's; this lists every change we make to them).
# usage: python3 -I scripts/page-edits.py <folder with freshly pulled templates> <out folder>
# Each edit names the old value: when the team has changed it since, the script stops instead of overwriting it.
# The result is kept in theme-patches/pages/ (scripts/check-old-pages.mjs reads it there).
import json, os, re, sys
src, out = sys.argv[1:3]
PIC = "shopify://shop_images/"
EDITS = {
    # Support Hub: the ticket button led to the feedback form and the phone button to nowhere
    "page.troubleshooting.json": [
        ("page_name", "Troubleshooting Page", "Support Hub"),
        ("image_pc", PIC + "One_Laser_Support_Hub.jpg", PIC + "OneLaser-support-hub-engineer.jpg"),
        ("image_mb", PIC + "One_Laser_Support_Hub_mobile.jpg", PIC + "OneLaser-support-hub-engineer.jpg"),
        ("main_title", "Quick Access to Support Solutions", "How can we help?"),
        ("main_title", "Need Additional Help?", "Still need help?"),
        ("main_text", "For personalized assistance, connect directly with our dedicated support team. Choose the best method:", "Reach our U.S. support team directly."),
        ("url", "shopify://pages/customer-feedback", "shopify://pages/after-sales-service"),
        ("btn_text", "Submit Now!", "Submit a ticket"),
        ("title", "Direct Contact", "Call or email us"),
        ("btn_text", ("Call Us Now!", "Call 626-800-4130"), "Call (626) 800-4130"),
        ("text", "Need immediate help? Reach out to us at ts@1laser.com or call us at 626-800-4130 for direct support.", "Need immediate help? Reach out to us at ts@1laser.com or call us at (626) 800-4130 for direct support."),
        ("url@item_yK8WBn", None, "tel:+16268004130"),
    ],
    "page.after-sales-service.json": [
        ("title", "<p>Need Assistance? Submit Your Request, and ONELASER Customer Support Will Handle the Rest. </p><p></p>", "<p>Submit a support ticket</p>"),
        ("text@sub_page_banner", "", "Tell us what's going on with your machine. Our U.S. support team will take it from there."),
    ],
    # two groups with the same name
    "page.support-and-feedback.json": [
        ("zoho_form_title", "Departments", "Get support"),
        ("monday_form_title", "Departments", "Share your ideas"),
        ("btn_text@form_iten_GMnWpP", "Submit Ticket", "Send feedback"),
    ],
    # three cartoon drawings → photographs
    "page.trade-up.json": [
        ("image", PIC + "02_2233f6a2-a996-49d1-a208-ea82ecc927b7.png", PIC + "OneLaser-trade-up-old-laser.jpg"),
        ("image", PIC + "FFA987.png", PIC + "OneLaser-trade-up-offer-by-email.jpg"),
        ("image", PIC + "04_7b11b24f-f97b-429d-bb4d-d0aea1eff113.png", PIC + "OneLaser-trade-up-new-hydra-9-gen2.jpg"),
    ],
    # the phone number written as on the rest of the site (scripts/check-phone.mjs)
    "page.sample-lab.json": [("description~", "Phone: 626-800-4130", "Phone: (626) 800-4130")],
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
        if key.endswith("~"):  # a piece of a longer text
            key = key[:-1]
            hits = [(o, k) for o, k, v, _ in walk(d["sections"]) if k == key and isinstance(v, str) and old in v]
            if not hits and not any(k == key and isinstance(v, str) and new in v for _, k, v, _ in walk(d["sections"])): fails.append(f"{name}: {key} {old[:50]!r} is not there any more")
            for o, k in hits: o[k] = o[k].replace(old, new)
            continue
        key, _, where = key.partition("@")
        olds = old if isinstance(old, tuple) else (old,)  # several earlier wordings
        if where:  # a named block or section: the setting may be missing there
            box = next((b for b in [*d["sections"].items(), *[i for s in d["sections"].values() for i in s.get("blocks", {}).items()]] if b[0].startswith(where) and b[1].get("type") != "assist-banner"), None)
            if not box: fails.append(f"{name}: no {where}"); continue
            now = box[1]["settings"].get(key) or ""
            if now not in (old or "", new): fails.append(f"{name}: {where}.{key} is now {now!r}"); continue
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
