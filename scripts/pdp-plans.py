# -*- coding: utf-8 -*-
"""The machine pages other than Hydra Gen2, planned after it (the user, 12-21: "全部机器 你都改一下"; docs/machine-page-sample.md).
Loaded by scripts/pdp-templates.py, which puts them into the templates.

Every figure and claim is one the team already publishes about that machine: its page in theme-patches/before, its spec
table (the Cobra's is a picture, files/Specs.png), the warranty policy. Where two of the team's own pages disagree, the claim
is left out here:
- XRF (first generation): its page says position-feedback motors, a 20% lighter head, Hydra-derived axes and a print-and-cut
  camera, and the XRF Gen2 page lists the same four as what is NEW in Gen2. Its camera is 5 MP in one line, 12 MP in the next.
- VertiGo: the team's own note says the 30,000 hours in its tube picture is "not a confirmed VertiGo specification".
Owner words are word for word from a review of that machine (src/data/site.js); a page without reviews shows a test video."""

XG = "OneLaser_XRFGen2_Product_Image_"
SHOP = "shopify://shop_images/"
CLIP = "https://www.1laser.com/cdn/shop/videos/"
MP, EU, SR = "Materials and projects", "Ease of use", "Safety and reliability"
SS = "Size and setup"
NAV = [("Highlights", "Highlights"), ("Features", "More-features"), ("Reviews", "Reviews"), ("Specs", "Specs"), ("Support", "FAQS")]
FORMATS = "Design in CorelDRAW, Photoshop, AutoCAD or Inkscape. It takes AI, PDF, DXF, SVG, JPG, PNG and more."
WARRANTY = {
    "3/2/1": ("3/2/1-Year Limited Warranty", "Mechanical parts: 3 years. Electrical: 2 years. Optics and laser source: 1 year.",
              "Mechanical parts: 3 years. Electrical components: 2 years. Optical components and power-source-related parts: 1 year."),
    "vertigo": ("1-Year Limited Warranty", "Mechanical and electrical: 1 year. Laser source: 6 months. Lens and mirror: 1 month.",
                "Mechanical parts and electrical components: 1 year. Optical power sources: 6 months. Optical lens and reflective mirror: 1 month."),
    "cobra": ("1-Year Limited Warranty", "Mechanical and electrical parts: 1 year. Optical lenses are not covered.",
              "Mechanical parts and electrical components: 1 year. Optical lenses are not covered by the warranty."),
}
BROCHURE = {
    "x2": "https://webforms.pipedrive.com/f/6jZHBZYZj5RYvb19lgBUBK4GTtUUbWz0cUfOwDIomdTJNcNAny0xnvTwBB0DNxGY4H",
    "x": "https://webforms.pipedrive.com/f/6b3sr0VikjgNp46sfPtXwJnkbsDaS87ioNpFZUVHpchjEVa2A5OgkjuryXaLFIWpz5",
    "cobra": "https://webforms.pipedrive.com/f/ckzBDiOdWxvKiAs4kk7LLCTIRbPsdg46WE8RFicSySaVdIPVjKrCYkIjSZEgd9bdM7",
}
HYDRA_MANUAL = "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/Onelaser_Hydra_serial_User_s_Manual_-_20250114_1e0c8a28-753d-42fd-831b-8771e5ee26f7.pdf?v=1741331097"

# (YouTube id, tag naming the machine, title, channel). The cover is OneLaser-machine-video-<id>.jpg in the shop's files.
# Checked 12-21: each may be embedded, and what it shows. The Cobra tour keeps the team's own cover: YouTube's says "$99+/month".
COVER = {"F1ZJvoeANgk": "Meet_CO2_Laser_Cobra_Series.webp", "RxgWwJg5kAk": "RxgWwJg5kAk-HD.jpg"}  # Holly's is in the shop's files already (reviews page)
V = {i: (i, tag, title, who, "jpg") for i, tag, title, who in [
    ("RxgWwJg5kAk", "XRF GEN1 · OWNER STORY", "Behind the Maker: nurse and maker Holly Whiteside", "OneLaser"),
    ("r5m8As2oOJ4", "XRF GEN1 · SPEED TEST", "Hobby laser vs. XRF: does speed matter?", "OneLaser"),
    ("hwtVOBUCGxw", "XRF GEN1 · FULL REVIEW", "He tried to find flaws in the XRF", "The Louisiana Hobby Guy"),
    ("jNaj50MkKiE", "X SERIES · LONG-TERM REVIEW", "“I was wrong about OneLaser”", "Make or Break Shop"),
    ("87PrP4Vigzo", "XRF GEN1 · BUYER'S GUIDE", "What to know before you buy an XRF", "Velf Creations"),
    ("zHtW_nGm19U", "X SERIES · FULL REVIEW", "A pro desktop laser on a budget?", "Make or Break Shop"),
    ("j0WL-yfH3wE", "XRF GEN1 · OVERVIEW", "A patch maker's look at the XRF", "ESENTL LASERHYDE"),
    ("WD5has9K3IY", "DEMO HOST · OWNER STORY", "A firefighter builds a laser business", "OneLaser"),
    ("HOh6qitWLqI", "XRF GEN1 · SMALL BUSINESS", "Which laser fits a small business?", "Bearded Builds Co"),
    ("5q2-Iy9Nhdc", "XRF GEN1 · UNBOXING", "Out of the box and into first tests", "Bearded Builds Co"),
    ("f2cJ7G0t_cw", "XT / XRF · RISER BASE", "Adding the Riser Base", "Edmonds Woodshop"),
    ("arBKtqSz21o", "XRF GEN1 · TEST CUTS", "Unboxing and first test cuts", "Peachy Creations"),
    ("RMR_8i4D5n8", "XRF GEN1 · TUMBLERS", "Engrave a 20 oz tumbler, step by step", "NTX Laser Engraving & Prints"),
    ("G9fXsZAbUXs", "VERTIGO · REVIEW", "If you sell tumblers, watch this first", "Make or Break Shop"),
    ("wlpuuP4DtHU", "VERTIGO · BATCH TEST", "20 tumblers against the clock", "LensDigital"),
    ("tyvjqkY0ZF8", "VERTIGO · FULL WRAP", "Full wraps on tapered tumblers", "LensDigital"),
    ("j4eXCvOsSkg", "VERTIGO · GLASS", "Engraving glass on VertiGo", "LensDigital"),
    ("CwMCGw1aPTA", "VERTIGO · TRADE SHOW", "Makers try VertiGo at a trade show", "LensDigital"),
    ("RwzgXkNNXC8", "VERTIGO · PITCHER", "A handled pitcher, engraved upright", "LensDigital"),
    ("Yhfbj7ujNXQ", "VERTIGO · PRODUCT FILM", "Meet VertiGo in motion", "LensDigital"),
    ("1WOh36-VBWs", "VERTIGO · UNBOXING", "Unboxing the VertiGo", "Maker Studio"),
    ("PUctcoaOtiA", "VERTIGO · HOW-TO", "3 things a vertical laser can do", "LensDigital"),
    ("qAn4HhGjRDs", "VERTIGO · SETUP", "The complete setup guide", "OneLaser"),
    ("4HJYrNMQaj4", "VERTIGO · HOW-TO", "Prepare artwork for dark tumblers", "LensDigital"),
    ("GvKcqmfL5Ls", "VERTIGO · SHOW VISIT", "A visitor's look at VertiGo", "ned032002"),
    ("UxN-bVOpAKg", "COBRA 10 · REVIEW", "Why he chose the Cobra after 10 years", "OneLaser"),
    ("F1ZJvoeANgk", "COBRA 10 · PRODUCT TOUR", "Meet the Cobra: the official tour", "OneLaser"),
    ("fdmr7l_crhI", "COBRA 10 · PATCH TEST", "Leatherette patches: Cobra 10 vs. XRF", "ESENTL LASERHYDE"),
    ("77h3hifh4kM", "HYDRA · PASS-THROUGH", "Using the pass-through doors", "Woodwork by Allan"),
]}



class owed(tuple):
    """A row of a spec table whose number the team still owes: owed("Net weight", "xx lb"). The row is ticked in the
    template (os26_owed) and the live theme leaves a ticked row out. Write every such row with this, never as a bare
    tuple: scripts/check-soon.mjs stops the build for an x without its tick, and for a tick left on a real number."""
    def __new__(cls, label, value, note=""):
        return super().__new__(cls, (label, value, note))

def films(*ids):
    return [V[i] for i in ids]


def bullets(*rows):
    return "<ul>%s</ul>" % "".join("<li><strong>%s:</strong> %s</li>" % r for r in rows)


def tiles(kind, second=None):
    """The four lines under the pictures, as on the Hydra pages: the free call, a download, support, warranty."""
    a = lambda url, words, title="": '<p><a href="%s" target="_blank" title="%s"><strong>%s</strong></a></p>' % (url, title or words, words)
    title, _, full = WARRANTY[kind]
    url, words = second
    return {
        "icon1": SHOP + "01-book-free-call-phone.png", "tcvx1": a("/pages/sales-consultation", "Book A Free Call"),
        "icon2": SHOP + "02-download-brochure.png", "tcvx2": a(url, words),
        "icon3": SHOP + "03-lifetime-support-headset.png", "tcvx3": a("/pages/contact-us", "100% U.S.-based Engineers with Lifetime Support"),
        "icon4": SHOP + "04-warranty-shield-check.png", "tcvx4": '<p><a href="/pages/warranty-policy" title="%s"><strong>%s</strong></a></p>' % (full, title),
        "tcvx5": "", "tcvx6": "",
    }


# ---------- XRF ----------
SOFTWARE = dict(title="Keep the software you know", group=EU, text="LightBurn, MakerBoost AI or RDWorks, on Windows and macOS.",
                lead="Keep the software you know, or let MakerBoost AI suggest the settings.",
                facts="LightBurn and RDWorks|MakerBoost AI|Windows and macOS", image=SHOP + XG + "SoftwareCompatibility_EN_v3.webp", sections="")


def software(name, **more):
    return dict(SOFTWARE, items=[
        (XG + "SoftwareCompatibility_EN_v3.webp", "Open the files you have", FORMATS),
        (XG + "SoftwareMakerboost_EN_v3.webp", "MakerBoost AI gets you started", "It turns an idea into artwork and suggests settings for your material, so the first good piece comes sooner on your %s." % name)], **more)


# The covers ChatGPT drew for the first XRF's cards (user, 12-21); inside the popups the team's pictures stay. "Say yes to longer, taller jobs" and "Full sheets fit without trimming" show their popup's first picture (user, 12-21 and 12-23)
XRF_COVERS = {"Set it on a bench and start.": "allinone", "Years of work from the RF tube.": "tube", "Detail your customers can see.": "detail",
              "Place it on screen, then start.": "camera", "See what you could sell": "sell", "RF or a glass tube?": "versus",
              "Run jobs from the touchscreen": "touch", "Keep the software you know": "software", "Swap lenses without tools": "lens", "Open the lid and the laser stops": "lid"}


def speed_cover(plan, asset):
    """The speed card: the team's own speed picture (3G for the XRF, 3.5G for the Gen2), whole, taking turns with the film (the user, 12-21)."""
    i = next(i for i, c in enumerate(plan["cards"]) if c["title"] == "Finish orders in less time.")
    assert plan["cards"][i].get("video"), "the speed card has lost its film"
    plan["cards"][i] = dict({k: v for k, v in plan["cards"][i].items() if k != "image"}, image_asset=asset, worded=True)
    return plan


def new_covers(plan):
    """A card with a drawn cover shows it: no older picture and no film on top of it."""
    left = set(XRF_COVERS)
    for i, card in enumerate(plan["cards"]):
        if card["title"] in XRF_COVERS:
            left.discard(card["title"])
            plan["cards"][i] = dict({k: v for k, v in card.items() if k not in ("image", "video")}, image_asset="os26-xrf-cover-%s.webp" % XRF_COVERS[card["title"]])
    assert not left, "no such card on the XRF page: %s" % sorted(left)
    return plan


