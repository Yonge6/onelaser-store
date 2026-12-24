# "Good answers before you commit." on the pages that had no question list: the four Hydra Gen2 and the three Cobra pages
# (the user, 12-21: "补上", then "你先看下 线上页面 尽量用线上的"). The answers are the store's own, read 2026-12-21; where they come from:
#   HYDRA1    the question list of the first Hydra's live page (word for word; heights and tube life are Gen2's figures)
#   70W       the live theme's template "hydra-70w-landing-page" (no product uses it today)
#   GEN2      the live Hydra Gen2 pages            COBRA   the live Cobra pages
#   MANUAL    /blogs/knowledge/onelaser-cobra-user-manual and /blogs/knowledge/hydra-gen-2
#   POLICY    shipping, warranty and refund policy
#   OURS      nobody had answered it: only figures of the page's own spec list
# The Cobra's exhaust fan is optional (the user, 12-21), as its spec list and its "Know what it needs" card say.
# Loaded by pdp-templates.py.
A = lambda url, text: '<a href="https://www.1laser.com%s">%s</a>' % (url, text)
SHIPPING, WARRANTY, REFUND = A("/policies/shipping-policy", "Shipping Policy"), A("/pages/warranty-policy", "Warranty Policy"), A("/policies/refund-policy", "Refund Policy")
KEY = "product_feature_faq_os26"
p = lambda *lines: "".join("<p>%s</p>" % x for x in lines)
# POLICY. The refund policy's 25%, not the 3% the live machine pages still name (the user, 12-17)
RETURNS = "You can return it within 30 days of delivery. For returns not related to damage or defects, a 25%% restocking fee applies, and shipping isn't refunded. Leased or financed equipment can't be returned for a refund. See the %s." % REFUND
TRUCK = p("It ships by freight. We use LTL freight carriers with liftgate service for most deliveries.",
          "Freight cost and when it ships are shown next to the buy button. Details are in the %s." % SHIPPING)
# HYDRA1
METAL = ("Can I engrave on metal with Hydra?", '<p>You cannot engrave directly on plain, untreated metal with Hydra now. However, you can engrave on painted, anodized, or coated metals. The coating or surface treatment allows the laser to effectively mark the metal underneath, making it suitable for detailed <a href="https://www.1laser.com/blogs/topic/laser-engraving-projects" title="laser engraving projects">laser engraving projects</a>.</p>')
CUPS = ("Can I engrave cups with Hydra?", '<p>Absolutely! The Hydra laser model comes with a connection point for a rotary attachment. Ensure the rotary device utilizes a 4-pin aviation-style plug to effortlessly <a href="https://www.1laser.com/blogs/topic/laser-engraving-tumbler" target="_blank" title="engrave cylindrical objects">engrave cylindrical objects</a> such as cups.  <br/><br/><em>Pro Tip: We highly recommend the PiBurn rotary, an excellent product from a trusted US-based company that specializes in high-quality </em><a href="https://www.1laser.com/collections/laser-rotary-attachments" target="_blank" title="rotary attachments"><em>rotary attachments</em></a><em>.</em></p>')
# HYDRA1 word for word, then 220V (the user, 12-21: "支持 220v", and "不确定的都按线上版": the live product page's 15 AMP, not the
# 20A of the article /blogs/topic/best-home-laser-engraving-machine)
OUTLET = ("Can I plug Hydra into a regular outlet?", p("Yes! ONELASER Hydra Laser engraving cutting machines run on standard 110-120V outlets with at least a 15 AMP breaker.", "Hydra Gen2 also supports 220V."))
DOOR = ("Can Hydra fit through a regular door?", "<p>It might not fit in its assembled state, but the Hydra machine’s modular design allows you to easily disassemble any side as needed, making it simple to fit through a standard door. The entire machine consists of three layers: The top and middle layers combined measure 31.9″. The bottom layer measures 11.2″.</p>")
# 70W
MATERIALS = ("What materials can the 70W RF tube cut or engrave?", p("Hydra 70W works on wood, acrylic, leather, glass, coated metals, rubber, and more. The 70W RF tube offers cleaner and deeper engraving on dense materials than glass CO₂ tubes."))
# the user, 12-21: "70w 切多厚按线上版来"; the live sentence says "HYDRA 7", the tube is the same in every Pro
THICK = ("Can it cut thick wood or acrylic?", p("Yes. The 70W RF tube cuts up to 12 mm acrylic and 10 mm wood cleanly with one pass, depending on material density and air assist settings."))
RF = ("How is the RF tube different from a glass CO₂ tube?", p("RF tubes deliver a finer laser spot, faster pulse response, and a much longer lifespan—20,000 to 30,000 hours—without needing water cooling or frequent replacement."))


def hydra2(n):
    glass = {9: "100W", 13: "130W", 16: "150W"}.get(n)
    first = ("Does Hydra 7 Gen2 come as a Hybrid?", p("No. Hydra 7 Gen2 has one air-cooled 70W RF tube that engraves and cuts. Hydra 9, 13 and 16 Gen2 also come as a Hybrid, with a glass tube for cutting.")) if n == 7 else (  # OURS
        "Pro or Hybrid: which one do I need?", p(  # GEN2
            "<strong>Pro</strong>: one air-cooled 70W RF tube. Uniform energy and precise grayscale for detailed engraving, and it cuts, too.",
            "<strong>Hybrid</strong>: crisp 38W RF engraving with the stronger cutting power of a %s glass tube. Create fine linework, rich textures and smooth grayscale, then cut thicker materials efficiently, all on one machine." % glass))
    return [
        first, MATERIALS, THICK, RF, METAL, CUPS,
        ("Does it require water cooling?", p("No. The 70W RF metal tube is air-cooled.") if n == 7 else p("The Pro doesn't. Its 70W RF metal tube is air-cooled.", "The Hybrid does. Its glass tube needs a water chiller, sold separately.")),  # 70W, GEN2
        OUTLET, DOOR,
        ("How does it get off the truck?", TRUCK if n < 13 else p(  # POLICY
            "Hydra %d can't be delivered curbside because of its size and weight. You need a commercial loading dock, or a forklift with extended forks." % n,
            "If you have neither, a forklift rental or a flatbed tow truck may be needed, at your cost. We'll email you before dispatch with offloading instructions. Details are in the %s." % SHIPPING)),
        ("What warranty and return coverage does it include?", p("Mechanical parts: 3 years. Electrical components: 2 years. Optical components and power-source-related parts: 1 year. See the %s." % WARRANTY, RETURNS)),
    ]


