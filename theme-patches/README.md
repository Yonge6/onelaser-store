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