def xrf(two):
    """The two XRF pages: the same body with one RF tube (first generation), or 38W or 70W and a print-and-cut camera (Gen2)."""
    g = "3.5G" if two else "3G"
    name = "XRF Gen2" if two else "XRF"
    k = dict(speed="one_tab_feature_CVRTer", power="one_tab_feature_Hgg9YY", table="product_comparison_table_WkQxih", materials="one_material_showcase_tabs_9DHTic", ideas=None,
             tests="slide_introduction_imgs_6zAiXQ", stories="slide_introduction_imgs_mig8DG", hero="one_grid_video_images_6dgjaC", fox="featured_media_video_tBRP8t",
             specs="product_specs_accordion_qmjcgg", trust="one_combination_blocks_JLgdhA", faq="product_feature_faq_8ppdJj") if two else dict(
             speed="one_tab_feature_66ePpd", power="one_tab_feature_Yr7Mkq", table="product_comparison_table_qmTHYU", materials="one_material_showcase_tabs_bLB6kd", ideas="product_opportunities_6GMftq",
             tests="slide_introduction_imgs_FfiPiE", stories="slide_introduction_imgs_dzBTCw", hero="one_grid_video_images_eWxBfz", fox="featured_media_video_UfHUVk",
             specs="product_specs_accordion_pVjKKr", trust="one_combination_blocks_EmpKJR", faq="product_feature_faq_RjWAgE")
    off = (["slide_introduction_imgs_KX7WnE", "one_tab_feature_TD6JhT", "one_banner_column_wbjLae", "product_tech_features_9KBhhB", "product_tech_features_bhwMCk", "product_tech_features_MekfAz",
            "product_feature_image_hJGBQa", "one_grid_video_images_rypbe6", "product_opportunities_KPpEnW", "feature_card_product_imYk7d"] if two else
           ["one_tab_feature_tkerVA", "one_banner_column_rcTPLH", "product_tech_features_grLwkz", "product_tech_features_GNQcfr", "product_tech_features_gFab4z",
            "product_feature_image_7Q4Uqj", "one_grid_video_images_3NLdAK", "feature_card_product_94KGpU"])
    said = lambda words, by: {} if two else dict(proof=words, proof_by=by)  # no owner of a Gen2 yet: its page quotes nobody
    camera = dict(size="top", claim="Print + cut camera", title="Contours that land where you drew them.", text="A camera in the laser head finds your printed marks and corrects the cut.",
                  lead="Print a sheet, lay it on the bed, and the head camera lines the cut up with the print.",
                  facts="Camera in the laser head|Finds printed marks|Corrects the cut path", image_asset="os26-xrf-camera.webp", sections="", items=[
                      (XG + "SmartWorkflowPrintCut_EN_v3.webp", "Print and cut without lining up by hand", "The camera reads the marks you printed, works out where the sheet really lies, and shifts the cut to match. Fewer ruined prints and less calibrating."),
                      (XG + "SmartWorkflowSeeFullBed_EN_v2.webp", "See the whole bed from the lid", "The lid camera shows the material where it lies, so you can place a design on a scrap or an odd shape and check on the job from your computer."),
                      ("icon:target", "Focus sets itself", "XFocus™ moves to the right distance on its own. A red dot shows where the laser will start.")]) if two else dict(
                  size="top", claim="Camera + autofocus", title="Place it on screen, then start.", text="See the bed on your computer, drop the design where you want it, and focus sets itself.",
                  lead="Less measuring and fewer ruined pieces: see it, let it focus, check the dot, press start.",
                  facts="Camera in the lid|XFocus™ autofocus|Red-dot positioning", image_asset="os26-xrf-camera.webp", sections="", items=[
                      ("os26-xrf-full-bed.webp", "See the bed on your screen", "The lid camera shows the material where it lies, so you can drop a design onto a scrap or an odd shape instead of measuring from the edge."),
                      ("icon:target", "Focus sets itself", "XFocus™ moves to the right distance on its own, with no gauge to fiddle with. Then a red dot shows where the laser will start.")],
                  proof="“I’ve never had such consistent focus across uneven materials”", proof_by="Michael Robert, XRF owner")
    return dict(
        family="xrf2" if two else "xrf", grid=True, heading="Why makers pick %s." % name, text="Five things you notice from the first job.", more_heading="More %s features." % name,
        cards=[
            dict(size="top", claim="1,200 mm/s · %s" % g, title="Finish orders in less time.", text="Desktop size, 1,200 mm/s, and the detail stays sharp.",
                 lead="Quick starts and stops cut the time between lines, so photos, patches and signs come off the bed sooner.",
                 facts="1,200 mm/s engraving|True %s acceleration|%s" % (g, "8–15% less time than Gen1" if two else "Timed on four materials"), image_asset="os26-hero-still-xrf-maker.webp",
                 video=CLIP + "c/o/v/e6d156544ed24afab9984669ebdc60fe.mp4", sections=k["speed"],
                 **(dict(proof="Speed test on the first XRF", proof_by="OneLaser", proof_video="r5m8As2oOJ4") if two else said("“I can finish detailed engravings in half the time compared to my old CO2.”", "Ryan Am, XRF owner"))),
            dict(size="top", claim="38W or 70W RF", title="Pick the power your work needs.", text="38W for fine everyday work. 70W for deeper relief and more cutting headroom.",
                 lead="Both powers sit in the same machine. The difference is how deep and how thick you want to go.",
                 facts="38W: photos, text, daily orders|70W: deeper relief|Both air-cooled", image=SHOP + XG + "Power70WResult_EN_v2.webp", sections=k["power"]) if two else
            dict(size="top", claim="All in one box", title="Set it on a bench and start.", text="Cooling, airflow and exhaust are built in. No chiller to buy and no water to manage.",
                 lead="Everything the laser needs to run is inside one desktop body, so setup is short and the bench stays clear.",
                 facts="Air-cooled, no chiller|Airflow and exhaust built in|42.7 × 28.5 in on the bench", image_asset="os26-xrf-all-in-one.webp", sections="", items=[
                     ("os26-xrf-all-in-one.webp", "One body, nothing beside it", "Cooling, airflow and extraction are part of the machine. Plug it in, run the exhaust duct outside, and connect your computer."),
                     ("icon:plug", "Runs on a regular outlet", "It takes 110–240V and draws about 673W at 115V.")],
                 proof="“Smooth, solid, relatively quiet, accurate. I love it!”", proof_by="James Kirk, XRF owner"),
            dict(size="top", claim="Up to 30,000 hrs", title="Years of work from the RF tube.", text="Rated for up to 30,000 hours and cooled by air. Less downtime for you.",
                 lead="A sealed RF tube outlasts a glass tube by years and needs no water cooling.",
                 facts="Rated up to 30,000 hours|No water chiller|Sealed, low maintenance", image_asset="os26-xrf-cover-tube.webp", sections="", items=[
                     (XG + "RFLongerLifespan_EN_v3.webp", "Fewer tubes to buy", "The RF source is rated for up to 30,000 hours and keeps its power steady. That means fewer replacements to buy and fewer days waiting on one."),
                     ("icon:no-water", "No water to maintain", "Air cooling means no leaks, no condensation, and nothing to freeze in a cold shop.")],
                 **said("“I like having the RF tube … not having any water cooling.”", "David F, OneLaser XRF owner, on Trustpilot")),
            dict(size="top", claim="0.07 mm · 2,000 DPI", title="Detail your customers can see.", text="Photos, small text and thin lines all come out crisp.",
                 lead="The RF beam focuses to a 0.07 mm spot, fine enough for photos, smooth shading and tiny text.",
                 facts="0.07 mm spot|Up to 2,000 DPI|≤ 0.01 mm repeat accuracy", image=SHOP + XG + "Power38WResult_EN_v2.webp", sections="", items=[
                     (XG + "XRFDetailProof_EN_v3.webp", "Small text stays readable", "Here a full logo is engraved on the stick of a cotton swab. Fine control of the beam keeps small letters from scorching shut."),
                     (XG + ("RFFasterResponseVariant2_EN_v3.webp" if two else "CapabilityPrecisionMain_EN_v2.webp"), "Clean edges at speed", "RF energy switches on and off fast, so edges stay clean and contrast stays even at speed.")],
                 **said("“cuts and engraves wood with immense detail.”", "J Tanner, XRF owner")),
            camera,
            dict(title="See what you could sell", group=MP, text="Materials and finished pieces%s." % ("" if two else ", with sample price and margin estimates"),
                 lead="See what you can make from each material%s." % ("" if two else ", plus product ideas with sample price and margin estimates"),
                 facts="Wood, acrylic, leather, glass & more|%s" % ("Coated metal, too" if two else "Product ideas by category|A sample price for every idea"),
                 image=SHOP + XG + "MaterialWood_EN_v3.webp", sections=",".join(filter(None, [k["materials"], k["ideas"]]))),
            dict(title="What's new in Gen2" if two else "RF or a glass tube?", group=MP,
                 text="Power, motion, camera and extraction, next to the first XRF." if two else "XRF next to a typical 55W glass-tube desktop, spec by spec.",
                 lead="The same desktop size as the first XRF, with more power on offer and a steadier, cleaner machine around it." if two else "Two kinds of CO₂ laser, side by side: speed, detail, cooling and how long the source lasts.",
                 facts="70W option|20% lighter laser head|3× extraction" if two else "1,200 vs. 600 mm/s|Air-cooled vs. water-cooled|Up to 30,000 vs. 8,000 hours",
                 image=SHOP + XG + ("Power38WResult_EN_v2.webp" if two else "RFLongerLifespan_EN_v3.webp"), sections=k["table"] + ("" if two else "," + k["power"])),
            dict(title="Say yes to longer, taller jobs", group=MP, text="Add the Riser Base for work up to 8.5 in tall, and feed long boards straight through.",
                 lead="Too long or too tall for most desktops? Two add-ons open XRF up.",
                 facts="Up to 8.5 in tall with the riser|No length limit|Rotary-ready", image=SHOP + (XG + "BusinessExpansionContinuousJob_EN_v2.webp" if two else "38B27E42-A9F1-4939-A9C1-29590E0826CB.jpg"), sections="", items=[
                     (XG + "BusinessExpansionContinuousJob_EN_v2.webp" if two else "38B27E42-A9F1-4939-A9C1-29590E0826CB.jpg", "Long boards feed themselves", "The optional conveyor moves the board in step with the job, so a long sign comes out as one piece. It needs the Riser Base."),
                     (XG + "BusinessExpansionOptionalHeightVariant2_EN_v2.webp", "Room for tall pieces", "The optional Riser Base makes room for work up to 8.5 in tall, 40 oz tumblers included. Long stock slides straight through."),
                     ("os26-hydra-rotary.webp", "Cups and bottles", "Add a rotary to engrave tumblers, cups and bottles all the way around. Sold separately; use it with the Riser Base.")]),
            dict(title="Run jobs from the touchscreen", group=EU, text="Move the head, change settings and check the job on the machine itself.",
                 lead="The controls sit where you work, so you don't walk back to the computer for every change.",
                 facts="Full touchscreen|Live status and alerts|Wi-Fi, USB or Ethernet", image=SHOP + XG + "SmartWorkflowControlMachine_EN_v2.webp", sections="", items=[
                     (XG + "SmartWorkflowControlMachine_EN_v2.webp", "The whole job at your fingertips", "Move the laser head, adjust settings and see the machine's status on one screen. Alarms and faults show up in plain view."),
                     ("icon:wifi", "Three ways to send a job", "Wi-Fi when you want no cables, Ethernet for a steady shop connection, USB for a quick transfer."),
                     ("icon:power", "Power outage? Pick up where you stopped", "When the power comes back, the machine goes on with the job it was on.")]),
            software(name),
            dict(title="Swap lenses without tools", group=EU, text="The lens holder snaps out by magnet, so cleaning takes a moment.",
                 lead="A clean lens cuts better. Getting to it should take seconds, not tools.",
                 facts="MagSwitch™ magnetic holder|2.5 in lens fitted|Optional 2 in lens", image_asset="os26-xrf-magswitch.webp", sections="", items=[
                     ("os26-xrf-magswitch.webp" if two else "os26-xrf-cover-lens.webp", "Out by magnet, back in place", "The MagSwitch™ holder pulls out by hand for cleaning or a lens change and seats itself when it goes back."),
                     ("icon:lens", "Two lenses for two jobs", "The 2.5 in lens it comes with covers most work. The optional 2 in lens is for finer detail.")]),
            dict(title="Open the lid and the laser stops", group=SR, text="A Class 1 enclosure with a lid interlock and a heat alarm.",
                 lead="The beam stays inside: the laser won't fire while the lid is open.",
                 facts="Class 1 enclosure|Lid interlock|Stops when it runs too hot", image=SHOP + XG + "SafetyClass1_EN_v2.webp", sections="", items=[
                     (XG + "SafetyClass1_EN_v2.webp" if two else "os26-xrf-cover-lid.webp", "Closed while it works", "The enclosure is a Class 1 design, and the interlock holds the laser off until the lid is shut."),
                     ("icon:heat", "Too hot? It stops", "A heat alarm watches the machine and stops the laser.")]
                     + ([(XG + "SafetyFireProtection_EN_v2.webp", "Fire protection in the electronics", "Heat-sensing nozzles in the electronics bay respond to flame or to heat of 338°F (170°C).")] if two else [])),
            dict(title="Easy to share a room with", group=SR, text="Runs under 65 dB, with extraction built in and FumeGuard™ watching the air.",
                 lead="Less noise, less smoke and less sweeping up at the end of the day.",
                 facts="Under 65 dB|FumeGuard™ monitoring|Pull-out debris drawer", image_asset="os26-xrf-quiet.webp", sections="", items=[
                     ("os26-xrf-quiet.webp", "Quieter while you work", "The fans follow the load, so the machine stays under 65 dB."),
                     ("icon:air", "Smoke goes out, not up", "Built-in extraction pulls smoke off the bed and out through the duct." + (" Gen2 pulls three times as much as the first XRF." if two else "")),
                     ("icon:tested", "FumeGuard™ keeps watch", "It checks fume levels inside the closed machine while you work. You still need to vent outdoors or use a filter."),
                     ("icon:box", "Scraps in a drawer", "Small cut-outs fall into a drawer. Slide it out, empty it, and go on.")]),
            dict(title="Accurate week after week", group=SR, text="Hydra-style steel wheels, a dust-sealed head and no beam to align." if two else "No beam to align at home, and electronics kept away from the smoke.",
                 lead="The parts that move, aim and focus are built to stay put, so you spend your time on orders." if two else "The optics are set at the factory and stay put, so you spend your time on orders, not on alignment.",
                 facts="All-steel motion from the Hydra|Dust-sealed laser head|No beam alignment" if two else "No beam alignment|Separate electronics bay|≤ 0.01 mm positioning", image_asset="os26-xrf-steady.webp", sections="", items=[
                     ("os26-xrf-steady.webp", "No beam to align", "The optical path is set and locked at the factory. The laser mount is anchored at two points so it stays there."),
                     ("icon:chip", "Electronics kept separate", "The electronics sit in their own compartment, away from smoke and dust. That means less cleaning and a longer life.")] + ([
                     ("icon:level", "Steel wheels on steel shafts", "It rides on the same low-friction steel wheels as our industrial Hydra. The motors report their position, and the controller corrects it at full speed."),
                     ("icon:lens", "Dust stays off the lens", "The laser head is closed up tight, and its steep nozzle lets smoke slide past instead of settling.")] if two else [])),
            dict(title="Full sheets fit without trimming", group=SS, text="A true 24 × 12 in work area, the size most sheet stock is sold in.",
                 lead="Load a standard 24 × 12 in sheet and run it whole.",
                 facts="24 × 12 in work area|25.6 × 13.8 in table|No trimming first", image=SHOP + XG + "BusinessExpansionMainstreamStock_EN_v3.webp", sections="", items=[
                     (XG + "BusinessExpansionMainstreamStock_EN_v3.webp", "One bed for most materials", "The honeycomb table is 25.6 × 13.8 in (650 × 350 mm), and the laser reaches a true 24 × 12 in (610 × 305 mm) of it.")]),
            dict(title="Add what your shop needs", group=SS, text="Start with the machine. Add automatic air or indoor filtering when the work asks for it.",
                 lead="Nothing here is needed on day one. Each one takes a chore off your hands.",
                 facts="Smart Air Assist|Fume extractor|All sold separately", image_asset="os26-hot-filtrabox.jpg", sections="", items=[
                     (XG + "ReliabilitySafetyRunCleanerVariant2_EN_v2." + ("webp" if two else "jpg"), "Air that switches by itself", "The optional Smart Air Assist gives strong air for cutting and soft air for engraving, and changes over for you."),
                     ("os26-hot-filtrabox.jpg", "No window? Filter indoors", "A fume extractor cleans the air in the room when you can't vent outdoors.")]),
        ],
        off=off,
        # both XRF pages carry the bar (the user, 12-22)
        series=[("xrf-gen2-desktop-laser-38w-70w-rf-metal-tube", "XRF Gen2"), ("onelaser-xrf-desktop-laser-machine", "XRF Gen1"), ("onelaser-xt-desktop-laser-machine", "XT")],
        **(dict(delivery=399,  # the store's own rate for both powers, read at checkout 12-22 (delivery profile "XRF $399")
                room={"one_grid_video_images_rypbe6": "xrf-gen2-poster.section.json"},  # taken off by the user 12-11; makes room for the bar of machines; its copy is in theme-patches/before
                # the team's own film (Drive, "OneLaser-XRF-Gen2-V13-4K60", the user 12-23; cut like v9 before it, so the seconds are the same); each part: name | what it means | its seconds in the film
                film=dict(film=CLIP + "c/o/v/244598b863e5457799cc41686fa93257.mp4", film_small=CLIP + "c/o/v/31963263307c4f8e97fc1b02d4f86ee7.mp4", film_still="os26-xrf-gen2-beam.webp", film_sound=True, film_title="Follow the beam.",
                          film_text="Inside the XRF Gen2, from the laser tube to a finished engraving.",
                          film_parts="RF metal tube | No water chiller. Rated up to 30,000 hours. | 5.8-10.1\nBeam path | Locked at the factory. No beam to align. | 10.1-19.2\nLaser head | Autofocus and a camera, built in. | 19.2-24.2\nEngraving | A 0.07 mm spot for fine detail. | 24.2-34")) if two else
           dict(room={"related-products": "xrf-related.section.json"})),  # the theme's empty "You may also like", switched off by the team from the start; makes room for the bar
        flow=["product_list_nav_os26", "main", "sticky_tab_nav_BfN6Xk" if two else "sticky_tab_nav_cc3hXD", k["hero"]] + (["one_grid_video_images_VMXcfX"] if two else [])
             + ["os26_highlights", "os26_more", k["fox"], k["tests"], k["stories"], k["specs"], k["trust"], k["faq"]],
        trust=(k["trust"], "3/2/1"), specs=k["specs"], brochure=BROCHURE["x2"] if two else None, nav=NAV,
        spec_rows=dict({"Positioning": ("Positioning", "Top-cover camera / head camera / RedDot™" if two else "Top-cover camera / RedDot™"),
                        "Protection": ("Protection", "Lid interlock / heat alarm")}),
        # the team's workbook, sheet "XRF Gen2 Specs-1", the rows marked "Show Data" that the page did not have yet (12-23)
        spec_add={"Real working acceleration": [("Top travel speed", "3,600 mm/s"), ("Motion", "All-steel wheels on X and Y")], "Honeycomb table": [("Max workpiece weight", "55 lb (25 kg)")],
                  "Control panel": [("File formats", "AI, PDF, DXF, SVG, JPG, PNG and more")], "Standalone size": [("Size with Riser Base", "42.7 × 28.5 × 17.4 in (1085 × 725 × 441 mm)")],
                  "Standalone weight": [("Shipping box", "46.9 × 32.3 × 16.9 in · 172 lb")], "Rated power draw": [("Current", "5.96 A at 115V / 3.08 A at 225V")],
                  "Protection": [("Fire suppression", "In the electronics bay")], "Rotary / Fume Extractor / 2 in lens": [("Rotary port", "4-pin")]} if two else {},
        videos={k["tests"]: (([("film", "XRF GEN2 · OFFICIAL FILM", "Tour the XRF Gen2 desktop laser", "OneLaser", "")] if two else []) + films(*(["r5m8As2oOJ4", "hwtVOBUCGxw", "jNaj50MkKiE", "87PrP4Vigzo", "zHtW_nGm19U"] if two else
                                 # the user's top videos in the user's order (12-21); the first of them, FOX, plays large in the section right above
                                 ["RxgWwJg5kAk", "jNaj50MkKiE", "zHtW_nGm19U", "r5m8As2oOJ4", "j0WL-yfH3wE", "hwtVOBUCGxw"])),
                             "Hands-on reviews and speed tests. Each card names the machine in the video." if two else
                             "An owner's story, hands-on reviews and a speed test. Each card names the machine in the video."),
                k["stories"]: (films("WD5has9K3IY", "HOh6qitWLqI", "5q2-Iy9Nhdc", "RMR_8i4D5n8", "f2cJ7G0t_cw", "arBKtqSz21o"),
                               "How owners set up, test and earn with their desktop laser.")},
        titles={k["tests"]: "See XRF put to the test.", k["stories"]: "Real businesses. Real results."},
        anchors={k["fox"]: "", k["tests"]: "Reviews", k["stories"]: "Owner-stories"},
        plain=[k["fox"], k["faq"]],
        tiles={k: v for k, v in tiles("3/2/1", ("", "")).items() if k in ("icon4", "tcvx4")} if two else tiles("3/2/1", (BROCHURE["x"], "Download Brochure")),  # Gen2 has its own brochure form there
        bullets=None if two else bullets(("38W RF metal tube", "up to 30,000 hours, air-cooled."), ("True speed 1,200 mm/s, 3G", "29,430 mm/s² acceleration."),
                                         ("Professional detail", "2,000 DPI · 0.07 mm dot · ≤ 0.01 mm repeat."), ("Work area", "24 × 12 in bed · camera in the lid.")),
    )