def cobra(n):
    size, weight, amps, draw = {8: ("58 × 41 × 26 in", "397 lb", "11 A", "1,200W"), 10: ("66 × 43 × 37 in", "595 lb", "11.5 A", "1,250W"), 14: ("76 × 54 × 37 in", "772 lb", "13.5 A", "1,450W")}[n]
    return [
        ("Cobra 8, 10 or 14: which size should I get?", p(  # OURS
            "Go by the largest piece you make. More watts also give you more cutting power.",
            "<strong>Cobra 8</strong>: 31.5 × 19.7 in bed, 90W<br><strong>Cobra 10</strong>: 39.4 × 23.6 in bed, 100W<br><strong>Cobra 14</strong>: 55.1 × 35.4 in bed, 130W")),
        ("What materials can Cobra cut or engrave?", p(  # MANUAL
            "Its laser can process a wide variety of materials including wood and cork, paper and cardboard, most plastics, glass, cloth and leather, and stone.",
            "Never use it on PVC, vinyl or Teflon. They give off toxic fumes.")),
        ("Can Cobra engrave metal?", p("The CO₂ laser is for non-metals. An optional infrared laser adds metal engraving. The 3W/5W IR module is sold separately as an upgrade package, designed for easy plug-and-play installation and fully integrated with LightBurn.")),  # COBRA
        ("Can I work on pieces longer than the bed?", p("Yes. The front-to-rear pass-through lets you handle extra-long materials up to 45 mm (1.77 in) thick with ease.")),  # COBRA
        ("Can I engrave cups with Cobra?", p("Yes, with a rotary attachment. The machine has a rotary port. The %s is sold separately." % A("/collections/laser-rotary-attachments", "rotary attachment"))),  # MANUAL
        ("Does Cobra need a water chiller?", p("Yes. The glass laser tube has to be water-cooled, and the cooling system isn't included. An industrial water chiller is recommended, especially for long jobs. The OneLaser chiller fits Cobra.")),  # MANUAL
        ("Can I plug Cobra into a regular outlet?", p(  # MANUAL
            "Yes. Cobra %d runs on 110V / 60 Hz and draws %s (%s)." % (n, amps, draw),
            "Use a grounded 3-prong outlet on its own circuit, and plug the chiller in somewhere else.")),
        ("Will it fit in my shop?", p("Cobra %d measures %s (length × width × height) and weighs %s. Measure the door, the hallway and the turning space first." % (n, size, weight))),  # OURS
        ("How does it get off the truck?", TRUCK),  # POLICY
        ("What warranty and return coverage does it include?", p("Mechanical parts and electrical components: 1 year. Optical lenses are not covered by the warranty. See the %s." % WARRANTY, RETURNS)),  # COBRA, POLICY
    ]


GALVO = [  # from the team's workbook of the Cobra Galvo (12-24); what it does not say (outlet, box, warranty) is not answered here
    ("F30 or M60: which one do I need?", p(
        "<strong>F30</strong>: a 30W fiber laser for logos, serial numbers and drawings in one tone.",
        "<strong>M60</strong>: a 60W MOPA laser. It does the same work with more power and finer control, and adds color on certain metals.")),
    ("What materials can it mark?", p("Metal first of all: steel, brass, aluminum and more. It also marks ceramic. Results change with the alloy and the finish, so test a scrap first.")),
    ("Can it mark wood, leather or clear acrylic?", p("No. Those materials are a job for a CO₂ laser. See %s." % A("/collections/laser-engraving-cutting-marking-machines", "all OneLaser machines"))),
    ("Which metals take color?", p("Color marking needs the M60 and a suitable metal, such as stainless steel. The colors depend on the alloy and the settings, so run a sample before you promise one to a customer.")),
    ("How large can one mark be?", p("Up to 6.9 × 6.9 in (175 × 175 mm). For a larger piece, move it or the laser and mark the next area.")),
    ("Can I mark tumblers and rings?", p("Yes, with a rotary. The port is on the machine and the rotary is sold separately. Ask us which model fits.")),
    ("What software does it use?", p("LightBurn or BSL, on Windows or macOS.")),
    ("Does it need a water chiller?", p("No. Both models are air-cooled.")),
    ("What do I need to work safely?", p("It's a Class 4 laser. Everyone in the room needs goggles rated for a 1064 nm fiber laser, and the fumes need to be vented or filtered. A protective cover and an exhaust fan are sold separately.")),
    ("When can I order one?", p("It isn't on sale yet. %s and we'll share the latest and talk through your work." % A("/pages/sales-consultation", "Book a free call"))),
]


def section(rows, look):
    """The section as the newer pages have it (look: the XRF page's settings), with these questions."""
    blocks = {"faq_item_%d" % i: {"type": "faq_item", "settings": {"question": a, "answer": b}} for i, (a, b) in enumerate(rows, 1)}
    return {"type": "product-feature-faq", "settings": dict(look, subtitle=""), "blocks": blocks, "block_order": list(blocks)}
