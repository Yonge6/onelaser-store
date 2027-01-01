# Edits to theme files the team also edits

These are full copies of shared Shopify templates with one small change each, made from the draft theme's
current version (checksum checked) and uploaded once by URL. They are not part of the os26 build: never upload
them again without re-reading the draft theme first, since someone may have changed the template since.

- 2026-12-11 `product.demo-host-detail.json` (XRF Gen2) and `product.xrf-model.json` (XRF Gen1): the power tab
  section turns on its real power calculator (`os26_real_power`), and the buy box gets the RF note block
  (`os26_rf_note`, under the variant picker). A template holds at most 25 sections and the Gen2 one is full, so the
  calculator lives inside the power section rather than as a section of its own.
- 2026-12-11 `one-tab-feature.liquid` (the templates' tab section, used by many product templates): an opt-in option,
  off by default, that renders `snippets/os26-real-power.liquid` under the tabs. Other templates are unchanged.
- 2026-12-11 `product.demo-host-detail.json` (XRF Gen2): the review app's star badge under the title and its
  review widget under the FAQ are switched off (`"disabled": true`), as asked, and the review app's pop-up cards
  (an app embed on for the whole store) are hidden on this page only (block `os26_hide_review_popup`). Owner story videos stay.
- Corners (asked: "圆角保持统一"): block `os26_gen2_corners` sets every big picture and card on this page to one size,
  32px on computers and 24px on phones. The team sections each bring their own size, so a section added to this page later
  must be added to that block's list. Not a build check: the sizes come from the team's sections on the store, not from this repo.
- Removed on request ("去掉", 2026-12-11): the "Your Work Is Only As Good As Your Laser" product poster
  (`one_grid_video_images_rypbe6`) and "What could you sell with XRF Gen2?" (`product_opportunities_KPpEnW`), both
  `"disabled": true` so they can come back. The menu anchor `ROI & Materials` moved to the materials block
  (`one_material_showcase_tabs_9DHTic`) so the top menu's 03 still lands somewhere.
- Shortened on request (2026-12-11, "按你建议改"):
  - 70W told once: the 70W tab of "Choose the power that fits your work" keeps its own results photo (the exploded-tube
    picture was tried there and taken back on request), and the standalone 70W block (`one_banner_column_wbjLae`) is off. Its "More built in"
    facts (MagSwitch™ lens swaps, three-mirror path, 3× beam expander) moved into Specifications → Optics & safety.
  - One "Why professionals take XRF seriously.": the official film is the first card of the reviewer carousel
    (`slide_introduction_imgs_os26Film`, cards renumbered 01–06) and its own block (`slide_introduction_imgs_KX7WnE`) is off.
  - Speed & Motion tabs say why speed matters for each material instead of repeating the RF tube tabs (wording reviewed
    with Gemini; no claims beyond Leadshine Motors, steel axes, 1,200 mm/s, 3.5G, position control). The Wood tab no
    longer says "acrylic".
  - Full-width pictures (`one_grid_video_images_*`) keep square corners, as asked.
  - Video cards (`slide_introduction_imgs_*`): the picture keeps rounded top corners only and the text box under it
    rounded bottom corners only, so picture and text read as one card (asked 2026-12-11).
- 2026-12-11 `cart-drawer.liquid` (snippets/, the cart drawer on every old-theme page): laid out after the cart drawer
  design the user chose ("他有的我们都要有，我们有的保留"). Six render lines, all `os26-cart-*` snippets written by
  scripts/cart-drawer-snippets.mjs: the style, the heading ("Added to your cart" after an add, "Your cart" from the cart
  icon; switched by src/shopify/oldtheme.js), "Pairs well with your machine" (up to three add-ons for the machine in the
  cart, one-tap Add), the shipping and returns notes under the total, and the quick-pay buttons plus "View cart" under
  Check out. The order note and the "Why choose OneLaser" trust box moved from the footer into the scrolling list so
  Check out stays in view; nothing the drawer had was removed (quantities, savings, gift labels, discounts, tax line, Affirm).
  On phones Shopify stacks the quick-pay buttons, so the whole drawer scrolls and a bottom bar (`os26-cart-bar`) keeps the
  total and Check out in view.
- 2026-12-11 `product.demo-host-detail.json` (XRF Gen2): the shipping FAQ answer now gives the live Shipping Policy's days,
  2–4 business days to process and 3–12 to deliver (it said 3–5 and 3–14). One sentence changed; `check-ship-days`
  compares it with SHIP_DAYS in src/data/shipping.js.
- 2026-12-11 `cart-drawer.liquid`: the moved order note's `<details>` stops its "change" events
  (`onchange="event.stopPropagation()"`), since inside `cart-drawer-items` the theme's quantity check read every change as
  a quantity change and threw; the note itself saves on "input", which still reaches it.
- 2026-12-12 `main-article.liquid` (sections/, every blog article): the theme's own `{{ article | structured_data }}` script
  (`#main-article-data`) is out, because the StoreSEO app prints the same Article data and the SEO team wants each type on
  a page once (Trung, 12-2026). Nothing a visitor sees changes. Guarded by scripts/check-blog-pages.mjs.
- 2026-12-14 sync with the live theme: the team's live edits since the draft was copied (12-08) were brought into the draft
  (header countdown link, financing, BFCM/Christmas templates, Hydra 7/9/13/16 and VertiGo templates, the RF fine print
  `snippets/rf-power-note.liquid`). Two merges kept both sides: `one-tab-feature.liquid` has the team's
  `show_rf_power_note` option next to our calculator, and both XRF templates switch off the trade-up card as live does.
  The XRF templates keep our `os26_rf_note` and leave `show_rf_power_note` off, so the note shows once (decision open in
  docs/pre-launch-list.md).
- 2026-12-16 machine product pages, shorter ("产品购买页 listing 优化，符合美国人的习惯，不要太长"). All 13 machine templates
  (`product.*.json` here) come from the draft's own files through `scripts/pdp-templates.py`; the files as they were are in
  `before/`. To redo them on newer team copies: download the draft's templates, run the script on them, compare, upload.
  - Eight cards "Take a closer look" (`sections/os26-pdp-highlights.liquid`) open the page's long sections in a sheet
    (`src/shopify/pdp.js`). The sections are still in the template, in their place, and show normally in the theme editor.
  - Off the page: the side menu (`sticky-anchor-features`, it pointed at sections that are cards now), the configuration
    box of the buy box, and the theme's and an app's buy bars (hidden in `pdp.css`; ours is the only one).
  - Sizes and weights in inches and pounds first, metric in brackets. "Ship date" instead of "dispatch".
  - The Hydra 16 Gen1 feature list showed a Hydra 9; it has its own picture now (`files/hydra-16-gen1-features.jpg`).
  - `main-product.liquid`: our rows and buy bar (`snippets/os26-pdp.liquid`). The h1 is the team's `product.title`, untouched (SEO). `price.liquid`: machine
    prices in whole dollars, without cents and currency code. `onelaser-delivery-estimate.liquid`: a ship date that has gone by is not shown; the
    "to be confirmed" line shows until the team enters a new one.
  - The team's one picture with every feature (Hydra Gen2, XRF Gen2, VertiGo, Cobra) always stays on the page as they made it;
    a phone can tap it to see it large (setting "zoom").
  - Hydra Gen2 (four pages): the team's banner above the cards already shows the main slogan and its last line, so the
    cards' heading is only "Two lasers. One investment. Zero compromise." (Hydra 7 Gen2, one laser: "Take a closer look").
    Then the selling points by the team's priority. P0 (the five core points) is one grid of photo tiles under the
    heading (card size "core", the user's choice of 12-17 among three mock-ups in docs/design/pdp-core-points): each
    tile shows a short claim, a title and a line, the speed and large-metal tiles play the team's own video, and
    "Details" opens the team's section in a popup. Then the all-features picture, then P1 cards and the other buttons
    in a second section, "More Hydra features" (`os26_more`). To make room (25 sections at most) the generator drops
    the section the team had switched off, `slide_introduction_imgs_KX7WnE`. On phones the page is about 12.5 screens
    (22 with the team's P0 sections open on the page, 32 before any of this). Tile words were polished with Gemini. `BANNER_WORDS` in
    `scripts/check-pdp.mjs` lists the words printed in such pictures, so a heading never says them a second time.
    The fiber kit's texts, which the team had switched off, are on again as an optional kit; `FIBER = False` in
    `scripts/pdp-templates.py` and one run takes them off all four pages.
  - Hydra Gen2 since 2026-12-20: each card's popup tells one group of features, none told twice (setting "items", one line
    a feature: picture | title | text). The team's sections those features came from (why RF, smart workflow, business
    expansion, reliability and safety, software) are switched off, not taken out. Videos: `videos` in the script, with the
    reason why each one that went was taken out. Pictures of ours: `public/assets/hydra` (the shop's own renders).
  - The script stops when the cards were edited in the theme editor: bring those edits into its plan first.
  - Pictures added to Shopify Files: `files/hydra-gen2-fiber-large-metal.jpg` (frame of the team's fiber video) and
    `files/hydra-gen2-all-materials-card.jpg` (part of the all-materials banner).
  - Guarded by `scripts/check-pdp.mjs` (part of `npm run theme`).
- 2026-12-20 the old pages behind the menu and footer, in the home page's look ("剩下 14 个旧页面也都做成新版").
  - Policies and terms: `ol-shipping-policy.liquid` (the team's script that puts heading, contents list and numbers around a
    policy's text) keeps its work and class names; its styles are `src/shopify/doc.css` now, loaded in the head by
    `os26-chrome`, which also brings it to the SMS terms, giveaway terms and privacy choices. `layout/theme.liquid` is untouched.
  - Help Center: the `kb-` sections and their script are the team's, untouched; only `assets/kb-help-center.css` is ours
    (`src/shopify/kb.css`), so the hub, the lists and every article changed at once.
  - The files as they were are in `before/`. Financing, payment methods, about us and the credit application are new
    templates (`page.os26-*.json`). Guarded by `scripts/check-old-pages.mjs`.
- 2026-12-21 `preorder-selling-plan-guard.liquid` (snippets/, machine pages and the campaign layout): a pre-order goes to
  the cart with a note on the line ("Pre-order: Ships within 30 business days") instead of the syncX selling plan, so the
  store draws its real express buttons (the user's decision). Draft theme only; the live theme still sends the plan until
  launch. Kept by scripts/check-preorder.mjs.
- 2026-12-21 `cart-drawer.liquid`: the warranty badge follows the machines in the cart (`os26-cart-warranty`), not the theme
  setting "12-Month Warranty".
- 2026-12-21 Every machine page but the XT follows the Hydra Gen2 page (the user: "全部机器 你都改一下", "XT 可以不要改了";
  docs/machine-page-sample.md). Plans in `scripts/pdp-plans.py`, put in by `follow()` in `scripts/pdp-templates.py`. The
  first Hydra 9 / 16 and the Cobra pages: the old picture-and-text sections are gone from the template (what they say is in
  the cards and the spec list; the originals are in `theme-patches/before`), the spec table or picture is a spec list with
  this machine's figures, the old folding FAQ is the newer pages' question list, word for word. Video covers
  `OneLaser-machine-video-<YouTube id>.jpg` are in the shop's files. The review app's list stays in the template and opens in
  a popup. XRF Gen2: the owner reviews of the first XRF are still not quoted in its cards.
- 2026-12-21 The whole site in one look ("你全部检查一下…做成一个完整的国际化的符合美国人审美的网站").
  - The team's own pages (support hub, ticket form, demo hosts, manuals, trade-up, education, MakerBoost, sample lab, wood
    ideas, FAQs, feedback, community videos, Why OneLaser and a few more): sections, words, forms and links stay the team's;
    `src/shopify/pages.css` draws them, `src/locales/pages/team-pages` translates them. The list of pages is in
    `snippets/os26-chrome.liquid` (os26_team_pages) and `src/shopify/pagetext.js`.
  - Changes inside five of those templates (wrong and missing button links, two headings with the same name, a few titles,
    pictures) are listed in `scripts/page-edits.py`; the result is in `pages/`. Run it on freshly pulled templates: it stops
    when the team has changed a line since.
  - `templates/list-collections.json`, `search.json` and `404.json` are ours now (`before/` has the old ones).
  - Pictures: `public/assets/list` (listing pages, all collections, 404). Accessories, materials and 404 were made with ChatGPT
    from the real product photos; the series pictures are cut from the home banner's scenes; `machines.webp` and
    `hydra1.webp` are put together from the official renders at real proportions. In the shop's Files:
    `OneLaser-support-hub-engineer.jpg`, `OneLaser-trade-up-*.jpg`.
  - Guarded by `scripts/check-team-pages.mjs` (part of `npm run theme`).

- 2026-12-22 `cart-drawer.liquid` (snippets/) and `main-cart-items.liquid` (sections/): what a customer typed (a gift card's
  message) is marked `data-os26-typed`, so the page's word list never translates it (scripts/check-buy-pages.mjs).
- 2026-12-21 `main-product.liquid`: every product still on the theme's own page has the machine pages' buy box
  (`os26-pdp`), those that are no machine also `os26-plain`, a $0 one `os26-free`. `price.liquid`: whole dollars on all of them.
- 2026-12-22 `cart-notification-product.liquid`, `main-order.liquid` (sections/), and the two above: what a customer typed is
  shown by `snippets/os26-typed.liquid`; only the store's own upload address becomes a link. `price.liquid`: `os26-zero` on a
  choice that costs nothing, which hides the ways to pay.
- `one-promotion-product.liquid` (12-22): the machine cards of `/pages/wood-laser-engraving-cutting-ideas`. One added condition: a machine that is off sale has no card (it showed no name, $19.99 and an error). Its script: what the list of versions shows is always what the cart gets, and the old price and the saving appear only for a version that has them. The banner picture is drawn for `banner_item` only.
- 2026-12-22 `product.demo-host-detail.json` (XRF Gen2), after the Hydra Gen2 page (the user: "以 Hydra 为蓝本来做"): the
  delivery card and the freight ($399, the store's own rate for both powers), and with them the cost box; the bar of the
  series' machines at the top; XRF owners' reviews only. The section `one_grid_video_images_rypbe6` (the poster the user had
  taken off on 12-11) left the template to make room for the bar; its copy is `theme-patches/before/xrf-gen2-poster.section.json`.
  Kept although the Hydra page has them otherwise, because the user chose them: the FOX film large above the videos, the
  team's speed picture on the first tile. The film of the machine taken apart stands under the core tiles
  (`os26_highlights`, settings `film*`).
- 2026-12-22 `product-list-nav.liquid` (sections/, the bar of machines): an optional short name per machine (`label`);
  without it the bar reads as before.
- 2026-12-22 `product.xrf-model.json`: the same bar (XRF Gen2, XRF Gen1, XT) on the first XRF's page, asked for by the user. The
  empty, switched-off `related-products` made room; its copy is `theme-patches/before/xrf-related.section.json`.
- 2026-12-22 `product.xt-model.json`: XRF Gen2 added to the team's own bar of machines, with the short names of the XRF pages (the
  user: "XT 页也加上 XRF Gen2"). Its "Request Quote" button is switched off (the user, same day: blue on red on phones, and the other two pages have none). Nothing else on the page; the copy here now also has the freight of 0 the team had set in the draft.
- 2026-12-22 `main-product.liquid`: a machine that is shown but not for sale yet (`COMING_SOON` in `src/data/site.js`; the user:
  "XRF gen2 不能加购不能下单 按钮上写敬请期待吧") gets one "Coming soon" button; the blocks that sell, ship or finance it are passed
  over (`os26_sells`). `snippets/os26-soon.liquid` is written by the build. Kept by scripts/check-soon.mjs. On sale: take the
  handle out of `COMING_SOON`, build, upload.
- 2026-12-22 `product-media-gallery.liquid` (snippets/): a machine without a video in its product gets one from
  `snippets/os26-gallery-video.liquid`, shown the theme's own way, so every machine page has the small pictures, "360°" and
  the video in one row like the XRF Gen2 (the user: "360 度 和 视频 应该都要"). The products themselves are untouched: a video
  added there would show on the live store. The file as it was is in `before/`.
- 2026-12-23 loading on a weak phone line ("确保在弱网环境下…加载速度都能保持非常流畅"). Go live together with `shopify-theme/`:
  - `theme.liquid` (layout/): `charset` and `viewport` first, then `os26-early` (the first picture and the stylesheets the page waits
    for, asked for before tracking and apps); the old fonts are no longer fetched ahead (these pages are set in Poppins).
  - `product-thumbnail.liquid` (snippets/): the gallery's first picture loads at once and with priority, the others when needed.
  - `cart-drawer.liquid`: two stylesheets of the closed drawer no longer hold up the page.
  - `main-cart-items.liquid` (sections/): the empty cart's three links are in the page from the start.
  Kept by `scripts/check-first-view.mjs`.
- 2026-12-24 `Product-specs-accordion.liquid` (sections/, the spec list): the Cobra Galvo's figures the team still owes stand as x in the
  draft; the live theme leaves such a row out. Kept by `scripts/check-soon.mjs`.
- 2026-12-29 sync with the live theme ("补进草稿"): the team's live edits of 12-26 to 12-29 went into the draft. Copied as they are
  (the draft still had the live version of before): the CRM forms (education, user-testimonial, demo host), `main-page.liquid` with
  `ol-ticket-seo.liquid`, footer, header links, promo banner, `header-drawer.liquid`, Black Friday and Christmas templates, llms.txt.
  Merged with our own edits: `theme.liquid` (search descriptions of the policies), trade-up (form), faq, troubleshooting, sale,
  collection-all. From the draft into this repo: the contact page (`shopify-theme/templates/page.os26-contact.json`) and the CRM's
  script in both layouts. Our ticket page is gone: the team has its own, `/pages/submit-a-ticket`.
- 2026-12-30 Help Center downloads ("先做下载区"): `kb-hub.liquid` (sections/) has a Downloads block (`#downloads`), one card per machine, one line per
  file (`kb-file.liquid`, `kb-file-icon.liquid`, snippets/); the lines are blocks of `page.knowledge.json` (templates/), so the team adds a file in
  the theme editor. Firmware stands under the board it is for. `kb-subnav.liquid` (snippets/) got the link and the two links the live
  theme had gained on 12-30 (Troubleshooting, Q&A); the popular searches are buttons as on live. New look in `src/shopify/kb.css`. All six go live
  together. The MakerBoost download joins once its page is published. Kept by `scripts/check-downloads.mjs` (`--net` asks every address).
- 2027-01-01 one way of writing sizes and weights ("你都看下统一标准 毫米和英寸 还有重量等"): inches and pounds first, the metric figure in brackets,
  in every spec list (`both_units()` in `scripts/pdp-templates.py`; 11 machine templates), "Compare models", the refurbished machines and the
  accessories. Kept by `scripts/check-units.mjs`. The XT's own page is left as it is.