# ---------- VertiGo ----------
VG = "vertigo-"
VERTIGO = dict(
    family="vertigo", grid=True, heading="Why drinkware shops pick VertiGo.", text="Five things that matter when most of your orders are round.", more_heading="More VertiGo features.",
    cards=[
        # the user (12-23): the owner with her tumbler beside the machine is the largest picture; the wide tile is the only one that shows both whole
        dict(size="top", claim="Sell on the spot", title="Engrave while your customer waits.", text="On a counter, at a market or at an event: names go on while people watch.",
             lead="A small footprint and no chiller make it easier to work in front of customers.",
             facts="No water chiller|Counter-size body|141 lb: plan how to move it", image_asset="os26-vertigo-owner.webp", sections="", items=[
                 ("os26-vertigo-owner.webp", "At home on a shop counter", "VertiGo works right where you sell. Customers pick a design, watch it go on and leave with the finished cup."),
                 (VG + "market-supplied-20261021.webp", "Take it to the market", "Bring personalized drinkware to markets, shows and live events. Plan a sturdy table, power and a way to vent or filter the smoke."),
                 ("icon:weight", "Know the weight", "It weighs 141 lb (64 kg). Lift it with two people or a cart, and set it on a surface rated for the load.")],
             proof="Makers try VertiGo at a trade show", proof_by="LensDigital", proof_video="CwMCGw1aPTA"),
        dict(size="top", claim="Built-in rotary", title="Load a tumbler. Press start.", text="The cup stands upright and centers itself. No rotary to unpack, level or line up.",
             lead="The rotary is part of the machine, so changing from one cup to the next is quick.",
             facts="Built-in Grip2 rotary|Self-centering jaws|Stands upright", image_asset="os26-hero-still-vertigo-work.webp", video=CLIP + "c/o/v/cbb929675f1442aa8daad8f588fc70aa.mp4",
             sections="product_comparison_table_pLLd6f", items=[
                 (VG + "vertical-comparison-user-20261020.webp", "Skip the rotary setup", "Our side-by-side: the same style of tumbler on VertiGo and on a flatbed with a rotary."),
                 (VG + "vertical-rotary-light-20261222.webp", "Round, tapered, wide", "The jaws grip and center the piece. Short and extended jaws come with the machine."),
                 (VG + "vertical-motion-light-20261222.webp", "Gravity works for you", "Standing upright, the piece rests on its base and turns around its own center instead of rolling on its side.")],
             proof="If you sell tumblers, watch this first", proof_by="Make or Break Shop", proof_video="G9fXsZAbUXs"),
        dict(size="top", claim="800 mm/s · 3G", title="Keep up with bulk orders.", text="Corporate runs, team cups and restocks, one after another.",
             lead="A quick RF source and up to 800 mm/s keep each cup short, so batches keep moving.",
             facts="Up to 800 mm/s|3G acceleration|38W RF source", image_asset="os26-home-project-vertigo-corporate-tumbler-batch.webp", sections="", items=[
                 (VG + "rf-speed-comparison-20261021.webp", "Fast, with the detail kept", "The RF source switches on and off quickly, so fine lines hold at higher speed. Match speed and power to your coating and artwork.")],
             proof="20 tumblers against the clock", proof_by="LensDigital", proof_video="wlpuuP4DtHU"),
        dict(size="top", claim="Up to 1,000 DPI", title="Logos and names stay crisp.", text="Fine lines hold their shape on curved, coated metal.",
             lead="Small type, thin lines and full wraps come out clean on compatible coatings.",
             facts="Up to 1,000 DPI|≤ 0.01 mm positioning|3× beam expander", image=SHOP + "home-project-vertigo-mountain-rambler.webp", sections="", items=[
                 (VG + "rf-precision-original-axis-v2-20261020.webp", "Artwork with real shading", "The 38W RF beam carries photos and line art onto curved surfaces. Test your coating and settings on a sample first.")],
             proof="Full wraps on tapered tumblers", proof_by="LensDigital", proof_video="tyvjqkY0ZF8"),
        dict(size="top", claim="Air-cooled RF tube", title="No chiller. No water.", text="Nothing to fill, drain or freeze, and one less box to carry.",
             lead="The RF metal tube is cooled by air, so there is no water system to look after.",
             facts="38W RF metal tube|Cooled by air|Nothing to fill or drain", image_asset="os26-hydra-tile-tube.webp", sections="", items=[
                 (VG + "product-film-designed-20261028.webp", "One box on the counter", "Air cooling means no leaks and nothing to freeze in a van or a cold shop."),
                 ("icon:air", "Keep the airflow clear", "Leave space around the vents and clean the optics as the manual says, and it keeps going cup after cup.")],
             proof="Engraving glass on VertiGo", proof_by="LensDigital", proof_video="j4eXCvOsSkg"),
        dict(title="See what you could sell", group=MP, text="Drinkware, gifts and events, with sample price and margin estimates.",
             lead="See what you can make from each material, plus product ideas with sample price and margin estimates.",
             facts="Coated metal, glass, wood & more|Product ideas by category|A sample price for every idea", image=SHOP + "home-project-vertigo-wildflower-handled-tumbler.webp",
             sections="one_material_showcase_tabs_9DHTic,product_opportunities_KPpEnW"),
        dict(title="Pens to pet bowls", group=MP, text="Tumblers with handles, bottles and bowls, from 0.62 to 9.05 in across.",
             lead="From slim cylinders to wide bowls, on one machine.",
             facts="0.62–9.05 in across|Autofocus from 3.5 in|11.81 in of travel", image=SHOP + VG + "mixed-range-editorial-v3.webp", sections="", items=[
                 (VG + "mixed-range-editorial-v3.webp", "Cups, bottles, mugs and more", "It takes pieces from 0.62 to 9.05 in (16–230 mm) across. Check the height, the handle and how it clamps before a big order."),
                 ("icon:ruler", "Tall wraps", "The laser travels 11.81 in (300 mm) up and down, enough for the full height of most tumblers.")]),
        dict(title="Run it from the touchscreen", group=EU, text="Move the machine, change settings and read alerts on one screen.",
             lead="The screen shows the job the way the machine stands: upright. New staff get it quickly.",
             facts="Full touchscreen|Live status and alerts|Wi-Fi, USB or Ethernet", image=SHOP + VG + "setup-supplied-20261021_4b46037c-e452-487b-a5f4-d451faaa62b8.webp", sections="", items=[
                 (VG + "setup-supplied-20261021_4b46037c-e452-487b-a5f4-d451faaa62b8.webp", "Made for upright work", "Controls follow the vertical axis, so up on the screen is up on the cup. Status, alarms and faults show on the same screen."),
                 ("icon:power", "Power outage? Pick up where you stopped", "When the power comes back, VertiGo goes on with the job it was on."),
                 ("icon:light", "See what it's doing", "Lights inside the chamber let you and your customer watch the engraving.")]),
        dict(title="Focus and aim, no guessing", group=EU, text="Autofocus finds the distance. A red light shows where the design goes.",
             lead="Fewer test cups and fewer crooked logos.",
             facts="Autofocus, 3.5–9.05 in across|Red-light positioning|Manual focus from 0.62 in", image=SHOP + VG + "workflow-positioning-light-20261222.webp", sections="", items=[
                 (VG + "workflow-positioning-light-20261222.webp", "See it before you burn it", "Autofocus sets the distance and the red light marks the spot. Check it, then press start.")]),
        software("VertiGo", text="LightBurn, MakerBoost or RDWorks: keep the one you know.", facts="LightBurn|RDWorks|MakerBoost"),
        dict(title="Open the door and it stops", group=SR, text="A Class 1 enclosure with a door sensor and an emergency stop.",
             lead="The door has to be shut before the laser fires.",
             facts="Class 1 enclosure|Door sensor|Emergency stop", image_asset="os26-vertigo-door.webp", sections="", items=[
                 ("os26-vertigo-door.webp", "It won't fire with the door open", "A sensor holds the laser off until the door is shut. An emergency stop is within reach."),
                 ("icon:air", "Smoke pulled out", "Extraction is built in and a 4 in hose is included. Vent it outdoors or connect a filter.")]),
        dict(title="Easy to keep clean", group=SR, text="The lens slides out for cleaning, and dust stays off the electronics.",
             lead="A clean lens keeps the engraving sharp. Here it takes a moment.",
             facts="Slide-out lens|Separate electronics bay|Quick to clean", image_asset="os26-vertigo-lens.webp", sections="", items=[
                 ("os26-vertigo-lens.webp", "The lens slides out", "Turn the machine off, loosen the two thumb screws and pull the red plate straight out. The lens comes with it."),
                 ("os26-vertigo-chamber.webp", "Electronics kept separate", "The electronics sit in their own compartment, away from the work area.")]),
        dict(title="Ready in about 15 minutes", group=SS, text="It arrives 99% assembled, with no beam to align. Unpack, connect and load a cup.",
             lead="Most of the work is done before it reaches you.",
             facts="99% pre-assembled|About 15 minutes to set up|Hose, cables and tools included", image=SHOP + VG + "workflow-ready-light-20261222.webp", sections="", items=[
                 (VG + "workflow-ready-light-20261222.webp", "Out of the box and working", "Check your power, venting, clamping and focus, then run a first cup."),
                 ("icon:target", "No mirrors to adjust", "The beam path is set before it ships, so there's nothing to align when it arrives."),
                 ("icon:box", "What comes in the box", "Power and USB cables, a 4 in exhaust hose, short and extended jaws, hex keys and a USB drive.")]),
        dict(title="Takes up little counter space", group=SS, text="24.8 × 21.65 in on the counter and 27.95 in tall.",
             lead="About as wide as a microwave, and sized for a shop counter.",
             facts="24.8 × 21.65 in base|27.95 in tall|115V or 220V version", image=SHOP + VG + "footprint-checkout-side-20261022.webp", sections="", items=[
                 (VG + "footprint-checkout-side-20261022.webp", "Measure the spot first", "The base is 24.8 × 21.65 in (630 × 550 mm) and the machine 27.95 in (710 mm) tall. Leave room for the hose and the door.")]),
    ],
    off=["product_list_nav_3ibRmK", "slide_introduction_imgs_KX7WnE", "one_tab_feature_TD6JhT", "product_tech_features_nim4iB", "product_tech_features_9KBhhB", "product_tech_features_bdtYNT",
         "product_tech_features_eAW7zB", "product_tech_features_MekfAz", "product_feature_image_hJGBQa", "one_grid_video_images_prA8hE", "feature_card_product_imYk7d"],
    flow=["main", "sticky_tab_nav_BfN6Xk", "one_grid_video_images_6dgjaC", "one_grid_video_images_VMXcfX", "os26_highlights", "os26_more", "slide_introduction_imgs_mig8DG", "slide_introduction_imgs_os26s",
          "product_specs_accordion_qmjcgg", "one_combination_blocks_JLgdhA", "product_feature_faq_EewpQy"],
    trust=("one_combination_blocks_JLgdhA", "vertigo"), specs="product_specs_accordion_qmjcgg", nav=NAV,
    reviews_later=True,  # no owners' reviews of its own yet: "What owners say" is left out (the user, 12-24: "隐藏"), the menu says "Videos". Take it out when they are there
    # the team's own film (Drive, "VertiGo-V8-1080p60"; the user 12-23: "也像 XRF Gen2 一样做一个一样的模块"), told as on the XRF Gen2
    film=dict(film=CLIP + "c/o/v/7c3c95f82708476e9de85ca1c85ce6e6.mp4", film_small=CLIP + "c/o/v/bad20ab10b884fe5a727e327eab01df0.mp4", film_still="os26-vertigo-beam.webp", film_sound=True, film_title="From beam to tumbler.",
              film_text="Inside VertiGo, from the laser tube to a finished tumbler.",
              film_parts="RF metal tube | Cooled by air. No water, no chiller. | 5.8-11.6\nBeam path | Off the mirrors, up the column, to your tumbler. | 11.6-19\nLaser head | Autofocus built in. The lens slides out to clean. | 19-24.2\nEngraving | The tumbler turns upright. Up to 1,000 DPI. | 24.2-33.9"),
    spec_rows={"Limited warranty": ("Limited warranty", None)},
    spec_add={"Machine weight": [("Leveling", "Built-in bubble level")], "Maximum scanning precision": [("Noise", "About 70 dB")], "Lens / mirror diameter": [("Laser safety", "Class 1 design")]},
    # the block came from the Hydra page with Hydra's words and icons (a tumbler, a wine glass, a mug, a tree)
    reword={"one_material_showcase_tabs_9DHTic": dict(settings={"description": ("4467b73e4cc2", "Single gifts, repeat batches, fine engraved detail.")}, icons={
        "Coated Metal": ("cb322e4feb86", "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"23\" height=\"23\" viewBox=\"0 0 256 256\" aria-hidden=\"true\"><path style=\"fill:none;stroke:currentColor;stroke-width:16;stroke-linecap:round;stroke-linejoin:round\" d=\"M56 40h144M68 40l16 176h88l16-176M73 96h110\"></path></svg>"),
        "Glass": ("410161c18d41", "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"23\" height=\"23\" fill=\"currentColor\" viewbox=\"0 0 256 256\" aria-hidden=\"true\"><path d=\"M205.33,103.67,183.56,29.74A8,8,0,0,0,175.89,24H80.11a8,8,0,0,0-7.67,5.74L50.67,103.67a63.46,63.46,0,0,0,17.42,64.67A87.39,87.39,0,0,0,120,191.63V232H88a8,8,0,1,0,0,16h80a8,8,0,1,0,0-16H136V191.63a87.41,87.41,0,0,0,51.91-23.29A63.46,63.46,0,0,0,205.33,103.67ZM86.09,40h83.82L190,108.19c.09.3.17.6.25.9-21.42,7.68-45.54-1.6-58.63-8.23C106.43,88.11,86.43,86.49,71.68,88.93ZM177,156.65a71.69,71.69,0,0,1-98,0,47.55,47.55,0,0,1-13-48.46l.45-1.52c12-4.06,31.07-5.14,57.93,8.47,11.15,5.65,29.16,12.85,48.43,12.85a68.64,68.64,0,0,0,19.05-2.6A47.2,47.2,0,0,1,177,156.65Z\"></path></svg>"),
        "Coated Mugs": ("95032e7bfc45", "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"23\" height=\"23\" viewBox=\"0 0 256 256\" aria-hidden=\"true\"><path style=\"fill:none;stroke:currentColor;stroke-width:16;stroke-linecap:round;stroke-linejoin:round\" d=\"M48 72h128v104a32 32 0 0 1-32 32H80a32 32 0 0 1-32-32ZM176 96h16a28 28 0 0 1 28 28v8a28 28 0 0 1-28 28h-16\"></path></svg>"),
        "Wood Cylinders": ("e6fc1562ece2", "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"23\" height=\"23\" fill=\"currentColor\" viewbox=\"0 0 256 256\" aria-hidden=\"true\"><path d=\"M198.1,62.59a76,76,0,0,0-140.2,0A71.71,71.71,0,0,0,16,127.8C15.9,166,48,199,86.14,200A72.09,72.09,0,0,0,120,192.47V232a8,8,0,0,0,16,0V192.47A72.17,72.17,0,0,0,168,200l1.82,0C208,199,240.11,166,240,127.8A71.71,71.71,0,0,0,198.1,62.59ZM169.45,184a56.08,56.08,0,0,1-33.45-10v-41l43.58-21.78a8,8,0,1,0-7.16-14.32L136,115.06V88a8,8,0,0,0-16,0v51.06L83.58,120.84a8,8,0,1,0-7.16,14.32L120,156.94v17a56,56,0,0,1-33.45,10C56.9,183.23,31.92,157.52,32,127.84A55.77,55.77,0,0,1,67.11,76a8,8,0,0,0,4.53-4.67,60,60,0,0,1,112.72,0A8,8,0,0,0,188.89,76,55.79,55.79,0,0,1,224,127.84C224.08,157.52,199.1,183.23,169.45,184Z\"></path></svg>")})},
    new_reel=("slide_introduction_imgs_os26s", "slide_introduction_imgs_mig8DG"),
    videos={"slide_introduction_imgs_mig8DG": (films("CwMCGw1aPTA", "G9fXsZAbUXs", "wlpuuP4DtHU", "tyvjqkY0ZF8", "j4eXCvOsSkg", "RwzgXkNNXC8"), "A trade show visit, a review, a batch test, full wraps and glass."),
            "slide_introduction_imgs_os26s": (films("Yhfbj7ujNXQ", "1WOh36-VBWs", "qAn4HhGjRDs", "PUctcoaOtiA", "4HJYrNMQaj4", "GvKcqmfL5Ls"), "Set it up, prepare the artwork and get more out of an upright laser.")},
    titles={"slide_introduction_imgs_mig8DG": "See VertiGo put to the test.", "slide_introduction_imgs_os26s": "Get to know VertiGo."},
    anchors={"slide_introduction_imgs_mig8DG": "Reviews", "slide_introduction_imgs_os26s": "How-to"},
    plain=["product_feature_faq_EewpQy"], bullets=None,
)


