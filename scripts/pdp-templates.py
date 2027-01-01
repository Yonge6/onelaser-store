# -*- coding: utf-8 -*-
"""Short machine product pages: puts the highlight cards (section os26-pdp-highlights) into a product template.

  python3 scripts/pdp-templates.py <folder with the theme's current templates> <output folder>

Reads the team's templates as they are in the draft theme right now and writes the changed copies; nothing is written
by hand, so it can be run again on a newer copy. What it changes is listed in theme-patches/README.md.
Every section stays in the template. Sections named by a card open in a popup instead of showing on the page."""
import hashlib, importlib.util, io, json, os, re, sys

def _load_beside(name):
    """A file next to this one (its name has a dash, so no plain import)."""
    spec = importlib.util.spec_from_file_location(name.replace("-", "_"), os.path.join(os.path.dirname(os.path.abspath(__file__)), name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    sys.dont_write_bytecode = True
    spec.loader.exec_module(mod)
    return mod


FAQS = _load_beside("pdp-faq")  # the question lists of the pages that had none

HEAD = "/*\n * ------------------------------------------------------------\n * IMPORTANT: The contents of this file are auto-generated.\n *\n * This file may be updated by the Shopify admin theme editor\n * or related systems. Please exercise caution as any changes\n * made to this file may be overwritten.\n * ------------------------------------------------------------\n */\n"
# A picture is either a file of the shop or "@section:n", the nth picture (from 0) that section already shows.
HY = "shopify://shop_images/OneLaser-Hydra_Gen2-"
# Pictures with sentences or sizes to read in them, each the only picture of its popup: shown as wide as the popup, words
# under them ("wide", the user 12-21: "这个图 放大展示"). Every other popup picture takes two thirds of the width.
WORDED = ("dual-air-assist", "rf-lifespan", "workspace-sizes",
          # the other machines' (scripts/pdp-plans.py)
          "SmartWorkflowSeeFullBed", "xrf-full-bed", "SmartWorkflowControlMachine", "SmartWorkflowPrintCut", "RFLongerLifespan", "RFFasterResponse", "ReliabilitySafetyRunCleaner",
          "vertical-comparison", "rf-speed-comparison", "footprint-checkout", "DSP_5f57c37d", "5f8093a7", "654d3e67")

# The selling points of Hydra Gen2 and how much each one matters (P0 = big card, P1 = card, the rest = button) come from
# the team's workbook "[Hydra+G2] 卖点参数发布汇总"; slogan lines are the official ones, word for word, and shown once.
# The fiber kit (two of the P0 points) is not in the store yet, and the team had switched its texts off. True shows it as
# an optional kit "ask us about availability"; False takes every word about it off the four pages again.
# The user (12-17): the kit is not for sale yet, so it is off.
FIBER = False
SPEED, RF, SOURCES, DETAIL = "one_tab_feature_CVRTer", "one_tab_feature_TD6JhT", "one_tab_feature_Hgg9YY", "one_banner_column_wbjLae"
FLOW, GROW, SAFE = "product_tech_features_9KBhhB", "product_tech_features_bhwMCk", "product_tech_features_MekfAz"
GUARANTEE = "one_combination_blocks_JLgdhA"
VIDEO = "https://www.1laser.com/cdn/shop/videos/c/vp/"
# What a card's popup says when it is not a whole section of the team's: one group of features, one line each, "picture |
# title | text" (setting "items" of the section). The user (12-20): "让每个模块讲一组功能，点开弹窗尽量不要重复，你可以补内容". Before,
# three team sections (why RF, smart workflow, reliability) were opened by three cards each. Now every feature is told in one
# popup only; those sections are switched off, and what they say is here, in the workbook's facts. Not carried over: "Smart
# Air Assist, optional accessory" (Hydra Gen2's dual air is built in; the line came from the XRF page).
# A picture is a file of the shop or, "os26-...", of the theme; {n} is the machine's number.
RUN_RF = HY + "hydra-gen2-faster-response-v3.webp"
BOTH = ("icon:lasers", "Both lasers, one job", "On the Hybrid, RF engraves and the glass tube cuts in the same job. LightBurn and MakerBoost switch between them for you. The switching is our own patented design.")
PAIR = dict(size="top", claim="Pro or Hybrid", title="Pick the lasers your work needs.", text="Pro engraves and cuts with one 70W RF tube. Hybrid pairs 38W RF with a glass CO₂ tube for thick cuts.",
            lead="Same Hydra platform either way: the difference is the laser setup and how it is cooled.",
            facts="Pro: one 70W RF tube, air-cooled|Hybrid: 38W RF + glass CO₂ tube|Hybrid's glass tube is water-cooled",
            proof="RF vs glass tube cut tests", proof_by="Wrico Goods", proof_video="ZQ_VhgOepXE",
            image_asset="os26-hydra-tile-hybrid.webp", sections="product_comparison_table_pLLd6f," + SOURCES, items=[BOTH])
# The page, re-planned with Gemini's independent plan and approved by the user (12-17): the five core points by the
# workbook (P0, then the strongest P1 for US buyers, the fiber kit off until it is for sale); every popup answers first
# (lead + facts); feature cards in one format, no plain buttons; "what you can make" takes the materials showcase and the
# product ideas into its popup; test videos and owner stories share one block (tabs, src/shopify/pdp.js); the "next step"
# cards are switched off (each of them is elsewhere on the page).
# The videos (the user, 12-20: "看下是否是最适合的，如果不是请替换或者淘汰"), looked up on YouTube that day: no outside test of a Gen2
# exists yet, so the tests are first-generation ones and every card says which machine it shows. Out: a panel tutorial with
# the first generation's screen, a phone clip with no text, a Gen1 feature tour, and a sign video whose description sells
# another brand. A Hydra 7 has one RF tube, so its page has no glass-tube cutting test but a Hydra 7 at work.
# (YouTube id, tag, title, channel, picture type); the picture is OneLaser-Hydra_Gen2-hydra-video-<id> in the shop's files.
REVIEW = ("y0YUu-4rx7A", "HYDRA 9 GEN1 · FULL REVIEW", "Should you get an industrial-size laser?", "Make or Break Shop", "webp")
ENGRAVE = ("g6Dcglv9sxE", "HYDRA 9 GEN1 · ENGRAVING TEST", "RF vs. glass tube: which engraves better?", "Wrico Goods", "jpg")
# ENGRAVE and CUTS are two films with one and the same cover but for a word: a page shows one of them (the user, 12-23: "重复")
CUTS = ("ZQ_VhgOepXE", "HYDRA 9 GEN1 · CUT TEST", "RF vs. glass tube: which cuts better?", "Wrico Goods", "webp")
DOOR = ("PLChFiyF-hs", "HYDRA 9 GEN1 · DELIVERY", "Will a Hydra 9 fit through a door?", "Wrico Goods", "jpg")
TUMBLERS = ("sk-OcNSGa1o", "HYDRA 7 · TUMBLERS", "A small tumbler run on the Hydra 7", "Woodwork by Allan", "jpg")
INTERIORS = ("vf5KO_kGgmU", "HYDRA 16 GEN2 · OWNER STORY", "A custom car interior shop's Hydra 16", "OneLaser", "webp")
POTTERY = ("Fqtlsk_NsKM", "HYDRA 13 · OWNER STORY", "A pottery owner on her Hydra 13", "OneLaser", "webp")
MAPS = ("HdP62cQVzs0", "HYDRA 16 GEN1 · OWNER STORY", "The machine behind his best-selling maps", "OneLaser", "webp")
SIXMONTHS = ("xTiWwD_oB3U", "HYDRA 7 · OWNER REVIEW", "Six months with a Hydra 7", "The Bandit Laser Co.", "jpg")
# More of them (the user, 12-21: "视频 多加一些", and seven named by link that come first): six in each tab. Checked that day: the
# machine each shows, that it may be embedded, and what it is about. Left out: an add-on air compressor, aligning "without
# the camera", a print-and-cut with another brand's printer.
YEARTRUTH = ("HhpgAgg2ZCs", "HYDRA 9 · OWNER STORY", "The truth after a year with a Hydra 9", "OneLaser", "jpg")
YEAR = ("mUyYcwdeC1g", "HYDRA 9 · OWNER REVIEW", "One year in with a Hydra 9", "Ash & Ember Woodshop", "jpg")
SETUP = ("sJx0-QZcXWo", "HYDRA 9 GEN1 · SETUP", "From crate to first cut: the full setup", "Rise N Grind Workshop", "jpg")
HATS = ("0gGxQMZZhOs", "HYDRA 9 GEN1 · PROJECT", "How to make leather patch hats", "Wrico Goods", "jpg")
FIRSTJOB = ("uB9iavKPw44", "HYDRA 13 · FIRST JOB", "Connect to LightBurn and run a first project", "Bearded Builds Co", "jpg")
KEYCHAINS = ("WyuNoxZncy0", "HYDRA 7 · BATCH WORK", "Leatherette keychains, a batch at a time", "Woodwork by Allan", "jpg")
LONGBOARD = ("3YeqH4hEQeY", "HYDRA 7 · PASS-THROUGH", "A long board through the front opening", "Woodwork by Allan", "jpg")
TESTS, STORIES = "slide_introduction_imgs_6zAiXQ", "slide_introduction_imgs_mig8DG"


def beam_film(n):
    """The team's own film (Drive, "OneLaser-Hydra-13-Gen2-V5-1080p60"; the user, 12-25: on every Hydra Gen2 page, "像 XRF Gen2 一样展示"). It shows
    the Hydra 13, so the other sizes' pages say so and name their own bed. Told in five parts: the full bed is what a Hydra is bought for.
    V5 cuts the pieces out (V4 only engraved them): no word about glass, which a CO2 laser does not cut."""
    bed = {7: "27.6 × 19.7 in", 9: "35.4 × 23.6 in", 16: "63 × 39.4 in"}
    return dict(film="https://www.1laser.com/cdn/shop/videos/c/o/v/bbccad08314444b1843ca058605c63f0.mp4", film_small="https://www.1laser.com/cdn/shop/videos/c/o/v/beeeac0f0aed4b0da6d66bac060ebcc4.mp4",
                film_still="os26-hydra-beam.webp", film_sound=True, film_title="From beam to full bed.",
                film_text="See how the Hydra 13 Gen2 engraves and cuts nine pieces in one run." if n == 13 else "Shown on the Hydra 13 Gen2. The Hydra %d has a %s bed." % (n, bed[n]),
                film_parts="RF metal tube | Cooled by air. Rated for 20,000–30,000 hours. | 5.8-10.9\nBeam path | Mirrors guide it across the whole bed. | 10.9-18.5\n"
                           "Laser head | Soft air to engrave, strong air to cut. | 18.5-24.1\nEngrave and cut | Fine detail first, then the outline. | 24.1-32.7\n"
                           "Full bed | Load a batch and run it in one job. | 32.7-47.1")


def hydra(n):
    seven = n == 7
    load = "44 lb (20 kg)" if seven else "65 lb (30 kg)"
    pair = PAIR if not seven else dict(PAIR, claim="70W RF Pro", title="Engrave and cut with one laser.", text="One air-cooled 70W RF tube does both. No second machine to buy, no chiller to look after.",
        lead="Hydra 7 Gen2 runs the Pro setup: one air-cooled 70W RF tube for both engraving and cutting.",
        facts="70W RF tube|Air-cooled, no chiller|Engraves and cuts", image_asset="os26-hydra-tile-rfpro.webp",
        proof="“Handles everything I throw at it, no hiccups.”", proof_by="Chris J., Hydra 9 (Gen1) owner", proof_video="", sections="",
        items=[(RUN_RF, "One laser for the whole job", "The 70W RF tube engraves fine shading and relief, then cuts the piece out. There is no second laser to set up and no water to manage.")])
    return dict(
    faq=FAQS.hydra2(n), film=beam_film(n),
    # plain words for American shop owners, not another slogan (the user, 12-20: "文案优化下，要符合美国人习惯"; Gemini's
    # copy review): the banner and the picture above already carry the slogans, and "two lasers" is not true of the Pro
    heading="Why shops pick Hydra Gen2.",
    text="Five things that matter when orders start stacking up.",
    grid=True, more_heading="More Hydra features.", own_specs=n, number=str(n),
    videos={TESTS: ([REVIEW, SETUP, TUMBLERS, KEYCHAINS, LONGBOARD, ENGRAVE] if seven else [REVIEW, SETUP, CUTS, FIRSTJOB, HATS, DOOR if n == 9 else KEYCHAINS],
                    "Hands-on reviews and side-by-side tests. Each card names the machine in the video."),
            STORIES: ([YEARTRUTH, *([POTTERY, INTERIORS, MAPS] if n == 13 else [INTERIORS, MAPS, POTTERY]), YEAR, SIXMONTHS],
                      "From custom car interiors to pottery tools and maps: see how owners put Hydra to work.")},
    cards=[
        dict(size="top", claim="2,000 mm/s · 4G", title="Get more orders out the door.", text="Engrave at 2,000 mm/s with the detail still sharp, job after job.",
             lead="Closed-loop AC servo motors verify every move, so you can run at full speed without losing detail or skipping steps.",
             facts="2,000 mm/s engraving|4G acceleration|Closed-loop servo control",
             proof="Independent review", proof_by="Make or Break Shop", proof_video="y0YUu-4rx7A",
             image=HY + "speed-motion-hydra-wood-v3.webp", worded=True, video=VIDEO + "e0947b02d4c04f8ba8c864c626a90925/e0947b02d4c04f8ba8c864c626a90925.HD-1080p-7.2Mbps-65820255.mp4", sections=SPEED),
        pair,
        dict(size="top", claim="Auto air assist", title="Clean edges, no knob to turn.", text="Soft air when you engrave, strong air when you cut. Hydra switches for you.",
             lead="Gentle air keeps engraving clean; strong air speeds up cuts and keeps them safe. Hydra adjusts airflow for you.",
             facts="Switches automatically|Low air for engraving|High air for cutting",
             proof="“The airflow control … no more annoying burn marks.”", proof_by="Emily R., Hydra 16 (Gen1) owner",
             # the team's film (Drive, "OneLaser-Smart-Dual-Air-Assist-1080p-EN"; the user, 12-27: "看怎么放最合适"): whole and with sound in the
             # popup; the tile plays three moments of it without its English words (soft air, the switch, the jet through the wood)
             image_asset="os26-hydra-tile-dual-air.webp", video="https://www.1laser.com/cdn/shop/videos/c/o/v/49b23f4fffcf4395bf8fcdfe11671319.mp4",
             film="https://www.1laser.com/cdn/shop/videos/c/o/v/e6ccaa71ef8a49f7a687b2e1f785b3d9.mp4", film_small="https://www.1laser.com/cdn/shop/videos/c/o/v/ce6c09882b204bdeb715a2d77367c8a1.mp4",
             film_still="os26-hydra-dual-air.webp", film_sound=True, sections="", items=[
                 ("film", "Built in, not an add-on", "Low air keeps corners and fine engraving clean. High air clears the cut, for faster and safer cutting. The switch follows the job your software sends, so there is nothing to tune by hand.")]),
        dict(size="top", claim="20,000–30,000 hrs", title="Years of work from the RF tube.", text="Rated for 20,000–30,000 hours, with no chiller for the RF tube. Less downtime for you.",
             lead="A sealed RF tube outlasts a glass tube by years and needs no water cooling.",
             facts="Rated 20,000–30,000 hours|No chiller for the RF tube|Sealed, low maintenance",
             proof="“I like having the RF tube … not having any water cooling.”", proof_by="David F, OneLaser XRF owner, on Trustpilot",
             image_asset="os26-hydra-tile-tube.webp", sections="", items=[
                 (HY + "hydra-gen2-rf-lifespan-v2.webp", "Fewer tubes to buy", "The RF source lasts several times as long as a glass tube and loses power more slowly. That means fewer replacements to buy and fewer days waiting on one."),
                 ("icon:no-water", "No water to maintain", "Air cooling means no leaks, no condensation, and nothing to freeze in a cold shop." + ("" if seven else " On the Hybrid, the glass tube still needs its chiller."))]),
        dict(size="top", claim="0.07 mm · 2,000 DPI", title="Detail your customers can see.", text="Fine hair, soft shading and tiny text all come out crisp.",
             lead="The RF beam focuses to a 0.07 mm spot—fine enough for photos, smooth gradients, and tiny text.",
             facts="0.07 mm spot|Up to 2,000 DPI|≤ 0.01 mm repeat accuracy",
             proof="“The level of detail the Hydra 9 can get with the RF tube is INSANE …”", proof_by="Marcus Lane, Hydra 9 (Gen1) owner",
             image_asset="os26-hydra-tile-detail.webp", sections="", items=[
                 (HY + "rf-cleaner-detail-v2.webp", "Small text stays readable", "The RF beam is tighter and rounder than a glass tube's, so edges come out crisp. Letters can be as small as 1 mm (0.04 in)."),
                 (HY + "hydra-rf-precision-detail-v2.webp", "Photos keep their shading", "Power follows the grayscale evenly, so fur, faces and skies keep their tones. The 70W RF holds an even depth for 3D relief.")]),
# The tabs (the user, 12-21: "分类和文案 你再仔细考虑下"; Gemini's copy review): short names of one kind, by what a buyer
        # compares, in the order of the cards. "More Sizes" is the team's card, kept with its own title and words.
        dict(title="See what you could sell", group="Materials and projects", text="Materials, finished pieces and product ideas, with price and margin estimates.",
             lead="See what you can make from each material, plus product ideas with sample price and margin estimates.",
             facts="Wood, acrylic, leather, glass & more|Product ideas by category|A sample price for every idea",
             image="@one_material_showcase_tabs_9DHTic:0", sections="one_material_showcase_tabs_9DHTic,product_opportunities_KPpEnW"),
        dict(title="Take on thicker material", group="Materials and projects", text="Slow the pulse and it cuts up to 1.85× deeper than a glass tube of the same wattage.",
             lead="One RF laser does both jobs. You set how fast it pulses to match the work.",
             facts="Up to 1.85× deeper than glass|Fine detail at full speed|One laser for both jobs",
             image_asset="os26-hydra-cut.webp", sections="", items=[
                 ("os26-hydra-cut.webp", "Slow pulses cut deeper", "Each slow pulse carries more energy, so RF cuts up to 1.85× deeper than a glass tube of the same wattage."),
                 ("os26-hydra-fine.webp", "Fast pulses keep detail fine", "Quick, small pulses hold fine lines and smooth shading, even at high engraving speed.")]),
        dict(title="Say yes to big, long, thick jobs", group="Materials and projects", text="Boards longer than the bed feed straight through. For thick pieces, the bed drops 8.9 in.",
             lead="Too long, too thick or too heavy for a small laser? Bring it to this one.",
             facts="Longer than the bed|8.9 in bed travel|Holds up to %s" % load,
             image=HY + "hydra-gen2-pass-through-v2.webp", sections="", items=[
                 (HY + "hydra-gen2-pass-through-v2.webp", "Longer than the bed? Feed it through", "Doors at the front and back let long boards run straight through the machine, section by section. The opening is 0.8 in (20 mm) high."),
                 (HY + "hydra-gen2-height-clearance-v2.webp", "Lower the bed for thick pieces", "The bed travels 8.9 in (225 mm), so a thick slab or a finished box fits as easily as thin sheet."),
                 ("os26-hydra-rotary.webp", "Cups and bottles", "Plug a 4-pin rotary into the port to engrave tumblers, cups and bottles. The rotary is optional and sold separately."),
                 ("icon:weight", "A bed for heavy stock", "The work bed holds up to %s." % load)]),
        dict(title="Run jobs from the touchscreen", group="Ease of use", text="Preview, adjust and press start on a 5 in screen, with real keys beside it. No computer needed.",
             lead="Walk up, tap start, and the job runs. Your computer stays free for the next design.",
             facts="5 in touchscreen + real keys|Preview files on the screen|No computer needed",
             image=HY + "hydra-gen2-gt5-control-v2.webp", sections="", items=[
                 (HY + "hydra-gen2-gt5-control-v2.webp", "The whole job on one screen", "On the GT5 panel you see the file before you run it, change any setting, start the job and check faults. Real keys sit beside the 5 in screen."),
                 ("icon:folder", "Room for your files", "The panel has 1 GB of memory, about half of it for your files."),
                 ("icon:wifi", "Three ways to send a job", "Wi-Fi when you want no cables, Ethernet for a steady shop connection, USB for a quick transfer.")]),
        dict(title="Smart setup, less wasted stock", group="Ease of use", text="See your design on the real material. Autofocus sets the height, and a red dot marks the start.",
             lead="Less measuring and fewer ruined pieces: see it, let it focus, check the dot, press start.",
             facts="HD camera in the lid|Automatic focus|Red-dot positioning",
             image=HY + "hydra-gen2-autofocus-red-dot-v2.webp", sections="", items=[
                 ("os26-hydra-camera.webp", "See the bed on your screen", "The camera shows the material where it lies, so you can drop a design onto a scrap or an odd shape and land within millimeters."),
                 (HY + "hydra-gen2-autofocus-red-dot-v2.webp", "Focus sets itself", "The bed moves to the right distance on its own, with no gauge to fiddle with. Then the red dot shows where the laser will start.")]),
        dict(title="Keep the software you know", group="Ease of use", text="LightBurn, MakerBoost AI or RDWorks, on Windows and macOS.",
             lead="Keep the software you know, or let MakerBoost AI suggest the settings.",
             facts="LightBurn and RDWorks|MakerBoost AI|Windows and macOS",
             image="@product_feature_image_hJGBQa:1", sections="", items=[
                 ("OneLaser_XRFGen2_Product_Image_SoftwareCompatibility_EN_v3.webp", "Open the files you have", "Design in CorelDRAW, Photoshop, AutoCAD or Inkscape. Hydra takes AI, PDF, DXF, SVG, JPG, PNG and more."),
                 ("OneLaser_XRFGen2_Product_Image_SoftwareMakerboost_EN_v3.webp", "MakerBoost AI gets you started", "It recognizes your Hydra, suggests settings for the laser, material and thickness, and reads registration marks for repeat jobs.")]),
        dict(title="Open it and the laser stops", group="Safety and reliability", text="A Class 1 enclosure with interlocks on the lid and side panels, so you can work right beside it.",
             lead="The beam stays inside: the laser won't fire while the lid or a side panel is open.",
             facts="FDA Class 1|Lid and side interlocks|Sealed electronics",
             image_asset="os26-hydra-interlocks.webp", sections="", items=[
                 ("os26-hydra-interlocks.webp", "Open a cover and it won't fire", "Interlocks on the lid and the side panels hold the laser off until everything is closed. The enclosure is an FDA Class 1 design."),
                 ("icon:chip", "Smoke stays off the electronics", "The electronics sit in their own closed compartment, away from smoke and dust. That means less cleaning and a longer life."),
                 ("icon:light", "Status you can see", "An LED light shows the machine's status without walking over to the panel.")]),
        dict(title="Early warning, fewer surprises", group="Safety and reliability", text="Sensors watch the lens, the rail and the air, so you hear about trouble early.",
             lead="Built-in sensors watch the parts that cost money, and the air you breathe.",
             facts="Live lens temperature|Laser stops on overheating|PM2.5 air monitor",
             image_asset="os26-hydra-lens.webp", sections="", items=[
                 ("os26-hydra-lens.webp", "It looks after the lens", "A sensor reads the lens temperature while you work and warns you about heat or dirt before the lens burns."),
                 ("os26-hydra-rail.webp", "Too hot? The laser stops", "If it gets too hot under the rail, an alarm sounds and the laser shuts off."),
                 ("icon:power", "Power outage? Pick up where you stopped", "When the power comes back, Hydra finishes the job it was on, so the piece isn't scrap."),
                 ("icon:air", "It checks the air too", "A built-in PM2.5 monitor keeps track of fine smoke particles in the room.")]),
        dict(title="Steady quality on long runs", group="Safety and reliability", text="No mirrors to align and a frame tuned against vibration, so big orders stay consistent.",
             lead="Fixed optics and a stiff, vibration-tuned frame keep quality the same on long, fast runs.",
             facts="No mirror alignment|Vibration-tuned frame|Fatigue and stress tested",
             image_asset="os26-hydra-frame.webp", sections="", items=[
                 ("os26-hydra-frame.webp", "Tuned to run smooth", "The frame and motion parts are tuned to cut noise, vibration and resonance, so the last piece of a long run looks like the first."),
                 ("icon:target", "No mirrors to align", "The optics are fixed in place, so alignment isn't on your to-do list before a job."),
                 ("icon:tested", "Tested harder than daily work", "The design went through long fatigue runs and stress tests. The wiring has fewer points that can fail, and faults are quicker to track down.")]),
        dict(title="More Sizes · More Possibilities", group="Size and setup", text="Start small or go big. Four beds, from 27.6 × 19.7 in up to 63 × 39.4 in.",
             lead="Choose the size that fits your business and scale with confidence.",
             facts="27.6 × 19.7 in to 63 × 39.4 in|Small batches to large formats|One platform in every size",
             image=HY + "hydra-gen2-workspace-sizes-v2.webp", sections="", items=[
                 (HY + "hydra-gen2-workspace-sizes-v2.webp", "From 27.6 × 19.7 in up to 63 × 39.4 in", "The Hydra Gen2 Series offers a full range of working-area options—from 27.6 × 19.7 in up to 63 × 39.4 in—supporting everything from fine-detail engraving and small-batch production to large-format industrial workflows."),
                 ("icon:ruler", "All four beds in inches", "Hydra 7: 27.6 × 19.7 in. Hydra 9: 35.4 × 23.6 in. Hydra 13: 51.2 × 35.4 in. Hydra 16: 63 × 39.4 in.")]),
        dict(title="Fits through most shop doors", group="Size and setup", text="It comes apart in three sections, goes in, and goes back together. A built-in gauge helps you level it.",
             lead="Getting a machine this size into the shop is part of the plan.",
             facts="Three-section body|Built-in level|Fan, duct and air pump included",
             image_asset="os26-hydra-{n}-three-parts.webp", sections="", items=[
                 ("os26-hydra-{n}-three-parts.webp", "Comes apart to get inside", "The top and middle together stand 31.9 in (810 mm) tall and the base 11.2 in (285 mm), so it fits through most standard doorways."),
                 ("icon:level", "Level before the first job", "A bullseye gauge shows when the machine sits level. A level bed keeps the work even from corner to corner."),
                 ("icon:box", "What comes in the crate", "Exhaust fan and duct, air pump, tool kit, lens tool, and network, USB and power cables.")]),
    ],
    after="one_grid_video_images_6dgjaC",
    # the team's "all features" picture: always on the page, right under the cards
    overview="one_grid_video_images_VMXcfX",
    # owner stories right under the test videos: one block, two tabs (src/shopify/pdp.js); the page menu's "Reviews"
    # goes to that block
    move=[("slide_introduction_imgs_mig8DG", "slide_introduction_imgs_6zAiXQ")],
    anchors={"slide_introduction_imgs_6zAiXQ": "Reviews", "slide_introduction_imgs_mig8DG": "Owner-stories"},
    # the next-step cards, and the team's sections whose features the cards' own popups now tell, each once
    off=["feature_card_product_imYk7d", RF, DETAIL, FLOW, GROW, SAFE, "product_feature_image_hJGBQa",
         "one_grid_video_images_rypbe6",  # this banner's words sell the fiber kit, which is not for sale yet
         "one_grid_video_images_prA8hE"]  # the product ideas right below it, once more in small print
        # Pro only: no Hybrid to set up, and the Pro vs. Hybrid table has nothing to compare here
        + (["product_comparison_table_pLLd6f", SOURCES] if seven else []),
    nav=[("Highlights", "Highlights"), ("Features", "More-features"), ("Reviews", "Reviews"), ("Specs", "Specs"), ("Support", "FAQS")],  # in the order of the page
    texts=[
        (GROW, "1 Hydra. 2 Technologies. ∞ Possibilities", "1 Hydra. 3 Technologies. ∞ Possibilities"),
        (GROW, "within a single workflow on LightBurn and MakerBoost.\"", "within a single workflow on LightBurn and MakerBoost. Or choose the 70W RF tube and add the optional Q-Switch Fiber module for metal. The 38W Hybrid does not take the fiber module.\""),
        (GROW, "metal engraving and marking on compatible Hydra Gen2 configurations.</p>", "metal engraving and marking on compatible Hydra Gen2 configurations. The beam travels with the gantry, so the work is not held to the usual 300 × 300 mm (12 × 12 in) field of a galvo marker. Ask our team about availability.</p>"),
    ],
    fiber_block=(GROW, "video_content_NGzr9y"),
    # the guarantee cards (the user, 12-17: shorter, more in a popup): one line each on the page; "Details" opens the
    # official refund policy, warranty page or support panel (src/shopify/pdp.js). The full wording stays in theme-patches/before.
    short=[(GUARANTEE, "Take a full 30 days to get to know your Hydra. If it's not the right fit for you, just reach out — we'll help you send it back, no hard feelings, no hassle. We'd rather you find the perfect machine than keep one that isn't. (Refunds are issued in full, less a 3% payment processing fee and round-trip shipping costs.)", "30 days from delivery. Non-defect: 25% restocking fee, no shipping refund. Leased or financed: no refunds."),
           (GUARANTEE, "Take a full 30 days to get to know your Hydra. Not the right fit? We'll help you send it back.", "30 days from delivery. Non-defect: 25% restocking fee, no shipping refund. Leased or financed: no refunds."),
           (GUARANTEE, "Mechanical parts: 3 years. Electrical components: 2 years. Optical components and power-source-related parts: 1 year. Applies to new machines purchased directly from OneLaser’s official website, starting from the date of order fulfillment. See the Warranty Policy for coverage and exclusions.", "Mechanical parts: 3 years. Electrical: 2 years. Optics and laser source: 1 year."),
           (GUARANTEE, "Mechanical parts: 3 years. Electrical components: 2 years. Optical components and power-source-related parts: 1 year.", "Mechanical parts: 3 years. Electrical: 2 years. Optics and laser source: 1 year."),
           (GUARANTEE, "When you call OneLaser, you talk to a U.S.-based engineer with more than five years of laser-industry experience on average—people who've built, tuned and repaired these machines, not script readers. That experience means faster answers, first-call solutions and real support. You're not just buying a machine; you're buying the team behind it.", "Talk to U.S.-based engineers who have built, tuned and repaired these machines.")],
)
# the older Hydra 16 page showed a Hydra 9 in its feature list; the same angle, the right machine, is hydra-16-gen1-features.jpg

HERE = os.path.dirname(os.path.abspath(__file__))
PAGES = {
    "product.hydra-7-gen2-new20261012.json": hydra(7),
    "product.hydra-9-gen2-new202610.json": hydra(9),
    "product.hydra-13-gen2-new-202610.json": hydra(13),
    "product.hydra-16-gen2-new-202610.json": hydra(16),
}

# every other machine, after the Hydra Gen2 page (scripts/pdp-plans.py)
_spec = importlib.util.spec_from_file_location("plans", HERE + "/pdp-plans.py")
PLANS = importlib.util.module_from_spec(_spec)
sys.dont_write_bytecode = True
_spec.loader.exec_module(PLANS)
PAGES.update(PLANS.PAGES)
for _name, _n in (("product.cobra8.json", 8), ("product.cobra-2.json", 10), ("product.cobra14.json", 14)):
    _plan = PAGES[_name]
    _plan["faq"] = FAQS.cobra(_n)
    _plan["flow"].insert(_plan["flow"].index(_plan["trust"][0]) + 1, FAQS.KEY)
PAGES["product.cobra-galvo.json"]["faq"] = FAQS.GALVO

PLAIN = lambda v: re.sub(r"[^A-Za-z0-9_]", "", v)
NAV = [("Highlights", "Highlights"), ("Materials", "Materials"), ("Specs", "Specs"), ("Reviews", "Reviews"), ("Support", "FAQS")]


def load(path):
    return json.loads(re.sub(r"^\s*/\*.*?\*/", "", io.open(path, encoding="utf-8").read(), flags=re.S))


def picture(sections, ref):
    if not ref.startswith("@"):
        return ref
    key, n = ref[1:].split(":")
    found = re.findall(r'shopify://shop_images/[^"]+', json.dumps(sections[key], ensure_ascii=False))
    return list(dict.fromkeys(found))[int(n)]


def inches(mm, digits):
    v = float(mm.replace(",", "")) / 25.4
    return ("%.*f" % (digits, v)).rstrip("0").rstrip(".")


def us_units(sections):
    """Sizes and weights in inches and pounds first, the metric figure after it. Spot size and accuracy stay in mm."""
    for s in sections.values():
        for block in s.get("blocks", {}).values():
            v = block.get("settings", {})
            if s["type"] == "Product-specs-accordion" and block["type"] == "row":
                label, value = v.get("label", ""), v.get("value", "")
                if label == "Autofocus diameter" or label == "Manual-focus diameter":
                    if value.endswith("mm") and v.get("value_note", "").endswith("in"):
                        v["value"], v["value_note"] = v["value_note"], value
                    continue
                m = re.match(r"^([\d,]+(?:\.\d+)?(?: × [\d,]+)*) mm( · .*)?$", value)
                if m and (label.startswith("Hydra") or re.search("size|travel|opening", label)):
                    digits = 1 if "size" in label else 2
                    v["value"] = "%s in (%s mm)%s" % (" × ".join(inches(x, digits) for x in m.group(1).split(" × ")), m.group(1), m.group(2) or "")
            if s["type"] == "Specs":
                for k, x in v.items():
                    if isinstance(x, str) and re.search("weight", v.get("label", ""), re.I) and "lb" not in x:
                        v[k] = re.sub(r"(\d+) ?kg", lambda m: "{:,} lb ({} kg)".format(round(int(m.group(1)) * 2.20462), m.group(1)), x)


# A figure the team's list (or its workbook) gives in one system only, with the other one beside it: the published metric figure where there is one
# (user manuals, /blogs/knowledge), worked out otherwise, a shipping box to the nearest 10 mm as Cobra's sizes are.
UNIT_PAIRS = {
    "59.05 × 45.07 × 40.74 in": "59.1 × 45.1 × 40.7 in (1,500 × 1,145 × 1,035 mm)",
    "86.61 × 60.82 × 40.74 in": "86.6 × 60.8 × 40.7 in (2,200 × 1,545 × 1,035 mm)",
    "5.91 in across": "5.91 in (150 mm) across",
    "7.87 in across": "7.87 in (200 mm) across",
    "8.5 in with optional Riser Base": "8.5 in (216 mm) with optional Riser Base",
    "Optional · up to 8.5 in work height": "Optional · up to 8.5 in (216 mm) work height",
    "127 lb": "127 lb (58 kg)",
    "141.1 lb (64 kg)": "141 lb (64 kg)",
    "46.9 × 32.3 × 16.9 in · 172 lb": "46.9 × 32.3 × 16.9 in (1,190 × 820 × 430 mm) · 172 lb (78 kg)",
    "71 × 48 × 45 in · 805 lb": "71 × 48 × 45 in (1,800 × 1,220 × 1,140 mm) · 805 lb (365 kg)",
    "76 × 59 × 45 in · 1,168 lb": "76 × 59 × 45 in (1,930 × 1,500 × 1,140 mm) · 1,168 lb (530 kg)",
    "25.6 × 13.7 in (650 × 350 mm)": "25.6 × 13.8 in (650 × 350 mm)",  # 350 mm is 13.78 in, as the page's own text and the manual say
    "27.56 × 19.69 in (700 × 500 mm)": "27.6 × 19.7 in (700 × 500 mm)",
    "35.43 × 23.62 in (900 × 600 mm)": "35.4 × 23.6 in (900 × 600 mm)",
    "51.18 × 35.43 in (1,300 × 900 mm)": "51.2 × 35.4 in (1,300 × 900 mm)",
    "62.99 × 39.37 in (1,600 × 1,000 mm)": "63 × 39.4 in (1,600 × 1,000 mm)",
}


def both_units(sections):
    """Every size, travel and weight of the spec list in inches or pounds, the metric figure in brackets after it, written one way
    (the user, 2027-01-01: "统一标准 毫米和英寸 还有重量等"). Run last; on its own output it changes nothing. Kept by scripts/check-units.mjs."""
    for s in sections.values():
        if s["type"] != "Product-specs-accordion":
            continue
        for block in s.get("blocks", {}).values():
            v = block.get("settings", {})
            if block["type"] != "row" or not v.get("value"):
                continue
            note = (v.get("value_note") or "").strip()
            value = thousands(v["value"])
            if re.match(r"^[\d.,]+(?:(?: × |–)[\d.,]+)* (mm|kg)$", note) and "(" not in value:  # VertiGo's list has the metric figure on a line of its own: that figure stays
                value, v["value_note"] = "%s (%s)" % (value, thousands(note)), ""
            v["value"] = UNIT_PAIRS.get(value, value)


def thousands(text):
    """1300 × 900 mm, 1085mm → 1,300 × 900 mm, 1,085 mm: one way of writing a metric size, before it is looked up in UNIT_PAIRS."""
    text = re.sub(r"(\d)mm\b", r"\1 mm", text)
    metric = lambda m: re.sub(r"(?<![\d.,])\d{4,}(?=(?:\.\d+)?(?![\d.,]))", lambda n: "{:,}".format(int(n.group(0))), m.group(0))
    return re.sub(r"\d[\d.,]*(?:(?: mm)?(?: × |–)\d[\d.,]*)* mm\b(?!/)", lambda m: metric(m).replace(" mm ×", " ×"), text)


def own_specs(sections, n):
    """The Hydra Gen2 pages share one table with all four sizes in it. Each page shows its own machine's figures (the user,
    12-21: the Hydra page is the sample for the others); the sizes stand side by side under "Which size fits your shop?".
    Rows of other sizes are switched off, not taken out. Run on its own output it changes nothing."""
    seven = n == 7
    rows = {
        "RF metal tube": ("RF metal tube", "70W" if seven else "70W (Pro) or 38W (Hybrid)"),
        "Hybrid DC source": None if seven else ("Glass CO₂ tube", "%dW, Hybrid only" % {9: 100, 13: 130, 16: 150}[n]),
        "Cooling": ("Cooling", "RF tube: air, no chiller" if seven else "RF tube: air. Hybrid's glass tube: water"),
        "Hybrid cooling": None if seven else ("Hybrid cooling", "Water chiller required, sold separately"),
        "Hydra 7 Pro size": ("Machine size", None) if seven else None,
        "Hydra 9 Pro size": ("Machine size, Pro", None) if n == 9 else None,
        "Hydra 9 Hybrid size": ("Machine size, Hybrid", None) if n == 9 else None,
        "Hydra 13 Pro / Hybrid size": ("Machine size", None) if n == 13 else None,
        "Hydra 16 Pro / Hybrid size": ("Machine size", None) if n == 16 else None,
    }
    for m in (7, 9, 13, 16):
        rows["Hydra %d" % m] = ("Work area", None) if m == n else None
    for s in sections.values():
        if s["type"] == "Product-specs-accordion":
            s["settings"].update(subheading="", description="The numbers for this size. Check your circuit, ventilation and doorway with us before delivery.")
            named = {b["settings"].get("label"): k for k, b in s["blocks"].items() if b["type"] == "row"}
            spot, lens, way = named.get("Focused spot"), named.get("Standard focal lens"), s["block_order"]
            if spot and lens and way.index(spot) > way.index(lens):
                way.remove(spot)
                way.insert(way.index(lens), spot)  # the first figure is what a closed group shows
            for block in s["blocks"].values():
                v = block.get("settings", {})
                if block["type"] != "row" or v.get("label") not in rows:
                    continue
                to = rows[v["label"]]
                if to is None:
                    block["disabled"] = True
                else:
                    v["label"], v["value"] = to[0], to[1] or v["value"].replace(" · Pro only", "")
        for block in s.get("blocks", {}).values():
            v = block.get("settings", {})
            if v.get("title") == "3/2/1-Year Limited Warranty":
                v["title"] += "."  # a title is a sentence here, as on the home page
            if "2,000mm/s" in v.get("feature_desc", ""):
                v["feature_desc"] = v["feature_desc"].replace("True Speed 2,000mm/s 4G:", "True speed 2,000 mm/s, 4G:")


BOARD = "Create coordinated large, standard and miniature bottles with matching presentation boxes for events, gifting and limited releases."


def copy_errors(sections):
    """The serving board carried the words of the bottle set next to it."""
    for s in sections.values():
        for block in s.get("blocks", {}).values():
            v = block.get("settings", {})
            if v.get("title") == "Engraved Serving Board Collection" and v.get("detail_description") == BOARD:
                v["detail_description"] = "Engrave names, dates or a family recipe on boards in several sizes for weddings, housewarmings and local shops."
                v["guidance"] = "Use a flat engraving setup; material finishing and food-contact treatment are separate workflows."


# The return fee follows the official refund policy (the user, 12-17: "按政策 25% 写"): returns not due to damage or
# defects carry a 25% restocking fee; the original and the return shipping are not refunded. The team's cards said 3%.
FEE = [
    ("(Refunds are issued in full, less a 3% payment processing fee and round-trip shipping costs.)",
     "(Returns not due to damage or defects carry a 25% restocking fee; original and return shipping are not refunded. No refunds on leased or financed machines.)"),
    ("Refunds less a 3% payment processing fee and round-trip shipping costs.",
     "Non-defect returns: 25% restocking fee; shipping both ways is not refunded. No refunds on leased or financed machines."),
    # with a 25% fee it is not a money-back guarantee (the user, 12-17: "Change it")
    ("30-Day Money-Back Guarantee.", "30-Day Returns."),
    ("30-Day Money-Back Guarantee", "30-Day Returns"),
]
# Our own earlier wordings, brought up to date in a template the draft still has from before (gpt-review 12-21, blocked:
# the generator stopped on a draft from the day before). Leased or financed machines are not refunded (Refund Policy).
# New pairs go at the end: a version noted in known.json was marked with the pairs of its day.
EARLIER = [
    ("Return it within 30 days of delivery. Non-defect returns: 25% restocking fee; shipping isn't refunded.",
     "30 days from delivery. Non-defect: 25% restocking fee, no shipping refund. Leased or financed: no refunds."),
    ("Non-defect returns: 25% restocking fee; shipping both ways is not refunded.",
     "Non-defect returns: 25% restocking fee; shipping both ways is not refunded. No refunds on leased or financed machines."),
    # VertiGo's animated pictures, re-encoded lighter (12-22); the switched-off sections name them too
    ("vertigo-vertical-motion-animated-20261020.webp", "vertigo-vertical-motion-light-20261222.webp"),
    ("vertigo-vertical-rotary-animated-20261020.webp", "vertigo-vertical-rotary-light-20261222.webp"),
    ("vertigo-workflow-positioning-animated-20261021.webp", "vertigo-workflow-positioning-light-20261222.webp"),
    ("vertigo-workflow-ready-animated-20261021.webp", "vertigo-workflow-ready-light-20261222.webp"),
]


def bring_up(data, rules=None):
    """The template with EARLIER's wordings (or the first `rules` of them) brought up to date, and whether it had any."""
    raw = json.dumps(data, ensure_ascii=False)
    had = False
    for old, new in EARLIER[:rules]:
        # a new wording that starts with the old one is put back first, so nothing is added twice
        bare = raw.replace(new, "\0")
        had = had or old in bare
        raw = bare.replace(old, new).replace("\0", new)
    return json.loads(raw), had


def power_note(data):
    """The sentence about the 10-12% power loss (XRF Gen1 and Gen2): in the specs under "RF metal tube", no longer above the buy
    buttons (the user, 12-23). A draft from before that day has it as a block of the buy box."""
    main = data["sections"].get("main", {})
    if (main.get("blocks", {}).get("os26_rf_note", {}).get("settings", {}).get("custom_liquid") or "").strip() != "{% render 'os26-rf-note' %}":
        return data
    rows = [b["settings"] for s in data["sections"].values() if s["type"] == "Product-specs-accordion" for b in s["blocks"].values() if b["type"] == "row" and b["settings"].get("label") == "RF metal tube"]
    if len(rows) != 1:
        raise SystemExit("the power note has no single \"RF metal tube\" line in the specs to go to")
    if not rows[0].get("value_note"):
        rows[0]["value_note"] = POWER_NOTE
    elif rows[0]["value_note"] != POWER_NOTE:
        raise SystemExit("the \"RF metal tube\" line already has a note of the team's: put the power note with it by hand")
    del main["blocks"]["os26_rf_note"]
    main["block_order"].remove("os26_rf_note")
    return data


POWER_NOTE = "Every RF laser source exceeds its rated output at acceptance testing. Expect roughly 10–12% loss through the beam expander, combiner and mirrors."
DOORS = ("Practical through-feed door design (front and rear feeding, up to 45mm thickness)", "Practical pass-through doors (front and rear, material up to 1.77 in (45 mm) thick)")


def ship_words(main):
    for block in main["blocks"].values():
        s = block.get("settings", {})
        if block["type"] == "delivery_estimate" and s.get("preorder_text") == "Expected dispatch: [date].":
            s["preorder_text"] = "Estimated ship date: [date]."
        if block["type"] == "delivery_estimate":
            for k in ("preorder_pending", "unavailable_text"):
                s[k] = s.get(k, "").replace("Dispatch timing to be confirmed.", "Ship date to be confirmed.").replace("Dispatch timing will be confirmed when back in stock.", "We'll confirm the ship date once it's back in stock.")
                if not s[k]:
                    s.pop(k)
        if block["type"] == "activities_top":
            s["show_view_more_btn"] = True  # the description: five lines, then "View More"
        if block["type"] == "product_configuration":
            block["disabled"] = True  # repeats the choice and price the buy bar shows


def make_cards(sections, plan):
    """The blocks of the cards' sections and the first section's settings."""
    blocks, names = {}, []
    for i, card in enumerate([c for c in plan["cards"] if FIBER or isinstance(c, tuple) or not c.get("tag")], 1):
        if isinstance(card, tuple):
            card = dict(zip(("title", "text", "image", "sections"), card))
        for k in filter(None, card["sections"].split(",")):
            if k not in sections:
                raise SystemExit("card %r opens section %r, which this template does not have" % (card["title"], k))
        names.append("card_%d" % i)
        if card.get("image"):
            card = dict({"image": ""}, **card)
            card["image"] = picture(sections, card["image"])
        # the machine's own number in the pictures of the theme, the group of features as lines "picture | title | text"
        number = plan.get("number", "")
        if card.get("image_asset"):
            card = dict(card, image_asset=card["image_asset"].replace("{n}", number))
        if card.get("items"):
            card = dict(card, items="\n".join(" | ".join((p.replace("shopify://shop_images/", "").replace("{n}", number), t, x) + (("wide",) if any(w in p for w in WORDED) else ())) for p, t, x in card["items"]))
        blocks[names[-1]] = {"type": "card", "settings": card}
    head = {"heading": plan["heading"], "text": plan.get("text", ""), "popup_only": plan.get("popup_only", "")}
    for k, v in (("lead", plan.get("lead")), ("zoom", plan.get("zoom") or plan.get("overview"))):
        if v:
            head[k] = v
    head.update(plan.get("film") or {})
    return blocks, names, head


# The team's sections that make room for ours, in this order; both stay in theme-patches/before (gpt-review 12-21, blocked:
# any switched-off section could go, and one the team had switched on again went too).
SPARE = ("one_grid_video_images_prA8hE", "slide_introduction_imgs_KX7WnE")


def shorten(data, plan):
    sections, order = data["sections"], data["order"]
    for key in sections:
        sections[key] = json.loads(json.dumps(sections[key]).replace(*DOORS))
    first = "os26_highlights" not in sections  # the team's own template, never been through here
    def drop(key):
        sections.pop(key); order.remove(key)
    # a template that has the cards already gets them anew from the plan below, in the same place
    for key in ("os26_highlights", "os26_more"):
        if key in order:
            drop(key)
    # the question list is written anew at the end of the page; its place is that of the switched-off picture that showed the
    # product ideas a second time (it stays in the copy in theme-patches/before)
    before = load(HERE + "/../theme-patches/before/" + plan["name"])["sections"]
    def spare(key):
        """Drop one of SPARE, only when it is as we left it: switched off (or never been through here) and unchanged."""
        bare = lambda s: {k: v for k, v in s.items() if k != "disabled"}
        if not first and not sections[key].get("disabled"):
            raise SystemExit("%s: %s was switched on again in the theme editor. Ask the team before it goes: there are only 25 places." % (plan["name"], key))
        if bare(sections[key]) != bare(json.loads(json.dumps(before.get(key, {})).replace(*DOORS))):
            raise SystemExit("%s: the team changed %s, which makes room for our sections: look before dropping it" % (plan["name"], key))
        drop(key)
    if plan.get("faq") and SPARE[0] in order:
        spare(SPARE[0])
    if plan.get("faq") and FAQS.KEY in order:
        drop(FAQS.KEY)
    # the second menu bar only pointed at the sections that are cards now
    for key in [k for k in order if sections[k]["type"] == "sticky-anchor-features"]:
        drop(key)
    # a template holds 25 sections at most: only the ones named in SPARE make room, never whatever else is switched off
    room = (2 if plan.get("grid") else 1) + (1 if plan.get("faq") else 0)
    while len(order) > 25 - room:
        left = [k for k in SPARE if k in order]
        if not left:
            raise SystemExit("%s: %d sections and none of SPARE is left: no room for the cards and the question list. Agree with the team on what goes." % (plan["name"], len(order)))
        spare(left[0])
    if plan.get("swap"):
        key, old, new = plan["swap"]
        sections[key] = json.loads(json.dumps(sections[key]).replace(old, new))
    if plan.get("fiber_block"):
        key, block = plan["fiber_block"]
        sections[key]["blocks"][block].pop("disabled", None)
        if not FIBER:
            sections[key]["blocks"][block]["disabled"] = True
    swaps = [x if FIBER else (x[0], x[2], x[1]) for x in plan.get("texts", [])] + plan.get("short", [])
    for key, old, new in swaps:
        raw = json.dumps(sections[key], ensure_ascii=False)
        # the old wording first: a new line that is the start of the old one is in the old one too
        if old in raw:
            sections[key] = json.loads(raw.replace(old, new))
    # checked after all of them, so an earlier wording of ours (a chain old → older new → new) is fine
    for key, old, new in swaps:
        if new not in json.dumps(sections[key], ensure_ascii=False):
            raise SystemExit("%s no longer says %r: the team changed it, look before replacing" % (key, old))
    # the return fee as the policy says, wherever the team's words still give the old one (after the page's own lines)
    for key in sections:
        raw = json.dumps(sections[key], ensure_ascii=False)
        for old, new in FEE:
            raw = raw.replace(old, new)
        sections[key] = json.loads(raw)
    blocks, names, head = make_cards(sections, plan)
    if plan.get("grid"):
        # the team's all-features picture first (the user, 12-18: "上移一个模块", above the core tiles), then the big cards
        # as the core tiles of one grid under the heading, then the other cards in a second section
        tops = [n for n in names if blocks[n]["settings"].get("size") == "top"]
        for n in tops:
            blocks[n]["settings"]["size"] = "core"
        rest = [n for n in names if n not in tops]
        sections["os26_highlights"] = {"type": "os26-pdp-highlights", "blocks": {n: blocks[n] for n in tops}, "block_order": tops, "settings": head}
        sections["os26_more"] = {"type": "os26-pdp-highlights", "blocks": {n: blocks[n] for n in rest}, "block_order": rest, "settings": {"heading": plan["more_heading"], "text": "", "popup_only": "", "anchor": "More-features"}}
        overview = [plan["overview"]] if plan.get("overview") else []
        for k in overview:
            order.remove(k)
        at = order.index(plan["after"]) + 1
        order[at:at] = overview + ["os26_highlights", "os26_more"]
    else:
        sections["os26_highlights"] = {"type": "os26-pdp-highlights", "blocks": blocks, "block_order": names, "settings": head}
        if plan.get("after"):
            order.insert(order.index(plan["after"]) + 1, "os26_highlights")
        if plan.get("overview"):
            order.remove(plan["overview"])
            order.insert(order.index("os26_highlights") + 1, plan["overview"])
    # a section put right after another one (owner stories under the test videos)
    for key, after in plan.get("move", []):
        order.remove(key)
        order.insert(order.index(after) + 1, key)
    for key, name in plan.get("anchors", {}).items():
        sections[key].setdefault("settings", {})["section_id"] = name
    for key, (films, line) in plan.get("videos", {}).items():
        s = sections[key]
        s["settings"]["description"] = "<p>%s</p>" % line
        s["settings"]["subtitle"] = ""  # no small red line above a title on these pages: it said the title again
        s["blocks"] = {"video_%d" % i: {"type": "Slide-introduction-imgs", "settings": {
            "youtube_url": "https://www.youtube.com/watch?v=" + v, "video_imgs": "%shydra-video-%s.%s" % (HY, v, kind), "subtitle": tag,
            "content": "<p>%s</p>" % title, "head_title": "", "description": "", "author": who, "video_tags": "%02d / %02d" % (i, len(films))}}
            for i, (v, tag, title, who, kind) in enumerate(films, 1)}
        s["block_order"] = list(s["blocks"])
    # switched off, not taken out: the section stays in the template as the team made it
    for key in plan.get("off", []):
        if key in sections:
            sections[key]["disabled"] = True
    if plan.get("faq"):
        sections[FAQS.KEY] = FAQS.section(plan["faq"], faq_look())
        order.append(FAQS.KEY)
    ship_words(sections["main"])
    # the page menu: one entry for each part that is still on the page
    us_units(sections)
    copy_errors(sections)
    if plan.get("own_specs"):
        own_specs(sections, plan["own_specs"])
    tabs = [k for k in order if sections[k]["type"] == "sticky-tab-nav"]
    if tabs:
        if plan.get("materials"):
            for k, s in sections.items():
                if s.get("settings", {}).get("section_id") == "ROI & Materials":
                    s["settings"]["section_id"] = ""
            sections[plan["materials"]]["settings"]["section_id"] = "Materials"
        nav = sections[tabs[0]]
        nav["blocks"] = {"tab_%s" % PLAIN(t): {"type": "tab", "settings": {"title": n, "target_id": t}} for n, t in plan.get("nav", NAV)}
        nav["block_order"] = list(nav["blocks"])
    return data


SAMPLE = "product.hydra-9-gen2-new202610.json"  # new sections take their looks (settings) from the sample page
NOTE = "The numbers for this machine. Check your outlet, ventilation and doorway with us before delivery."


def faq_look():
    """The question list's looks, from the XRF page."""
    return json.loads(json.dumps(load(HERE + "/../theme-patches/product.xrf-model.json")["sections"]["product_feature_faq_RjWAgE"]["settings"]))


WIDE_SEEN = "Core features"


def rebuilt(plan):
    """Sections written anew from the plan at every run: an edit made to them in the theme editor would be lost, so the
    script stops when the draft's copy differs from ours (gpt-review 12-21, blocked: only "videos" was looked at)."""
    keys = ["os26_highlights", "os26_more", *plan.get("videos", {}), *plan.get("reels", {}), *plan.get("wide", {})]
    if plan.get("faq"):
        keys.append(FAQS.KEY)
    if plan.get("flow"):
        keys += [plan["trust"][0], plan["specs"], *(k for k in plan["flow"] if k.startswith("sticky_tab_nav") or k.endswith("_os26"))]
    return list(dict.fromkeys(keys))


def ours_in_main(data, plan):
    """The same for our parts of the buy box: the four points and the four lines under the pictures."""
    main = data["sections"]["main"]
    if not any(k in data["sections"] for k in ("os26_highlights",)):
        return None  # never been through here
    return [main["blocks"].get("os26_points") if plan.get("bullets") else None, {k: main["settings"].get(k) for k in plan.get("tiles") or {}}]


def follow(data, plan, sample):
    """Another machine's page after the Hydra Gen2 one (docs/machine-page-sample.md). plan["flow"] is the page from top to
    bottom; every other section must be one a card opens, switched off, or in plan["drop"]. A dropped section stays in the
    copy in theme-patches/before, and what it says is in the cards or the spec list. Run on its own output it changes nothing."""
    sections, order = data["sections"], data["order"]
    copy = lambda v: json.loads(json.dumps(v))
    # a copy never brings the sample's own "switched off" along (gpt-review 12-22, blocked)
    fresh = lambda x: {k: v for k, v in copy(x).items() if k != "disabled"}
    like = lambda kind: fresh(next(x for x in sample["sections"].values() if x["type"] == kind))
    for key in sections:
        raw = json.dumps(sections[key], ensure_ascii=False)
        for old, new in [DOORS, *FEE]:
            raw = raw.replace(old, new)
        sections[key] = json.loads(raw)
    # words and icons copied along from another machine's page (VertiGo's materials: a tree for glass, "large-format projects")
    # Only what is still the copied text (its sha1 stands in "was") or already ours is written; anything else is the team's edit
    # and stops the run (gpt-review 12-23, blocked: the editor's changes were overwritten without a word).
    for key, fix in plan.get("reword", {}).items():
        def swap(settings, name, value, was):
            now = settings.get(name) or ""
            if now != value and hashlib.sha1(now.encode()).hexdigest()[:12] != was:
                raise SystemExit("%s: %s of %s edited in the theme editor. Bring the edit into plan \"reword\" first." % (plan["name"], name, key))
            settings[name] = value
        for name, (was, value) in fix.get("settings", {}).items():
            swap(sections[key]["settings"], name, value, was)
        for tab, (was, icon) in fix.get("icons", {}).items():
            hit = [b["settings"] for b in sections[key]["blocks"].values() if b["settings"].get("tab_title") == tab]
            if len(hit) != 1:
                raise SystemExit("%s: %s has no single tab \"%s\" for its icon" % (plan["name"], key, tab))
            swap(hit[0], "tab_icon", icon, was)
    # the questions of the old folding list, word for word, in the list the newer pages use
    if plan.get("faq_from") in sections:
        rows = [b["settings"] for b in (sections[plan["faq_from"]]["blocks"][k] for k in sections[plan["faq_from"]]["block_order"]) if not b.get("disabled")]
        faq = {"type": "product-feature-faq", "settings": faq_look(),
               "blocks": {"faq_item_%d" % i: {"type": "faq_item", "settings": {"question": r["heading"], "answer": r["row_content"]}} for i, r in enumerate(rows, 1)}}
        faq["block_order"] = list(faq["blocks"])
        faq["settings"]["subtitle"] = ""
        sections["product_feature_faq_os26"] = faq
        sections.pop(plan["faq_from"])
    if plan.get("faq"):
        sections[FAQS.KEY] = FAQS.section(plan["faq"], faq_look())
    # a switched-off section that makes room for ours goes only as we know it: still off, not a word changed (gpt-review 12-22, blocked)
    for key, kept in plan.get("room", {}).items():
        if key in sections and sections[key] != load(HERE + "/../theme-patches/before/" + kept):
            raise SystemExit("%s: the team changed %s or switched it on again; it makes room for our sections: look before dropping it" % (plan["name"], key))
        sections.pop(key, None)
    for key in plan.get("drop", []) + ["os26_highlights", "os26_more"] + [k for k in sections if sections[k]["type"] == "sticky-anchor-features"]:
        sections.pop(key, None)
    # what the older pages did not have: the page menu, the spec list, the three promises, a second block of videos
    if "sticky_tab_nav_os26" in plan["flow"]:
        sections["sticky_tab_nav_os26"] = like("sticky-tab-nav")
        sections["sticky_tab_nav_os26"]["settings"]["trigger_target_id"] = plan.get("menu_from", "os26-core")  # from the first thing after the buy box, as on the Hydra Gen2 page ("lasers", its banner), or from the heading of the core tiles
    if plan.get("spec_table"):
        spec = like("Product-specs-accordion")
        spec["blocks"] = {}
        for g, (title, rows) in enumerate(plan["spec_table"], 1):
            spec["blocks"]["group_%d" % g] = {"type": "group", "settings": {"group_title": title}}
            for r, row in enumerate(rows, 1):
                spec["blocks"]["row_%d_%d" % (g, r)] = {"type": "row", "settings": {"label": row[0], "value": row[1], "value_note": row[2] if len(row) > 2 else ""}}
                if isinstance(row, PLANS.owed):  # a number the team still owes (pdp-plans.py): never printed by the live theme
                    spec["blocks"]["row_%d_%d" % (g, r)]["settings"]["os26_owed"] = True
        spec["block_order"] = list(spec["blocks"])
        spec["settings"].update(btn_text=plan["button"][0], btn_link="", btn_file=plan["button"][1])
        sections[plan["specs"]] = spec
    if plan.get("brochure"):  # the team's list has the button "Download Brochure" without an address (XRF Gen2)
        sections[plan["specs"]]["settings"]["btn_file"] = plan["brochure"]
    trust, kind = plan["trust"]
    if trust not in sections or trust.endswith("_os26"):
        sections[trust] = like("one-combination-blocks")
        sections[trust]["blocks"] = {k: b for k, b in sections[trust]["blocks"].items() if b["type"] == "feature_card"}
        sections[trust]["block_order"] = [k for k in sections[trust]["block_order"] if k in sections[trust]["blocks"]]
    for b in sections[trust]["blocks"].values():
        words = {"correct": ("30-Day Returns.", "30 days from delivery. Non-defect: 25% restocking fee, no shipping refund. Leased or financed: no refunds."),
                 "safety": (PLANS.WARRANTY[kind][0] + ".", PLANS.WARRANTY[kind][1]),
                 "star": ("One Support. Real engineers. Real experience.", "Talk to U.S.-based engineers who have built, tuned and repaired these machines.")}.get(b["settings"].get("icon"))
        if b["type"] == "feature_card" and words:
            b["settings"].update(title=words[0], description=words[1])
    # the videos
    videos = dict(plan.get("videos", {}))
    for key, names in plan.get("reels", {}).items():
        videos[key] = (videos.get(key, ([], ""))[0] + [globals()[n] for n in names] + plan.get("more_films", {}).get(key, []), plan["lines"][key])
    for key, (films, line) in videos.items():
        old = sections.get(key)
        kept = next((b for b in (old or {}).get("blocks", {}).values() if b["settings"].get("video_url")), None)
        s = sections[key] = like("Slide-introduction-imgs") if key.endswith(("_os26t", "_os26s")) or not old else old
        s["settings"].update({k: v for k, v in like("Slide-introduction-imgs")["settings"].items() if k not in ("section_id", "title", "description")})
        s["settings"].update(description="<p>%s</p>" % line, subtitle="", title=plan["titles"][key], section_id=plan["anchors"][key], content_note="")
        blocks = {}
        for i, (v, tag, title, who, ext) in enumerate(films, 1):
            own = v == "film"
            cover = plan.get("own_cover", "") if own else ("shopify://shop_images/" + PLANS.COVER.get(v, "OneLaser-machine-video-%s.jpg" % v) if v in PLANS.V else "%shydra-video-%s.%s" % (HY, v, ext))
            blocks["video_%d" % i] = {"type": "Slide-introduction-imgs", "settings": {
                "youtube_url": "" if own else "https://www.youtube.com/watch?v=" + v, **({"video_url": plan.get("own_film") or kept["settings"]["video_url"]} if own else {}), "video_imgs": cover, "subtitle": tag,
                "content": "<p>%s</p>" % title, "head_title": "", "description": "", "author": who, "video_tags": "%02d / %02d" % (i, len(films))}}
        s["blocks"], s["block_order"] = blocks, list(blocks)
    for key, name in plan.get("anchors", {}).items():
        there = sections[key]["settings"].get("section_id") or name
        if there != name:  # links of the team may lead there (gpt-review 12-24, blocked: it was written over in silence)
            raise SystemExit('%s: the section %s is named "%s" in the page, the plan names it "%s": keep the team\'s name (anchors, menu_from in scripts/pdp-plans.py)' % (plan["name"], key, there, name))
        sections[key]["settings"]["section_id"] = name
    for key in plan.get("plain", []):  # no small red line above a title on these pages
        for k in ("subtitle", "subheading"):
            if k in sections[key]["settings"]:
                sections[key]["settings"][k] = ""
    # the cards
    blocks, names, head = make_cards(sections, plan)
    tops = [n for n in names if blocks[n]["settings"].get("size") == "top"]
    for n in tops:
        blocks[n]["settings"]["size"] = "core"
    rest = [n for n in names if n not in tops]
    sections["os26_highlights"] = {"type": "os26-pdp-highlights", "blocks": {n: blocks[n] for n in tops}, "block_order": tops, "settings": head}
    sections["os26_more"] = {"type": "os26-pdp-highlights", "blocks": {n: blocks[n] for n in rest}, "block_order": rest, "settings": {"heading": plan["more_heading"], "text": "", "popup_only": "", "anchor": "More-features"}}
    if plan.get("series"):  # the bar of the machines of this series above the page, as on the Hydra's
        nav = sections["product_list_nav_os26"] = like("product-list-nav")
        nav["blocks"] = {"product_%d" % i: {"type": "product", "settings": {"product_item": h, "label": name}} for i, (h, name) in enumerate(plan["series"], 1)}
        nav["block_order"] = list(nav["blocks"])
        nav["settings"]["show_btn"] = False  # names only, no price button, whatever the sample has
        if plan.get("self_label"):  # a draft product is not found by the blocks (theme-patches/product-list-nav.liquid)
            nav["settings"]["self_label"] = plan["self_label"]
    for key, wide in plan.get("wide", {}).items():  # our own wide pictures, where the Hydra's page has the team's banner and overview
        sections[key] = {"type": "os26-wide", "settings": wide}
        # its name in the theme editor, and the sign that this page has had its wide pictures: without them AND without the name it is a
        # draft from before them, with the name somebody took them out (gpt-review 12-24, blocked)
        sections["os26_highlights"]["name"] = WIDE_SEEN
    for key in plan["off"]:
        if key in sections:
            sections[key]["disabled"] = True
    later = plan.get("owners_later")  # the video block of a machine nobody has filmed or reviewed yet: it, the reviews and their tab wait together
    if later:
        sections[later]["disabled"] = True
    if later or plan.get("reviews_later"):  # or a machine that has videos of its own, and no reviews yet: only the reviews wait
        sections["os26_highlights"]["settings"]["hide_owners"] = True
    # the order of the page, then what stays out of sight; 25 sections at most, a switched-off one makes room
    hidden = [k for k in order if k in sections and k not in plan["flow"]]
    opened = {k for b in blocks.values() for k in b["settings"].get("sections", "").split(",") if k}
    lost = [k for k in hidden if k not in opened and not sections[k].get("disabled")] + [k for k in plan["flow"] if k not in sections]
    if lost:
        raise SystemExit("sections the plan does not place, or that are gone from the template: %s" % ", ".join(lost))
    while len(plan["flow"]) + len(hidden) > 25:
        gone = next((k for k in hidden if sections[k].get("disabled")), None)
        if not gone:
            raise SystemExit("more than 25 sections and none is switched off")
        hidden.remove(gone)
        sections.pop(gone)
    data["order"] = plan["flow"] + hidden
    data["sections"] = {k: sections[k] for k in data["order"]}
    # the buy box: four points under the title, the four lines under the pictures
    main = sections["main"]
    if plan.get("tiles"):
        main["settings"].update(plan["tiles"])
    if plan.get("bullets"):
        main["blocks"]["os26_points"] = {"type": "feature-description", "settings": {"feature_desc": plan["bullets"], "desk_size": 12, "phone_size": 12, "text_color": "#000000", "text_bold_color": "#000000"}}
        if "os26_points" not in main["block_order"]:
            main["block_order"].insert(main["block_order"].index("title") + 1, "os26_points")
        for b in main["blocks"].values():
            if b["type"] == "activities_top":  # the long list said the same, further down; it stays in the template
                b["disabled"] = True
    if plan.get("delivery") is not None:  # when it ships and what freight costs; the cost box (src/shopify/pdp.js) needs both
        # told by its type, whatever its name: the page may hold each only once. One that is there is the team's to set (gpt-review 12-22, blocked)
        for kind in ("shipping_cost", "delivery_estimate"):
            there = [b for b in main["blocks"].values() if b["type"] == kind]
            if kind == "shipping_cost" and there and (there[0]["settings"].get("rate_mode"), there[0]["settings"].get("rate_usd")) != ("fixed", plan["delivery"]):
                raise SystemExit("%s: the freight on the page is %s, the plan says %s. Check the store's rate, then correct delivery= in scripts/pdp-plans.py" % (plan["name"], there[0]["settings"].get("rate_usd"), plan["delivery"]))
            if not there:
                like_it = [b for b in sample["sections"]["main"]["blocks"].values() if b["type"] == kind]
                if len(like_it) != 1:
                    raise SystemExit("%s: the sample page has %d blocks %s, one is needed to copy from" % (SAMPLE, len(like_it), kind))
                name = kind  # a block of another kind may carry this name: it stays, ours takes the next free one
                while name in main["blocks"] or name in main["block_order"]:
                    name += "_os26"
                block = main["blocks"][name] = fresh(like_it[0])
                if kind == "shipping_cost":
                    block["settings"].update(rate_mode="fixed", rate_usd=plan["delivery"])
                else:
                    # the sample's words, never its machine's own state: the ship time follows this machine's stock, a blank date reads "to be confirmed" (gpt-review 12-22, blocked)
                    block["settings"].update(enabled=True, mode="auto", preorder_date="", dispatch_hours=24, transit_min=5, transit_max=7)
                at = [i for i, k in enumerate(main["block_order"]) if main["blocks"][k]["type"] == "price"]
                if not at:
                    raise SystemExit("%s: the buy box has no price block, and freight and ship time stand right under it" % plan["name"])
                main["block_order"].insert(at[0] + 1, name)
    ship_words(main)
    us_units(sections)
    copy_errors(sections)
    spec = sections[plan["specs"]]
    spec["settings"].update(section_id="Specs", subheading="", heading="Specifications.", description=plan.get("specs_note", NOTE))
    for b in spec["blocks"].values():
        v = b["settings"]
        if b["type"] == "row" and v.get("label") in plan.get("spec_rows", {}):
            v["value"] = plan["spec_rows"][v["label"]][1] or v["value"]
    # rows of the team's workbook that their list did not have yet, each right after the row it belongs to
    ours = [k for k in spec["blocks"] if k.startswith("row_os26_")]
    for k in ours:
        del spec["blocks"][k]
    spec["block_order"] = [k for k in spec["block_order"] if k not in ours]
    for after, rows in plan.get("spec_add", {}).items():
        at = [k for k in spec["block_order"] if spec["blocks"][k]["settings"].get("label") == after]
        if len(at) != 1:
            raise SystemExit("%s: the list of numbers has %d rows \"%s\"; spec_add in scripts/pdp-plans.py puts rows after it" % (plan["name"], len(at), after))
        for label, value in reversed(rows):
            if any(b["settings"].get("label") == label for b in spec["blocks"].values()):
                raise SystemExit("%s: the team's list has \"%s\" itself now: take it out of spec_add in scripts/pdp-plans.py" % (plan["name"], label))
            key = "row_os26_%s" % PLAIN(label)
            if key in spec["blocks"]:
                raise SystemExit("%s: spec_add names two rows %s (\"%s\"): word one of the labels differently in scripts/pdp-plans.py" % (plan["name"], key, label))
            spec["blocks"][key] = {"type": "row", "settings": {"label": label, "value": value, "value_note": ""}}
            spec["block_order"].insert(spec["block_order"].index(at[0]) + 1, key)
    if len(spec["block_order"]) > 50:
        raise SystemExit("%s: the list of numbers has %d rows and Shopify takes 50" % (plan["name"], len(spec["block_order"])))
    nav = sections[next(k for k in plan["flow"] if k.startswith("sticky_tab_nav"))]
    nav["blocks"] = {"tab_%s" % PLAIN(t): {"type": "tab", "settings": {"title": "Videos" if t == "Reviews" and plan.get("reviews_later") else n, "target_id": t}} for n, t in plan["nav"] if not (plan.get("owners_later") and t == "Reviews")}
    nav["block_order"] = list(nav["blocks"])
    return data


def parts(data, plan):
    """What this script writes anew on a page, by name: the sections of rebuilt() and our parts of the buy box."""
    return {**{k: data["sections"].get(k) for k in rebuilt(plan)}, "main": ours_in_main(data, plan)}


# how a page may stand: its videos, "What owners say", and what the menu calls the videos. As it should be, with reviews_later, with owners_later
OWNERS = [(True, True, "Reviews"), (True, False, "Videos"), (False, False, "")]


def owners_state(data):
    """What a page shows of its machine's owners now, as one of OWNERS, or something else when somebody changed a part of it."""
    sections = data["sections"]
    menus = [s for s in sections.values() if s["type"] == "sticky-tab-nav" and not s.get("disabled")]
    tabs = [s["blocks"][k]["settings"] for s in menus for k in s.get("block_order", []) if not s["blocks"][k].get("disabled")]
    # the videos the menu leads to; a draft from before that link had a name counts as showing them
    films = [s for s in sections.values() if s["type"] == "Slide-introduction-imgs" and s.get("settings", {}).get("section_id") == "Reviews"]
    return (not films or any(not s.get("disabled") for s in films), not sections["os26_highlights"].get("settings", {}).get("hide_owners"),
            next((t.get("title", "") for t in tabs if t.get("target_id") == "Reviews"), ""))


def mark(part):
    return hashlib.sha256(json.dumps(part, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()[:16]


# Every version of those parts that we ever wrote (theme-patches/known.json): the draft may still have an earlier one of ours,
# and that is no edit of the team's (gpt-review 12-21, blocked twice). "--known [dir]" adds the versions in theme-patches or dir;
# scripts/check-pdp-upgrade.mjs fails while today's are not in it.
KNOWN = HERE + "/../theme-patches/known.json"


def learn(folder):
    known = json.load(io.open(KNOWN, encoding="utf-8")) if os.path.exists(KNOWN) else {}
    added = 0
    for name, plan in PAGES.items():
        if plan is None or not os.path.exists("%s/%s" % (folder, name)):
            continue
        data = bring_up(load("%s/%s" % (folder, name)))[0]
        for key, part in parts(data, plan).items():
            if part is None:
                continue  # a missing part is never "a version of ours"
            seen = known.setdefault(name, {}).setdefault(key, [])
            if mark(part) not in seen:
                seen.append(mark(part))
                added += 1
    io.open(KNOWN, "w", encoding="utf-8").write(json.dumps(known, indent=1, sort_keys=True) + "\n")
    print("%d new version(s) of our parts noted in theme-patches/known.json" % added)


if __name__ == "__main__" and sys.argv[1] == "--known":
    learn(sys.argv[2] if len(sys.argv) > 2 else HERE + "/../theme-patches")
elif __name__ == "__main__":
    src, out = sys.argv[1:3]
    ready = {}
    known = json.load(io.open(KNOWN, encoding="utf-8"))
    sample = load("%s/%s" % (src, SAMPLE))
    for name, plan in PAGES.items():
        if plan:
            plan["name"] = name
        raw = power_note(load("%s/%s" % (src, name)))
        data, older = bring_up(raw)
        if plan is None:  # a page that stays as it is
            ready[name] = data
            continue
        # the cards and the videos are rebuilt from the plans above: whatever the team typed into them in the theme editor would be lost
        theirs = parts(data, plan)
        if any(k in data["sections"] for k in plan.get("room", {})) and "product_list_nav_os26" not in data["sections"]:
            theirs.pop("product_list_nav_os26", None)  # a draft from before the bar of machines: what it replaces is still there
        first = ["product_list_nav_os26", *plan.get("wide", {})]
        if plan.get("wide") and not any(k in data["sections"] for k in first) and data["sections"].get("os26_highlights", {}).get("name") != WIDE_SEEN:
            for k in first:  # a draft from before the bar and the wide pictures
                theirs.pop(k, None)
        # a draft from before its videos, told by its cards; in any later one the team took the videos out, whatever the page menu says
        if "before_reel" in plan and plan["new_reel"][0] not in data["sections"] and theirs.get(plan["before_reel"][0]) and mark(theirs[plan["before_reel"][0]]) in plan["before_reel"][1]:
            theirs.pop(plan["new_reel"][0], None)
        if plan.get("faq") and FAQS.KEY not in data["sections"]:
            # only a template from before the question list (it still has an EARLIER wording) may come without one
            if not older and "os26_highlights" in data["sections"]:
                raise SystemExit("%s: the question list %s was taken out in the theme editor. Put it back, or take it out of scripts/pdp-faq.py first." % (name, FAQS.KEY))
            theirs.pop(FAQS.KEY)
        # the videos, "What owners say" and the menu's word for them were only ever published in the three ways of OWNERS. Each part alone is a
        # version of ours, so another mix would pass the marks below: it is somebody's change (gpt-review 12-24, blocked)
        reel = plan["new_reel"][0] if "before_reel" in plan else None
        menu = any(s["type"] == "sticky-tab-nav" and not s.get("disabled") for s in data["sections"].values())
        if "os26_highlights" in data["sections"] and menu and (reel is None or reel in data["sections"]) and owners_state(data) not in OWNERS:
            films, says, word = owners_state(data)
            raise SystemExit("%s: the videos are %s, \"What owners say\" is %s and the menu says \"%s\": changed in the theme editor, these three go together. Set owners_later or reviews_later in scripts/pdp-plans.py as the page should be, and the draft to one of OWNERS first." % (
                name, "on" if films else "off", "on" if says else "off", word))
        seen = known.get(name, {})
        states = [parts(bring_up(raw, n)[0], plan) for n in range(len(EARLIER) + 1)]
        edited = [k for k, v in theirs.items() if (k in seen if v is None else not any(mark(x[k]) in seen.get(k, []) for x in states))]
        if any(theirs.values()) and edited:
            raise SystemExit("%s: %s edited in the theme editor (or an unknown version of ours). Bring the edits into the plan here and into theme-patches/%s first." % (name, ", ".join(edited), name))
        data = follow(data, plan, sample) if plan.get("flow") else shorten(data, plan)
        both_units(data["sections"])
        assert len(data["order"]) <= 25 and len(set(data["order"])) == len(data["order"]), name
        ready[name] = data
    # nothing is written until every page came out right
    for name, data in ready.items():
        io.open("%s/%s" % (out, name), "w", encoding="utf-8").write(HEAD + json.dumps(data, ensure_ascii=False, indent=2) + "\n")
        print(name, len(data["order"]), "sections")