# ---------- the first-generation Hydra 9 and 16 ----------
HM = "OneLaser-Hydra_Gen2-hydra-material-"


def hydra1(n):
    glass, bed, mm = {9: ("100W", "35.4 × 23.6 in", "900 × 600 mm"), 16: ("150W", "63 × 39.4 in", "1,600 × 1,000 mm")}[n]
    size, note, weight, duct = {9: ("59.05 × 45.07 × 40.74 in", "Some builds are 74.8 in (1,900 mm) long: check with us before delivery", "628 lb (285 kg)", "5.91 in"),
                                16: ("86.61 × 60.82 × 40.74 in", "", "1,058 lb (480 kg)", "7.87 in")}[n]
    shot = "Hydra-PC__20.jpg" if n == 9 else "hydra-16-gen1-features.jpg"
    first = {9: ["y0YUu-4rx7A", "sJx0-QZcXWo", "g6Dcglv9sxE", "ZQ_VhgOepXE", "0gGxQMZZhOs", "PLChFiyF-hs"], 16: ["HdP62cQVzs0"]}
    return dict(
        family="hydra1", number=str(n), grid=True, heading="Why shops pick Hydra %d." % n, text="Five things that matter when orders start stacking up.", more_heading="More Hydra %d features." % n,
        cards=[
            dict(size="top", claim="1,200 mm/s · 3G", title="Get more orders out the door.", text="Engrave at up to 1,200 mm/s, job after job.",
                 lead="Quick starts and stops keep big engraving jobs moving, so more pieces leave the shop each day.",
                 facts="Up to 1,200 mm/s|True 3G acceleration|≤ 0.01 mm positioning", image_asset="os26-hydra1-inside.webp", sections="", items=[
                     ("os26-hydra1-inside.webp", "Fast across the whole bed", "The head reaches up to 1,200 mm/s with 3G (29,430 mm/s²) acceleration, so it spends less time turning around at each end."),
                     ("icon:target", "Lands where it should", "Positioning is accurate to 0.01 mm or better, pass after pass.")],
                 **(dict(proof="“The 3G acceleration and 1200mm/s speed crush intricate designs without blurring.”", proof_by="Tony Lee, Hydra 9 owner") if n == 9 else dict(proof="“Needed a laser that could keep up with my growing business, and this one delivers.”", proof_by="Emily R., Hydra 16 owner"))),
            dict(size="top", claim="%s glass + 38W RF" % glass, title="Engrave fine, then cut thick.", text="Two lasers in one machine. RF engraves, the glass tube cuts.",
                 lead="Use each laser for what it does best, in the same job and on the same piece.",
                 facts="38W RF for engraving|%s glass tube for cutting|Switches from your software" % glass, image_asset="os26-hydra-tile-hybrid.webp", sections="", items=[
                     ("os26-hydra-fine.webp", "Both lasers, one job", "RF engraves and the glass tube cuts without moving the piece. The hybrid system is our own patented U.S. design."),
                     ("icon:drop", "Plan for a chiller", "The %s glass tube is water-cooled and needs a chiller, sold separately. The RF tube is cooled by air." % glass)],
                 proof="“switching between engraving and cutting in one job via LightBurn saves me hours.”", proof_by="Garry C, Hydra 9 owner"),
            dict(size="top", claim="1.5 in pass-through", title="Long boards slide right through.", text="Doors front and back, so the bed doesn't limit the length.",
                 lead="Feed a long board through the front and out the back, and work it section by section.",
                 facts="1.5 in high opening|Front and rear doors|Longer than the bed", image_asset="os26-hydra1-board.webp", sections="", items=[
                     ("os26-hydra1-board.webp", "Longer than the bed? Feed it through", "The pass-through takes stock up to 1.5 in thick, so signs, planks and long panels go through in sections.")],
                 proof="“the pass-through door lets me engrave long boards.”", proof_by="Ben Murphy, Hydra 9 owner"),
            dict(size="top", claim="0.07 mm · 2,000 DPI", title="Detail your customers can see.", text="Fine hair, soft shading and tiny text all come out crisp.",
                 lead="The RF beam focuses to a 0.07 mm spot, fine enough for photos and smooth shading.",
                 facts="0.07 mm RF spot|Up to 2,000 DPI|Photos and fine lines", image_asset="os26-hydra-tile-detail.webp", sections="", items=[
                     ("22.webp", "Fine work stays fine", "Layered maps, lace-thin lines and photo engraving keep their detail at up to 2,000 DPI.")],
                 proof="“The level of detail the Hydra 9 can get with the RF tube is INSANE …”", proof_by="Marcus Lane, Hydra 9 owner"),
            dict(size="top", claim="Up to 30,000 hrs", title="Years of work from the RF tube.", text="The engraving laser is rated for up to 30,000 hours and cooled by air.",
                 lead="The laser you engrave with every day is rated for up to 30,000 hours.",
                 facts="Rated up to 30,000 hours|RF tube cooled by air|Glass tube can be replaced", image_asset="os26-hydra-tile-tube.webp", sections="", items=[
                     ("4_47e4e667-5fa5-4cc2-88ab-917b15a444b3.png", "Fewer tubes to buy", "The RF source is rated for up to 30,000 hours. Do the fine work on it, and save the glass tube for cutting.")],
                 proof="RF vs. glass tube: which engraves better?", proof_by="Wrico Goods", proof_video="g6Dcglv9sxE"),
            dict(title="See what you could make", group=MP, text="Signs, décor, leather goods and glass from one machine.",
                 lead="Engraving and cutting in one job opens up more kinds of work.",
                 facts="Wood and acrylic|Leather and glass|Coated metal", image=SHOP + HM + "wood-production-v2.webp", sections="", items=[
                     (HM + "wood-production-v2.webp", "Wood", "Photo engraving, relief, parts and signs. Engrave with RF, then cut the piece out with the glass tube."),
                     (HM + "acrylic-production-v2.webp", "Acrylic", "Layered signs, displays and organizers with clean outlines."),
                     (HM + "leather-production-v2.webp", "Leather", "Wallets, straps, tags and patches with even contrast."),
                     (HM + "glass-stone-production-v2.webp", "Glass and stone", "Frosted artwork on awards, slate, glassware and coasters.")]),
            dict(title="Thick, heavy and round work", group=MP, text="The bed drops 9.06 in and holds up to 66 lb.",
                 lead="Too thick or too heavy for a small laser? Bring it to this one.",
                 facts="9.06 in of bed travel|Holds up to 66 lb (30 kg)|Rotary port built in", image_asset="os26-hydra-cut.webp", sections="", items=[
                     ("os26-hydra-cut.webp", "Thick pieces", "Slabs, boxes and stacked parts fit under the head: the bed travels 9.06 in."),
                     ("icon:weight", "Heavy stock", "The bed holds up to 66 lb (30 kg)."),
                     ("os26-hydra-rotary.webp", "Cups and bottles", "Plug a 4-pin rotary into the port to engrave tumblers, cups and bottles. Sold separately.")]),
            dict(title="Smart setup, less wasted stock", group=EU, text="See the bed on screen. Autofocus sets the height, and a red dot marks the start.",
                 lead="Less measuring and fewer ruined pieces: see it, let it focus, check the dot, press start.",
                 facts="5 MP camera in the lid|XFocus™ autofocus|Red-dot positioning", image=SHOP + "cec4c8e35a07b695b6eb340d263bc10c.png", sections="", items=[
                     ("cec4c8e35a07b695b6eb340d263bc10c.png", "See the bed on your screen", "The camera shows the material where it lies, so you can place a design on a scrap or an odd shape and check on the job from your computer."),
                     ("sd.png", "Focus sets itself", "A sensor and a motorized head find the right distance on their own. Then the red dot shows where the laser will start.")]),
            dict(title="Touch the screen or press a key", group=EU, text="A touchscreen with real buttons beside it, and Wi-Fi to send jobs.",
                 lead="Run the job at the machine, or send it from your desk.",
                 facts="Touchscreen + real keys|Wi-Fi|1 GB of memory", image=SHOP + "654d3e6757084160305a21992fd910ea.png", sections="", items=[
                     ("654d3e6757084160305a21992fd910ea.png", "OneTouch™ control", "Move the head, adjust the job and see the machine's status in one place, with real buttons for quick moves."),
                     ("icon:wifi", "Send jobs without a cable", "Start, adjust and check jobs over Wi-Fi.")]),
            dict(SOFTWARE, text="LightBurn and RDWorks both run it.", lead="Keep the software and the files you already have.", facts="LightBurn|RDWorks|AI, PDF, DXF, SVG and more",
                 image=SHOP + "Laser_Machine_Sofrware.jpg", items=[("Laser_Machine_Sofrware.jpg", "Open the files you have", "It takes AI, PDF, DXF, SVG, PLT, RD, BMP, JPG, PNG, GIF, TIFF and more.")]),
            dict(title="Open the lid and the laser stops", group=SR, text="A lid interlock and a heat alarm watch over the job.",
                 lead="The laser won't fire while a cover is open.",
                 facts="Lid interlock|Stops when it runs too hot|Fully enclosed", image=SHOP + "565s.png", sections="", items=[
                     ("565s.png", "Open a cover and it won't fire", "Sensors hold the laser off until everything is closed."),
                     ("icon:heat", "Too hot? It stops", "If the temperature climbs, an alarm goes off and the laser stops."),
                     ("icon:chip", "Electronics kept separate", "The electronics sit in their own compartment, away from smoke and dust.")]),
            dict(title="Cleaner cuts, cleaner air", group=SR, text="Adjustable air keeps edges clean, and FumeGuard™ keeps watch on the smoke.",
                 lead="Less scorching on the piece and less smoke in the room.",
                 facts="Adjustable air assist|Built-in air switch|FumeGuard™", image_asset="os26-hydra-tile-air.webp", sections="", items=[
                     ("os26-hydra-tile-air.webp", "Air that follows the job", "Set the airflow to suit the material. A built-in solenoid turns it on and off with the job."),
                     ("icon:tested", "FumeGuard™", "A built-in system helps manage the fumes while you work."),
                     ("icon:box", "Scraps in a drawer", "Small cut-outs fall into a drawer. Slide it out, empty it, and go on.")]),
            dict(title="Steady on long runs", group=SR, text="A bed that stays level and a honeycomb that doesn't drift.",
                 lead="The last piece of the run should look like the first.",
                 facts="Synchronized bed belts|Locking honeycomb pins|Tool-free lens change", image=SHOP + "571.png", sections="", items=[
                     ("571.png", "The honeycomb stays put", "Locking pins hold the table in place, so repeat jobs line up."),
                     ("icon:level", "The bed moves as one", "Synchronized belts raise and lower the whole bed evenly, even after years of use."),
                     ("os26-hydra1-lens-tube.webp", "Change lenses by hand", "QuickSwitch™ lens tubes swap without tools.")]),
            dict(title="Room for big sheets", group=SS, text="A %s bed." % bed, lead="Run full sheets, or fill the bed with small parts and let it work.",
                 facts="%s work area|Honeycomb table included|%s" % (bed, weight), image=SHOP + shot, sections="", items=[
                     (shot, "%s of work area" % bed, "Enough for large signs, or a batch of small orders in one go.")]),
            dict(title="Plan the delivery", group=SS, text="It comes apart in layers to get through the door, and runs on a regular 110–120V outlet.",
                 lead="Check the doorway, the outlet, the exhaust and the chiller before it ships. We'll help.",
                 facts="Comes apart in three layers|110–120V, 15 A or more|Chiller sold separately", image_asset="os26-cobra-chiller.webp", sections="", items=[
                     ("icon:layers", "Through a standard door", "The top and middle layers together stand 31.5 in tall and the bottom layer 9.25 in. Take it apart, bring it in, put it back together."),
                     ("icon:plug", "Power and exhaust", "It needs a 110–120V outlet on a breaker of 15 A or more. The exhaust port is %s across." % duct),
                     ("os26-cobra-chiller.webp", "A chiller for the glass tube", "The glass tube is water-cooled. The OneLaser chiller fits it and is sold separately.")]),
        ],
        drop=["img_text_1_BriLDe", "rich_text_qMh3A6", "image_banner_h8LezH", "rich_text_bLVAgw", "image_with_text_YdtzGX", "image_with_text_d7rFTP", "image_with_text_LLJ3Lj", "image_with_text_6FkFzH",
              "image_with_text_JjWRhY", "image_banner_qwWTnk", "image_with_text_BHHCTa", "image_with_text_VKBywX", "features_tab_UErd96", "rich_text_6jrBPq", "o_support_bAkhay", "specs_RGdMMU",
              "blocks_w8h9jX", "blocks_XeCnU9"],
        off=[], faq_from="collapsible_content_APX4Jz",
        flow=["product_list_nav_VxAmND" if n == 9 else "product_list_nav_WUwDtY", "main", "sticky_tab_nav_os26", "rich_text_BgHjDY", "os26_highlights", "os26_more", "slide_introduction_imgs_os26t",
              "slide_introduction_imgs_8akjPp" if n == 9 else "slide_introduction_imgs_k466cQ", "video_local_ugc_zbM9XB" if n == 9 else "video_local_ugc_6E8ABh",
              "product_specs_accordion_os26", "one_combination_blocks_os26", "product_feature_faq_os26", "1743494324cf198a9c" if n == 9 else "1743495047906ea9ae"],
        popup_only="1743494324cf198a9c" if n == 9 else "1743495047906ea9ae",
        zoom="rich_text_BgHjDY",
        new_reel=("slide_introduction_imgs_os26t", "slide_introduction_imgs_8akjPp" if n == 9 else "slide_introduction_imgs_k466cQ"),
        reels={"slide_introduction_imgs_os26t": ["REVIEW", "SETUP", "ENGRAVE", "FIRSTJOB", "HATS", "DOOR"],
               "slide_introduction_imgs_8akjPp" if n == 9 else "slide_introduction_imgs_k466cQ": ["YEARTRUTH", "YEAR", "POTTERY", "MAPS", "SIXMONTHS"] if n == 9 else ["MAPS", "POTTERY", "YEARTRUTH", "YEAR", "SIXMONTHS"]},
        more_films={"slide_introduction_imgs_8akjPp": films("77h3hifh4kM"), "slide_introduction_imgs_k466cQ": films("77h3hifh4kM")},
        lines={"slide_introduction_imgs_os26t": "Hands-on reviews and side-by-side tests. Each card names the machine in the video.",
               "slide_introduction_imgs_8akjPp" if n == 9 else "slide_introduction_imgs_k466cQ": "From pottery tools to best-selling maps: see how owners put Hydra to work."},
        titles={"slide_introduction_imgs_os26t": "See Hydra put to the test.", "slide_introduction_imgs_8akjPp" if n == 9 else "slide_introduction_imgs_k466cQ": "Real businesses. Real results."},
        anchors={"slide_introduction_imgs_os26t": "Reviews", "slide_introduction_imgs_8akjPp" if n == 9 else "slide_introduction_imgs_k466cQ": "Owner-stories"},
        trust=("one_combination_blocks_os26", "3/2/1"), specs="product_specs_accordion_os26", nav=NAV, plain=[],
        button=("User Manual", HYDRA_MANUAL),
        spec_table=[
            ("Laser source", [("Glass CO₂ tube", glass), ("RF metal tube", "38W"), ("Cooling", "Glass tube: water. RF tube: air"), ("Water chiller", "Required, sold separately"), ("RF tube life", "Up to 30,000 hours")]),
            ("Performance", [("Max speed", "Up to 1,200 mm/s"), ("Acceleration", "3G"), ("Resolution", "Up to 2,000 DPI"), ("Laser spot", "RF 0.07 mm, glass tube 0.25 mm"), ("Positioning accuracy", "≤ 0.01 mm")]),
            ("Workspace", [("Work area", "%s (%s)" % (bed, mm)), ("Bed travel", "9.06 in (230 mm)"), ("Pass-through", "1.5 in (38 mm)"), ("Max workpiece weight", "66 lb (30 kg)"), ("Honeycomb table", "Included")]),
            ("Control & software", [("Control panel", "OneTouch+™ touchscreen with keys"), ("Software", "LightBurn / RDWorks"), ("Connectivity", "Wi-Fi"), ("Camera", "5 MP, in the lid"), ("Autofocus", "XFocus™"), ("Positioning", "Red dot")]),
            ("Machine & electrical", [("Machine size", size, note), ("Machine weight", weight), ("Outlet", "110–120V, 15 A breaker or more"), ("Exhaust port", duct + " across")]),
            ("Safety", [("Covers", "Laser stops when a cover opens"), ("Overheating", "Alarm, then the laser stops"), ("Fume control", "FumeGuard™"), ("Air assist", "Built-in solenoid")]),
        ],
        tiles=tiles("3/2/1", (HYDRA_MANUAL, "Download User Manual")),
        bullets=bullets(("%s glass + 38W RF" % glass, "two lasers in one machine."), ("True speed 1,200 mm/s, 3G", "29,430 mm/s² acceleration."),
                        ("Professional detail", "2,000 DPI · 0.07 mm RF dot · ≤ 0.01 mm accuracy."), ("Work area", "%s bed · 1.5 in pass-through." % bed)),
    )


# ---------- Cobra ----------
def cobra(n):
    watts, bed, mm, z, load, size, sizemm, weight, amps, draw, box = {  # box: the workbook has the Cobra 8's still to be checked (待复核)
        8: ("90W", "31.5 × 19.7 in", "800 × 500 mm", "5.91 in (150 mm)", "44 lb (20 kg)", "58 × 41 × 26 in", "1,470 × 1,040 × 670 mm", "397 lb (180 kg)", "11 A", "1,200W", None),
        10: ("100W", "39.4 × 23.6 in", "1,000 × 600 mm", "11.02 in (280 mm)", "66 lb (30 kg)", "66 × 43 × 37 in", "1,680 × 1,090 × 940 mm", "595 lb (270 kg)", "11.5 A", "1,250W", "71 × 48 × 45 in · 805 lb"),
        14: ("130W", "55.1 × 35.4 in", "1,400 × 900 mm", "11.02 in (280 mm)", "110 lb (50 kg)", "76 × 54 × 37 in", "1,930 × 1,380 × 940 mm", "772 lb (350 kg)", "13.5 A", "1,450W", "76 × 59 × 45 in · 1,168 lb"),
    }[n]
    flow_keys = {8: ("one_image_grid_text_iGz8mD", "one_banner_column_X4ARDj", "one_banner_column_DcXgwc", "slide_introduction_imgs_hwAdKP", "blocks_rzyqiz", "178226500207c6207d"),
                 10: ("one_image_grid_text_PVKUMe", "one_banner_column_DcXgwc", "one_banner_column_FHUnNc", "slide_introduction_imgs_MB8Kdi", "blocks_NYJJ6g", "178226468971717bbd"),
                 14: ("one_image_grid_text_K3LKTj", "one_banner_column_CBCgXJ", "one_banner_column_DcXgwc", "slide_introduction_imgs_fPede8", "blocks_FT4tCt", "17822648645462ce97")}[n]
    work, factory, team, spot, ask, judge = flow_keys
    PIC = {"camera": "More_features-4_7ece4b70-b9ea-44d2-8f5b-056badaa9cb7.png", "screen": "More_features-3_63d43719-dbff-46d7-93f6-d15766a5081d.png", "through": "More_features-1_c19d9231-17b8-40ef-9ac6-099d31faca5d.png",
           "gantry": "lQLPJwXh-MRt8knNArzNBJywhEFHNP2QhJMJpQlShJ3ZAg_1180_700.png", "screw": "lQLPKdCDvZGk4knNArzNBJywNPs0LLukb2EJpQlShJ3ZAA_1180_700.png",
           "belt": "lQLPJwGnrE0lkknNArzNBJywix_ajoxTUYsJpQlShJ3ZAQ_1180_700.png", "ir": "2A81C3FB-2816-4CCF-90D0-1FFC24A65710.jpg"}
    return dict(
        family="cobra", number=str(n), grid=True, heading="Why shops pick Cobra %d." % n, text="Five things that matter when you cut for a living.", more_heading="More Cobra %d features." % n,
        cards=[
            dict(size="top", claim="1,200 mm/s · 2G", title="Shorter jobs, more orders.", text="Up to 1,200 mm/s from a glass-tube laser, with smoother turns.",
                 lead="The controller plans the path ahead, so the head slows down less at every turn.",
                 facts="Up to 1,200 mm/s|2G acceleration|DSP path planning", image_asset="os26-cobra-head.webp",
                 video=CLIP + ("c/o/v/699cc51ffcc24fb7a98952e2bdcd44dc.mp4" if n == 10 else "c/vp/0bb41c33620c49619ad4a83a40f05ae4/0bb41c33620c49619ad4a83a40f05ae4.HD-720p-4.5Mbps-80116598.mp4"), sections="", items=[
                     ("DSP_5f57c37d-209d-444f-a0cf-31f47dafc10c.webp", "Where the time goes", "Less overshoot and faster recovery after each turn. The figures here are the team's own, next to a standard machine.")],
                 proof="Why he chose the Cobra after 10 years", proof_by="OneLaser", proof_video="UxN-bVOpAKg"),
            dict(size="top", claim="Optional infrared", title="Mark bare metal, too.", text="Add an infrared module to mark aluminum, brass, copper and more.",
                 lead="A CO₂ laser can't mark bare metal. The infrared module can, right on the same machine.",
                 facts="3W or 5W module|Aluminum, brass, copper|Sold separately", image=SHOP + PIC["ir"], sections="", items=[
                     (PIC["ir"], "Add it when you need it", "The 3W and 5W infrared modules are sold separately. They mount beside the CO₂ head and run from LightBurn."),
                     ("icon:ruler", "Plan your layout", "With the module on, the work area gets smaller, and the two lasers take turns, never both at once.")]),
            dict(size="top", claim="%s glass tube" % watts, title="Power to cut, detail to engrave.", text="Wood, acrylic, leather and glass on one bed, at up to 1,000 DPI.",
                 lead="A %s CO₂ tube cuts the materials shops sell every day and engraves them, too." % watts,
                 facts="%s CO₂ glass tube|Up to 1,000 DPI|Wood, acrylic, leather, glass" % watts, image=SHOP + ("CO2_Laser_99b7f656-b33c-41a1-a38b-dbd891ef7c4a." + ("png" if n == 8 else "webp")), sections="product_outdoor_swiper_te4Mjc",
                 proof="Leatherette patches: Cobra 10 vs. XRF", proof_by="ESENTL LASERHYDE", proof_video="fdmr7l_crhI"),
            dict(size="top", claim="Auto air assist", title="Clean edges, no knob to turn.", text="Soft air when you engrave, strong air when you cut. Cobra switches for you.",
                 lead="Gentle air keeps engraving clean; strong air speeds up cuts and keeps them safe.",
                 facts="Built in|Switches automatically|Works with your software", image=SHOP + PIC["gantry"], sections="", items=[
                     ("767762bfc00d23242d6c2e361bf9ec0f_5f8093a7-b0df-477d-9064-568a1fd44b6d.webp", "Built in, not an add-on", "Low air keeps corners and fine engraving clean. High air clears the cut. The switch follows the job your software sends.")]),
            dict(size="top", claim="Autofocus + red dot", title="Set it down and press start.", text="It finds the focus and shows you where the laser will land.",
                 lead="Place the material, press autofocus, check the red dot, and go.",
                 facts="Autofocus|Red-dot positioning|Tool-free lens change", image=SHOP + PIC["camera"], video=CLIP + "c/vp/3c358b3af0db43979541e8293ed489ce/3c358b3af0db43979541e8293ed489ce.HD-720p-4.5Mbps-81776550.mp4", sections="one_image_grid_text_ncQRbb"),
            dict(title="Thicker and heavier pieces", group=MP, text="The bed travels %s and lifts up to %s." % (z.split(" (")[0], load.split(" (")[0]),
                 lead="Boxes, slabs and stacked parts fit under the head.",
                 facts="%s of bed travel|Lifts up to %s|Ball-screw lift" % (z, load), image=SHOP + PIC["screw"], sections="", items=[
                     (PIC["screw"], "A lift that repeats", "A ball screw moves the bed and repeats to ±0.01 mm, so the focal height stays the same from piece to piece."),
                     ("icon:weight", "Heavy stock", "The bed lifts up to %s." % load)]),
            dict(title="Long boards slide right through", group=MP, text="Doors front and back, so the bed doesn't limit the length.",
                 lead="Feed a long board through the front and out the back, and work it section by section.",
                 facts="1.77 in (45 mm) high opening|Front and rear doors|Longer than the bed", image=SHOP + PIC["through"], sections="", items=[
                     (PIC["through"], "Longer than the bed? Feed it through", "The pass-through takes stock up to 1.77 in (45 mm) thick, so signs, planks and long panels go through in sections.")]),
            dict(title="Run jobs from the touchscreen", group=EU, text="A flush panel that shrugs off dust and bumps.",
                 lead="Preview the file, adjust it and start the job at the machine.",
                 facts="GT5c touch panel|1 GB of memory|Wi-Fi", image=SHOP + PIC["screen"], sections="", items=[
                     (PIC["screen"], "Built for a working shop", "The GT5c panel sits flush with the case, so dust and knocks do less harm."),
                     ("icon:wifi", "Send jobs without a cable", "Transfer files over Wi-Fi. The panel has 1 GB of memory.")]),
            dict(title="See the bed before you cut", group=EU, text="A 16 MP camera shows the material where it lies.",
                 lead="Place the design on the picture of your bed instead of measuring from the edge.",
                 facts="16 MP camera|Preview and align|Good for odd shapes", image_asset="os26-hydra-camera.webp", sections="", items=[
                     ("os26-hydra-camera.webp", "Line it up on screen", "Preview the job over the real material, move the design, and use up scraps you'd otherwise throw away.")]),
            dict(SOFTWARE, text="LightBurn and RDWorks both run it, on Windows and macOS.", lead="Keep the software and the files you already have.", facts="LightBurn|RDWorks|Windows and macOS",
                 image=SHOP + "Software_Compatibility_72096ffd-7367-41c4-9490-be9497d23c38.webp", items=[("Software_Compatibility_72096ffd-7367-41c4-9490-be9497d23c38.webp", "Open the files you have", "It works with any program that exports AI, PDF, DXF, SVG, PLT, BMP, JPG, PNG or TIFF: CorelDRAW, Photoshop, AutoCAD, Inkscape.")]),
            dict(title="Open the lid and the laser stops", group=SR, text="A Class 1 machine with switches on the lid, side panels and scrap door.",
                 lead="The beam stays inside: the laser won't fire while the machine is open.",
                 facts="Class 1 machine|Lid and door switches|Stops when it runs too hot", image_asset="os26-cobra-side-%d.webp" % n, sections="", items=[
                     ("os26-cobra-side-%d.webp" % n, "Closed while it works", "Switches on the lid, the side panels and the scrap door keep the laser from firing until everything is shut."),
                     ("icon:heat", "Too hot? It stops", "A heat alarm watches the machine, stops the job and warns you."),
                     ("icon:power", "Power outage? Pick up where you stopped", "When the power comes back, the machine goes on with the job it was on.")]),
            dict(title="Steady at full speed", group=SR, text="An aluminum gantry and synchronized belts keep the motion smooth.",
                 lead="Less shake means the last piece of the run looks like the first.",
                 facts="Aerospace-grade aluminum|Tested for vibration|Synchronized belts", image=SHOP + PIC["belt"], sections="", items=[
                     (PIC["belt"], "The bed moves as one", "Synchronized belts take the slack out of the lift, so the bed stays even as it moves."),
                     ("icon:tested", "A gantry that doesn't flex", "It is extruded in one piece from aerospace-grade aluminum and tested for noise, vibration and harshness.")]),
            dict(title="Built and tested one by one", group=SR, text="Every Cobra is assembled and tested before it ships.",
                 lead="See the floor where your machine is put together.",
                 facts="Assembled in our factory|Tested before shipping|U.S.-based support", image=SHOP + "1698FAB1FAD-47C3-4F4C-9641-ECBDFEC6B283.png", sections="", items=[
                     ("1698FAB1FAD-47C3-4F4C-9641-ECBDFEC6B283.png", "Checked before it leaves", "Each unit is put together and run through its tests at our factory."),
                     ("lQLPJxhQbiN4_SnNA8DNCWCwm-i4f9JrNxYJpKyBaZhEAA_2400_960.webp", "People who pick up the phone", "From setup and training to repairs, you talk to a real team. On-site service is offered across the U.S.")]),
            dict(title="Room for full-size work", group=SS, text="A %s bed in a %s body." % (bed, size),
                 lead="Run big sheets, or fill the bed with small parts and let it work.",
                 facts="%s work area|%s overall|%s" % (bed, size, weight), image_asset="os26-cobra-full-%d.webp" % n, sections="", items=[
                     ("os26-cobra-full-%d.webp" % n, "Measure the doorway first", "The machine is %s (%s) and weighs %s. Check the door, the floor and the turning space." % (size, sizemm, weight))]),
            dict(title="Know what it needs", group=SS, text="A water chiller, a way to vent, and a regular 110V outlet.",
                 lead="Three things to plan before it arrives: cooling, exhaust and power.",
                 facts="Chiller: sold separately|Exhaust fan: optional|110V, %s" % amps, image_asset="os26-cobra-chiller.webp", sections="", items=[
                     ("os26-cobra-chiller.webp", "Cooling for the glass tube", "The tube is water-cooled, so the machine needs a chiller. The OneLaser chiller fits Cobra and is sold separately."),
                     ("icon:air", "Somewhere for the smoke", "Vent outdoors with an exhaust fan, or use a fume extractor indoors. Neither is included."),
                     ("icon:plug", "Power", "110V at 60 Hz, %s, %s." % (amps, draw))]),
        ],
        drop=["product_banner_video_36NxDA", "background_parameters_text_r7mJHw", "one_banner_column_Apqhhb", "one_banner_column_eD6ng8", "one_banner_column_qH4WfW", work, factory, team, "one_list_aH3cYr",
              "one_banner_column_PWJPUH", "one_banner_column_rVxKja", "one_product_compare_RdANTQ", "one_faq_AxCJek", ask, "slide_introduction_imgs_ebghG7"],
        off=[],
        flow=["product_list_nav_QWVpUW", "main", "sticky_tab_nav_os26", "one_grid_video_images_VzAijb", "one_custom_text_img_9rfBXF", "os26_highlights", "os26_more", spot, "one_grid_video_images_T8k4Vd",
              "product_specs_accordion_os26", "one_combination_blocks_os26", judge],
        popup_only=judge, zoom="",
        videos={spot: (films("fdmr7l_crhI", "F1ZJvoeANgk", "UxN-bVOpAKg"), "A patch test, the product tour and a long-time laser user's review. All three show the Cobra 10.")},
        titles={spot: "See Cobra put to the test."}, anchors={spot: "Reviews", "one_grid_video_images_VzAijb": "lasers"}, menu_from="lasers",
        trust=("one_combination_blocks_os26", "cobra"), specs="product_specs_accordion_os26", nav=NAV, plain=[], button=("Download Brochure", BROCHURE["cobra"]),
        reviews_later=True,  # no owners' reviews of its own yet: "What owners say" is left out (the user, 12-24: "隐藏"), the menu says "Videos". Take it out when they are there
        spec_table=[
            ("Laser source", [("Glass CO₂ tube", watts), ("Cooling", "Water"), ("Water chiller", "Required, sold separately"), ("Infrared module", "Optional, 3W or 5W")]),
            ("Performance", [("Engraving speed", "Up to 1,200 mm/s"), ("Acceleration", "2G"), ("Vector speed", "Up to 1,500 mm/s"), ("Resolution", "Up to 1,000 DPI"), ("Positioning accuracy", "±0.02 mm"), ("Smallest letter", "0.04 × 0.04 in (1 × 1 mm)"), ("Motors", "Hybrid stepper"), ("Focal lenses", "2 in and 2.5 in, magnetic holder")]),
            ("Workspace", [("Work area", "%s (%s)" % (bed, mm)), ("Bed travel", z), ("Pass-through", "1.77 in (45 mm)"), ("Max workpiece weight", load), ("Tables", "Honeycomb and blade table"), ("Scrap drawer", "Included")]),
            ("Control & software", [("Control panel", "GT5c touchscreen"), ("Software", "LightBurn / RDWorks"), ("Operating systems", "Windows / macOS"), ("Connectivity", "Wi-Fi / USB"), ("Memory", "1 GB"), ("Camera", "16 MP"), ("Autofocus", "Included"), ("Positioning", "Red dot")]),
            ("Machine & electrical", [("Machine size", "%s (%s)" % (size, sizemm)), ("Machine weight", weight), ("Voltage / frequency", "110V, 60 Hz"), ("Current", amps), ("Rated power draw", draw), ("Rotary port", "4-pin")] + ([("Shipping box", box)] if box else [])),
            ("Safety", [("Laser safety", "Class 1 machine"), ("Interlocks", "Lid, side panels and scrap door"), ("Heat alarm", "Included"), ("Status light", "On the front door")]),
            ("Air & exhaust", [("Air assist", "Smart Dual Air-Assist, built in"), ("Exhaust fan", "Optional")]),
        ],
        tiles=tiles("cobra", (BROCHURE["cobra"], "Download Brochure")),
        bullets=bullets(("%s glass tube" % watts, "engraves and cuts wood, acrylic and leather."), ("True speed 1,200 mm/s, 2G", "DSP path planning."),
                        ("Smart setup", "autofocus · 16 MP camera · red dot · auto air."), ("Work area", "%s bed · 1.77 in pass-through." % bed)),
    )


# ---------- Cobra Galvo (F30, M60) ----------
# From the team's workbook "Cobra+Galvo+产品资料.xlsx" (the user, 12-24). Not for sale yet, so no price, freight or ship date.
# Left out on purpose: ±0.01 mm (their own test over the whole field: 0.5 mm), the measured values marked "do not publish", 10,000 mm/s
# as a marking speed (it is the galvo maker's positioning speed), "emergency stop" (the sheet: not an industrial one),
# and marking the sides of a piece (the user, 12-24: "侧面打标暂不处理"; check-pdp.mjs watches the words).
# The machine's own pictures are its 3D renders (*-f30 / *-m60 follow the version picked); finished work and the workshop scenes with the
# machine (heavy, focus-button, both, bench) were drawn by ChatGPT from those renders, until there are photos.
GV = "os26-galvo-"
WARRANTY_OPEN = ["galvo"]  # no terms from the team yet: take it out when they are written below (scripts/check-pdp.mjs then asks for the page's "to be posted" lines to go too)
WARRANTY["galvo"] = ("Limited Warranty", "The terms for this machine will be listed here before it goes on sale.", "The terms for this machine will be listed before it goes on sale.")
GALVO = dict(
    specs_note="The numbers for both versions. Check your power outlet and ventilation with us before you order.",  # it stands on a bench: no doorway to measure
    family="galvo", grid=True, heading="What Cobra Galvo does for your shop.", text="Five things that matter when you mark metal for a living.", more_heading="More Cobra Galvo features.",
    cards=[
        dict(size="top", claim="Color on metal", title="Color on steel with the M60.", text="The M60 brings out gold, blue, violet and more on bare metal.",
             lead="The color comes from the metal itself, so there is no ink or coating to buy.",
             facts="60W MOPA laser (M60)|No ink, no coating|On certain metals", image_asset=GV + "color.webp", sections="", items=[
                 (GV + "color.webp", "How the color gets there", "The M60 lets you set how long and how often the laser pulses. The right mix turns the surface of the steel gold, blue or violet."),
                 ("icon:tested", "Try it on your metal first", "Color works on certain metals, such as stainless steel, and shifts with the alloy and the settings. Run a sample before a customer order.")]),
        dict(size="top", claim="360° tower", title="Swing it aside. Load big pieces.", text="The tower turns, so the plate is clear while you set up.",
             lead="Place large or heavy parts straight onto the plate, with nothing in the way.",
             facts="360° rotation|Clear plate for loading|Height buttons in front", image_asset=GV + "load-f30.webp", sections="", items=[
                 (GV + "load-f30.webp", "Nothing above the plate", "Set the piece down and line it up with both hands."),
                 (GV + "tower-f30.webp", "Turn it away, turn it back", "Swing the tower aside to load, then bring it back over the piece to mark.")]),
        dict(size="top", claim="Handheld marking", title="Too big to move? Bring the laser.", text="Use it by hand on pieces that won't fit under the tower.",
             lead="Vises, tool chests and machine frames get marked right where they stand.",
             facts="Handheld or on the tower|For large, heavy pieces|Goes where the piece is", image_asset=GV + "heavy.webp", sections="", items=[
                 (GV + "handheld-f30.webp", "The laser head lifts off the tower", "Take it by the handle. The base and the tower stay on the bench."),
                 (GV + "heavy.webp", "Mark it where it stands", "Put a logo or a serial number on equipment you can't lift onto a bench."),
                 ("icon:target", "Set up the area first", "By hand, the beam is open. Keep people back, and have everyone nearby wear laser goggles.")]),
        dict(size="top", claim="One-tap focus", title="Change pieces without a ruler.", text="Press one button and the laser finds its focus height.",
             lead="Go from a thin tag to a tall flask and keep the mark sharp.",
             facts="One button|No measuring by hand|Quick piece-to-piece changes", image_asset=GV + "focus-button.webp", sections="", items=[
                 (GV + "focus-button.webp", "Look for AF on the front panel", "Focus is set right there, not from the software."),
                 (GV + "heights.webp", "Thin tag, tall flask, same sharp mark", "Tap the button after each change of height and the focus is set.")]),
        dict(size="top", claim="F30 or M60", title="Pick the laser your work needs.", text="F30 for clean marks in one tone. M60 for more power and color.",
             lead="Same tower, same marking area, same controls. The laser is what changes.",
             facts="F30: 30W fiber|M60: 60W MOPA|Same 6.9 × 6.9 in marking area", image_asset=GV + "both.webp", sections="product_comparison_table_galvo", items=[
                 (GV + "both.webp", "Same build, different laser", "F30 on the left, M60 on the right. The red mark on the head tells them apart."),
                 (GV + "pair.webp", "One drawing, two lasers", "The F30 marks in shades of gray. The M60 can do that and add color on the right metal.")]),
        dict(title="Steel, brass, aluminum and more", group=MP, text="Made for metal, and it marks ceramic too.",
             lead="One machine for the metals your customers bring in.",
             facts="Bare and coated metal|Ceramic|Test your material first", image_asset=GV + "materials.webp", sections="", items=[
                 (GV + "materials.webp", "Each metal takes its own tone", "The same mark looks light on one metal and dark on another. Test a scrap of your material first."),
                 ("icon:layers", "Mostly wood, leather or acrylic?", "Look at our CO₂ machines instead. A fiber laser is made for metal.")]),
        dict(title="Small goods, ready to sell", group=MP, text="Pet tags, openers, metal cards, key fobs and nameplates.",
             lead="Low-cost blanks and quick marks make good add-ons for a shop or a market table.",
             facts="Pet tags and key fobs|Metal cards and nameplates|Logos and serial numbers", image_asset=GV + "sell.webp", sections="", items=[
                 (GV + "sell.webp", "One blank, many orders", "Change the name or the number in the software and mark the next one.")]),
        dict(title="Cups, rings and tubes", group=MP, text="Add a rotary and mark all the way around.",
             lead="The port for a rotary is on the machine. The rotary itself is optional.",
             facts="Rotary port included|Rotary sold separately|For round pieces", image_asset=GV + "round.webp", sections="", items=[
                 (GV + "round.webp", "A mark that goes all the way around", "The rotary turns the piece while the laser marks. Ask us which model fits before you order one.")]),
        dict(title="Design in LightBurn", group=EU, text="Or in BSL, on Windows or macOS.",
             lead="Bring your logo or draw it on screen, then send it to the laser.",
             facts="LightBurn|BSL|Windows and macOS", image_asset=GV + "software.webp", sections="", items=[
                 (GV + "software.webp", "From screen to steel", "Place the artwork, choose your settings and mark. It works with LightBurn and BSL.")]),
        dict(title="Serial numbers that count up", group=EU, text="LightBurn moves to the next number, piece after piece.",
             lead="Give every tag, tool or part its own number without typing each one.",
             facts="Serial numbers|QR codes|Names from a list", image_asset=GV + "serial.webp", sections="", items=[
                 (GV + "serial.webp", "Set the first number once", "LightBurn adds one with each piece, so the next one is ready to mark."),
                 ("icon:folder", "Got a spreadsheet?", "Save it as a CSV file and LightBurn fills in a name or a part number on each piece.")]),
        dict(title="Quick from mark to mark", group=EU, text="Mirrors steer the beam, so there's no heavy head to move.",
             lead="That is why a tray of tags goes fast.",
             facts="Mirror-steered beam|Up to 10,000 mm/s positioning|Good for batches", image_asset=GV + "batch.webp", sections="", items=[
                 (GV + "batch.webp", "Made for trays of small parts", "The mirrors are rated for positioning at up to 10,000 mm/s. Marking itself runs slower and depends on the metal and the depth."),
                 (GV + "optics.webp", "The part that does the work", "The mirrors sit right above this lens and aim the beam at the piece below.")]),
        dict(title="See it, then press the pedal", group=SR, text="A red light shows where the mark goes. Your foot starts it.",
             lead="Fewer spoiled blanks, and both hands free for the next piece.",
             facts="Red pointer light|Foot pedal start|Hands free", image_asset=GV + "aim.webp", sections="", items=[
                 (GV + "aim.webp", "Check the spot before you mark", "The red light traces the place on the piece. Move it until it sits right."),
                 ("icon:power", "Start with your foot", "Load, press the pedal, unload. Handy when the same part comes up again and again.")]),
        dict(title="Know the safety basics", group=SR, text="A Class 4 laser: goggles on, area clear, every time.",
             lead="A fiber laser is strong and its beam can't be seen. Plan your space before the first job.",
             facts="Class 4 laser|Stop button on the machine|Optional protective cover", image_asset=GV + "safety.webp", sections="", items=[
                 (GV + "safety.webp", "Goggles made for this laser", "Everyone in the room needs laser goggles rated for a 1064 nm fiber laser. Ordinary safety glasses don't stop it."),
                 (GV + "estop.webp", "The Stop button is in front", "It sits on the front panel, next to the power button."),
                 ("icon:box", "Add the cover for bench work", "The optional cover keeps hands out and helps block stray light."),
                 ("icon:air", "Clear the fumes", "Marking metal makes fine dust and fumes. Vent them outdoors with an exhaust fan (sold separately), or use a fume filter.")]),
        dict(title="No water to deal with", group=SR, text="Fans cool the laser. Nothing to fill, drain or keep from freezing.",
             lead="One less thing to buy and find room for.",
             facts="Air-cooled|No water chiller|Both versions", image_asset=GV + "cooling.webp", sections="", items=[
                 (GV + "cooling.webp", "Give the vents some space", "Keep them clear on every side. Room temperature: 50–104 °F (10–40 °C).")]),
        dict(title="Slim body, 6.9 in marking area", group=SS, text="One compact unit that leaves room on the bench.",
             lead="Laser, controls and tower come as one unit.",
             facts="6.9 × 6.9 in marking area|All-in-one body|Fits on a workbench", image_asset=GV + "bench-f30.webp", sections="", items=[
                 (GV + "field.webp", "How big a mark can be", "Up to 6.9 × 6.9 in (175 × 175 mm) at a time. Move the piece or the laser for the next area.")]),
        dict(title="Add what your shop needs", group=SS, text="Start with the machine. Add a rotary, a cover or a fan later.",
             lead="Buy what you need now. The rest can wait until the work asks for it.",
             facts="Rotary|Protective cover|Exhaust fan", image_asset=GV + "addons.webp", sections="", items=[
                 (GV + "ports.webp", "Each connection has its own port", "Power, computer, foot pedal, rotary and USB key."),
                 ("icon:plug", "Sold separately", "The rotary, the cover and the fan are optional. Ask us which ones fit your work before you order.")]),
    ],
    off=[], flow=["product_list_nav_os26", "main", "sticky_tab_nav_os26", "os26_banner", "os26_overview", "os26_highlights", "os26_more", "slide_introduction_imgs_os26t", "product_specs_accordion_os26", "one_combination_blocks_os26", "product_feature_faq_os26"],
    series=[("cobra-8-90w-co2-laser-engraver-cutter", "Cobra 8"), ("cobra-10-100w-co2-laser-engraver-cutter", "Cobra 10"), ("cobra-14-130w-co2-laser-engraver-cutter", "Cobra 14"), ("cobra-galvo-fiber-laser-marking-machine", "Cobra Galvo")],
    self_label="Cobra Galvo",
    # the Hydra's banner and overview, for this machine (the user, 12-24): pictures by ChatGPT, words set by 3d-models/cobra-galvo/promo/make.mjs
    wide={
        "os26_banner": dict(anchor="lasers", asset=GV + "banner-f30.webp", width=1800, height=900, asset_phone=GV + "banner-phone-f30.webp", width_phone=900, height_phone=1410, dark=False,
                            alt="Metal marking, made for your bench. Logos, serial numbers, and gifts on steel, brass, aluminum, and more. 30W fiber or 60W MOPA, 360° tower, handheld marking, one-tap focus, air-cooled, U.S.-based support."),
        "os26_overview": dict(asset=GV + "overview-f30.webp", width=1800, height=940, asset_phone=GV + "overview-phone-f30.webp", width_phone=900, height_phone=2262, dark=True,
                              alt="Cobra Galvo at a glance: color on steel with the M60, 360° tower, handheld marking, one-tap focus, red pointer light, foot pedal, LightBurn or BSL, 6.9 × 6.9 in marking area, round pieces with a rotary (sold separately), positioning at up to 10,000 mm/s (marking speed depends on the job), no water chiller."),
    },
    # the team's own film (Drive, "OneLaser-Cobra-Galvo-M60-1080p60"; the user 12-24: "做一个和 XRF Gen2 一样的模块"). It shows the M60, whichever version is
    # picked, so its words name the M60; the red beam is drawn, the real one can't be seen
    film=dict(film=CLIP + "c/o/v/8cd95f3f49244347b5156bebb45d53b0.mp4", film_small=CLIP + "c/o/v/d363c122cf25403d907a0373c27bcaeb.mp4", film_still=GV + "beam.webp", film_sound=True, film_title="From beam to mark.",
              film_text="See how the M60 turns light into a mark. Shown in red here, the real beam is invisible.",
              film_parts="MOPA laser | 60W, cooled by fans. No water chiller. | 5.6-11.2\nFiber cable | Carries the light up to the laser head. | 11.2-17.6\nMirrors and lens | Two mirrors aim the beam at your piece. | 17.6-24.6\nColor with the M60 | Gold, blue and more, on certain metals. | 24.6-33"),
    trust=("one_combination_blocks_os26", "galvo"), specs="product_specs_accordion_os26",
    nav=NAV,
    # until the machine has videos and reviews of its own owners, its page shows neither (the user, 12-24: "目前没有真实内容，先隐藏"): the video block below is
    # switched off, "What owners say" and the menu's "Reviews" are left out. Take this one line out and all three are back
    owners_later="slide_introduction_imgs_os26t",
    # the videos, as on the Hydra's and the XRF Gen2's page (the user, 12-24: "还有哪些不同，需要补上"): its own film first; nobody has filmed one in
    # a shop yet, so the rest are owners of other OneLaser machines, each card with its machine's name
    # the cards of the page before it had videos (their marks in known.json): only such a draft may come without them
    before_reel=("os26_more", ["b6538b55871f88ae", "7cf958fc744e5164", "2c5d850b2aeaa6f8", "37937486dcad2165"]),
    new_reel=("slide_introduction_imgs_os26t", "os26_more"), own_film="shopify://files/videos/os26-galvo-beam-film.mp4",
    own_cover="shopify://shop_images/OneLaser-Cobra-Galvo-film-cover.webp",  # the film opens on black
    videos={"slide_introduction_imgs_os26t": ([("film", "COBRA GALVO M60 · OFFICIAL FILM", "From beam to mark, step by step", "OneLaser", "")] + [("WD5has9K3IY", "HYDRA 9 · OWNER STORY", "A firefighter builds a laser business", "OneLaser", "")] + films("RxgWwJg5kAk"), "")},
    reels={"slide_introduction_imgs_os26t": ["INTERIORS", "MAPS", "YEARTRUTH"]},
    lines={"slide_introduction_imgs_os26t": "Start with the Cobra Galvo film, then meet owners of other OneLaser machines. Each card names the machine shown."},
    titles={"slide_introduction_imgs_os26t": "See OneLaser at work."}, anchors={"slide_introduction_imgs_os26t": "Reviews"}, menu_from="lasers",
    button=("Book A Free Call", "/pages/sales-consultation"),  # no brochure yet
    spec_table=[
        # the seven groups of the Hydra's list, in its order (the user, 12-24: "还是有很多不一样的地方，你仔细核对")
        ("Laser source", [
            ("Laser source", "30W fiber (F30) or 60W MOPA fiber (M60)"), ("Wavelength", "1064 nm"), ("Cooling", "Air-cooled, no water chiller")]),
        ("Performance", [
            ("Pulse frequency", "F30: 30–60 kHz · M60: 1–3,000 kHz"),  # the first line shows while the group is closed: not the galvo maker's 10,000 mm/s, which needs its note
            ("Color marking", "M60, on certain metals"), ("Positioning speed", "Up to 10,000 mm/s", "The galvo maker's rating. Marking speed depends on the material and the depth."), ("Pulse width", "F30: 80–120 ns · M60: 2–500 ns"), ("Power range", "1–100%")]),
        ("Workspace", [
            ("Marking area", "6.9 × 6.9 in (175 × 175 mm)"), ("Tower", "360° rotation"), ("Handheld marking", "Yes"), ("Engraving inside glass or crystal", "Not supported")]),
        ("Control & software", [
            ("Focus", "One-tap autofocus, button on the machine"), ("Start", "Foot pedal"), ("Positioning", "Red pointer light"),
            ("Software", "LightBurn, BSL"), ("Computer", "Windows, macOS"), ("After a power outage", "Start the job again")]),
        # x: a number the team still owes (the user, 12-24: "售价 你用 xxxx 代替 … 页面要完整 不要缺东西"). Written with owed(): the row is ticked, the live
        # theme never prints a ticked row, and check-soon.mjs stops the build when the machine goes on sale with one of them left
        ("Machine & electrical", [
            owed("Machine size", "xx × xx × xx in"), owed("Net weight", "xx lb"), owed("Power supply", "xxx V"), owed("Power consumption", "xxx W"),
            ("Ports", "Power, computer, foot pedal, rotary, USB key"), ("Room temperature", "50–104 °F (10–40 °C)")]),
        ("Optics & safety", [
            ("Laser safety", "Class 4", "Laser goggles required"), ("Galvo aperture", "10 mm"), ("Stop", "Stop button on the machine")]),
        ("Optional expansion", [
            ("Rotary", "Optional, sold separately"), ("Protective cover", "Optional, sold separately"), ("Exhaust fan", "Optional, sold separately")]),
    ],
    tiles=dict(tiles("galvo", ("#Specs", "See All Specs")), tcvx2='<p><a href="#Specs" title="See All Specs"><strong>See All Specs</strong></a></p>'),
    bullets=bullets(("30W fiber or 60W MOPA", "marks metal and ceramic."), ("Color on metal", "with the 60W M60."), ("360° tower", "plus handheld marking and one-tap focus."), ("Marking area", "6.9 × 6.9 in. Air-cooled, no chiller.")),
)


PAGES = {
    "product.xrf-model.json": speed_cover(new_covers(xrf(False)), "os26-xrf-cover-speed.webp"),
    "product.demo-host-detail.json": speed_cover(xrf(True), "os26-xrf-cover-speed-gen2.webp"),
    "product.vertigo-new-202610126.json": VERTIGO,
    "product.hydra-9-new.json": hydra1(9),
    "product.hydra-16-new.json": hydra1(16),
    "product.xt-model.json": None,  # left as it was (the user, 12-21: "XT 可以不要改了"); its bar of machines alone was changed by hand, 12-22: XRF Gen2 added
    "product.cobra8.json": cobra(8),
    "product.cobra-2.json": cobra(10),
    "product.cobra14.json": cobra(14),
    "product.cobra-galvo.json": GALVO,
}
