/* The old theme's cart drawer (snippets/cart-drawer.liquid, the team's file) with the cart drawer design the user chose
   on 2026-12-11: a heading that says what just happened, "Pairs well with it" with one-tap Add, the shipping and returns
   lines under the total, the quick-pay buttons and "View cart" under Check out. The drawer keeps everything it had
   (quantities, savings, gift labels, trust badges, Affirm). These snippets are rendered from it (theme-patches/README.md);
   src/shopify/oldtheme.js switches the heading and runs the Add buttons. Written by scripts/shopify-theme.mjs. */

import { ACCESSORIES, MATERIALS, VERSION_FOR } from "../src/data/supplies.js";

/* Booked products (ACCESSORIES[handle].booked) are offered with "Book", a link to their page, where the time is picked
   (the calendar opens on arrival, #book): never a one-tap add, which would put them in the cart with no time.
   Kept by scripts/check-booking-popup.mjs. */
const BOOKED = Object.keys(ACCESSORIES).filter((h) => ACCESSORIES[h].booked);

const ICON = {
  check: '<svg class="os26-cd-ok" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1a7f43"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  truck: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 6h11v9H3zM14 9h4l3 3v3h-7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="7" cy="17" r="1.8" fill="#fff" stroke="currentColor" stroke-width="1.6"/><circle cx="17" cy="17" r="1.8" fill="#fff" stroke="currentColor" stroke-width="1.6"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

/** "Show others" (the user, 12-22: "可以加一个 换一批 按钮，购物环节都可以加这个功能"), run by src/shopify/swap.js. */
const SWAP = '<button type="button" class="os26-swap" data-os26-swap><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14-4.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.5l2-2.5M20 20v-5h-5"/></svg><span>Show others</span></button>';

/** { snippet name: Liquid } for the drawer. drawer = draw().drawer (src/shopify/ssr.jsx); machines = the catalog's machines. */
export function cartSnippets(drawer, machines) {
  const { addOns, first, returns, process, finalSale, materials, own } = drawer;
  const finalList = finalSale.join(",");
  // each family's list: the rotary, LightBurn and training first (when the family has them), then the rest in order
  // Not offered as a one-tap add next to a lone machine: the conveyor feeder needs the Base Boost riser installed first
  // (its product page), so it is chosen on its page, not in the drawer.
  const NEEDS_MORE = ["onelaser-automatic-conveyor-feeder"];
  const lists = Object.fromEntries(Object.entries(addOns).map(([fam, all]) => {
    const hs = all.filter((h) => !NEEDS_MORE.includes(h));
    return [fam, [...first.filter((h) => hs.includes(h)), ...hs.filter((h) => !first.includes(h))]];
  }));
  /* By size, as the machine's own page says (FILTRA_FOR in supplies.js): Hydra 13 and 16 take the Expand X-2, not the Compact X,
     and the focal lens is rated below the Hydra 16's 150W tube. */
  const listOf = (h, fam) => { const size = fam === "hydra" ? Number(/hydra-(\d+)/.exec(h)?.[1] || 0) : 0; return lists[fam].filter((x) => size < 16 || !/focal-lens/.test(x)).map((x) => (size > 9 && x === "filtrabox-compact-x" ? "filtrabox-expand-x-2" : x)); };
  const byFamily = {}, groups = {};
  for (const [h, fam] of [...machines.map((m) => [m.handle, m.family]), ...Object.entries(drawer.machines)]) {
    // a machine with a list of its own (OWN_PICKS) never gets its family's too: Liquid runs every "when" that fits (gpt-review 12-24, blocked: sheets for the Cobra Galvo)
    if (own[h]) continue;
    if (!lists[fam]) throw new Error(`theme build: machine "${h}" is in family "${fam}", which has no add-on list in addOns (src/data/site.js).`);
    (byFamily[fam] ||= []).push(h);
    (groups[`${fam} ${listOf(h, fam)}`] ||= { fam, list: listOf(h, fam), hs: [] }).hs.push(h);
  }
  const common = first.filter((h) => !/rotary/.test(h)); // LightBurn and training fit every machine
  const when = Object.values(groups).map(({ fam, list, hs }) => `    when ${hs.map((h) => `'${h}'`).join(", ")}\n      assign os26_want = os26_want | append: ',${list.join(",")}'\n      assign os26_fams = os26_fams | append: '${fam},'\n      assign os26_mats = os26_mats | append: ',${(materials[fam] || materials.all).join(",")}'`).join("\n");
  // a sheet's short name and pack; its own title is a full sentence, and the color would be cut off after it
  const sheets = [...new Set(Object.values(materials).flat())].map((h) => {
    const m = MATERIALS[h];
    if (!m) throw new Error(`theme build: DRAWER_MATERIALS (src/data/site.js) names "${h}", which MATERIALS (src/data/supplies.js) does not have.`);
    return `        when '${h}'\n          assign os26_name = '${m.name}'\n          assign os26_pack = '${m.sheets} sheets, ${m.size}'`;
  }).join("\n");

  /* An accessory sold in versions for different machines: the version for the machine in the cart, by its name, never
     simply the first one in stock; it is named whenever there are several. With machines of two kinds in the cart it is left out (the visitor picks on its page):
     every machine in the cart counts, also one next to which this accessory is not offered (PiBurn OMNI next to an XRF).
     The kinds are the families; a version list by machine (VERSION_FOR) must give one version per family. */
  const KEYS = { xrf: ["x"], cobra: ["cobra"], hydra: ["hg2rf", "hg2hy", "hg1"], hydra7: ["hg2rf"], vertigo: [] };
  const versionOf = (h, fam) => [...new Set((KEYS[fam] || Object.keys(VERSION_FOR[h])).map((k) => VERSION_FOR[h][k]?.[0]).filter(Boolean))];
  const versions = Object.keys(VERSION_FOR).filter((h) => Object.values(lists).flat().includes(h)).flatMap((h) => {
    const offered = (fam) => lists[fam].includes(h);
    const by = Object.keys(byFamily).map((fam) => {
      const v = versionOf(h, fam);
      if (offered(fam) && v.length > 1) throw new Error(`theme build: "${h}" is offered next to a machine of the family "${fam}", but VERSION_FOR (src/data/supplies.js) names more than one version for it.`);
      return [fam, v[0]]; // none: every version fits that machine
    }).filter(([, v]) => v);
    return !by.length ? [] : `        when '${h}'\n${by.map(([fam, v]) => `          if os26_fams contains ',${fam},'\n            assign os26_names = os26_names | append: '|${v.replace(/'/g, "’")}'\n          endif`).join("\n")}`;
  }).join("\n");

  /* A machine not named in `when`: VertiGo turns round pieces, a flat sheet of acrylic is no use on it; the Cobra Galvo has a list of its own (materials.galvo), asked for first: a refurbished one that does not say which machine it is counts as a VertiGo. A refurbished one says
     which new machine it is (metafield refurb.new_handle); while it does not, it gets what every machine can work with. */
  const pairs = `{%- liquid
  assign os26_fams = ','
  assign os26_want = ''
  assign os26_mats = ''
  assign os26_have = ','
  for item in cart.items
    assign os26_have = os26_have | append: item.product.handle | append: ','
    case item.product.handle
${when}
    else
      if item.product.type == 'Laser' or item.product.type == 'Refurbished machine'
        assign os26_want = os26_want | append: ',${common.join(",")}'
        assign os26_kind = item.product.handle
        if item.product.type == 'Refurbished machine'
          assign os26_kind = item.product.metafields.refurb.new_handle.value | default: 'vertigo' | append: ' ' | append: item.product.handle
        endif
        if os26_kind contains 'galvo'
          assign os26_mats = os26_mats | append: '${materials.galvo.map((h) => `,${h}`).join("")}'
        elsif os26_kind contains 'vertigo'
          assign os26_mats = os26_mats | append: ',${materials.vertigo.join(",")}'
        else
          assign os26_mats = os26_mats | append: ',${materials.all.join(",")}'
        endif
      endif
    endcase
  endfor
  assign os26_list = os26_want | remove_first: ',' | split: ','
  assign os26_seen = ','
  assign os26_mats = os26_mats | remove_first: ',' | split: ','
  assign os26_shown = 0
  assign os26_sheets = 0
  assign os26_booked = ',${BOOKED.join(",")},'
-%}
{%- if os26_want != blank -%}
  {%- capture os26_items -%}
    {%- for h in os26_list -%}
      {%- assign os26_key = h | prepend: ',' | append: ',' -%}
      {%- if os26_have contains os26_key or os26_seen contains os26_key -%}{%- continue -%}{%- endif -%}
      {%- assign os26_seen = os26_seen | append: h | append: ',' -%}
      {%- assign p = all_products[h] -%}
      {%- if p.id == blank or p.available == false -%}{%- continue -%}{%- endif -%}
      {%- assign v = p.selected_or_first_available_variant -%}
      {%- liquid
        assign os26_names = ''
        assign os26_version = ''
        case h
${versions}
        endcase
        if os26_names != ''
          assign os26_all = os26_names | remove_first: '|' | split: '|' | uniq
          if os26_all.size > 1
            continue
          endif
          assign os26_version = os26_all.first
          assign v = p.variants | where: 'title', os26_version | first
          if v == blank or v.available == false
            continue
          endif
        endif
      -%}
      {%- assign os26_shown = os26_shown | plus: 1 -%}
      {%- assign os26_img = v.featured_image | default: p.featured_image -%}
      <li class="os26-cd-pair{% if os26_shown > 2 %} os26-cd-more{% endif %}">
        <a class="os26-cd-pair-img" href="{{ p.url }}{% if os26_version != '' %}?variant={{ v.id }}{% endif %}" tabindex="-1" aria-hidden="true">{%- if os26_img -%}{{ os26_img | image_url: width: 160 | image_tag: loading: 'lazy', width: 56, height: 56, alt: '' }}{%- endif -%}</a>
        <span class="os26-cd-pair-text"><a href="{{ p.url }}{% if os26_version != '' %}?variant={{ v.id }}{% endif %}">{{ p.title | escape }}{% unless p.has_only_default_variant %} ({{ v.title | escape }}){% endunless %}</a><span class="os26-cd-pair-price">{{ v.price | money }}{% if v.compare_at_price > v.price %} <s>{{ v.compare_at_price | money }}</s>{% endif %}</span></span>
        {%- if os26_booked contains os26_key -%}
        <a class="os26-cd-add os26-cd-book" href="{{ p.url }}#book">Book</a>
        {%- else -%}
        <button type="button" class="os26-cd-add" data-os26-pair="{{ v.id }}" data-os26-handle="{{ p.handle }}">Add</button>
        {%- endif -%}
      </li>
    {%- endfor -%}
    {%- comment -%} the sheets, in the first color in stock, which is named: that is the one "Add" puts in the cart {%- endcomment -%}
    {%- for h in os26_mats -%}
      {%- assign os26_key = h | prepend: ',' | append: ',' -%}
      {%- if os26_have contains os26_key or os26_seen contains os26_key -%}{%- continue -%}{%- endif -%}
      {%- assign os26_seen = os26_seen | append: h | append: ',' -%}
      {%- assign p = all_products[h] -%}
      {%- assign v = p.selected_or_first_available_variant -%}
      {%- if p.id == blank or p.available == false or v == blank or v.available == false -%}{%- continue -%}{%- endif -%}
      {%- liquid
        assign os26_name = p.title
        assign os26_pack = ''
        case h
${sheets}
        endcase
      -%}
      {%- assign os26_sheets = os26_sheets | plus: 1 -%}
      {%- assign os26_img = v.featured_image | default: p.featured_image -%}
      <li class="os26-cd-pair os26-cd-sheet{% if os26_sheets > 2 %} os26-cd-more{% endif %}">
        <a class="os26-cd-pair-img" href="{{ p.url }}?variant={{ v.id }}" tabindex="-1" aria-hidden="true">{%- if os26_img -%}{{ os26_img | image_url: width: 160 | image_tag: loading: 'lazy', width: 56, height: 56, alt: '' }}{%- endif -%}</a>
        <span class="os26-cd-pair-text"><a href="{{ p.url }}?variant={{ v.id }}">{{ os26_name | escape }}</a><small class="os26-cd-pair-opt"><span>{{ v.title | escape }}</span>{% if os26_pack != '' %} · <span>{{ os26_pack }}</span>{% endif %}</small><span class="os26-cd-pair-price">{{ v.price | money }}{% if v.compare_at_price > v.price %} <s>{{ v.compare_at_price | money }}</s>{% endif %}</span></span>
        <button type="button" class="os26-cd-add" data-os26-pair="{{ v.id }}" data-os26-handle="{{ p.handle }}">Add</button>
      </li>
    {%- endfor -%}
  {%- endcapture -%}
  {%- assign os26_offers = os26_shown | plus: os26_sheets -%}
  {%- if os26_offers > 0 -%}
    <div class="os26-cd-pairs"><div class="os26-swap-row"><p class="os26-cd-pairs-h">Pairs well with your machine</p>{% if os26_shown > 2 or os26_sheets > 2 %}${SWAP}{% endif %}</div><ul role="list">{{ os26_items }}</ul></div>
  {%- endif -%}
{%- endif -%}
`;

  /* "Frequently bought together" on a machine's page (Selleasy app) shows its two or three; "Show others" there goes on with
     these: the same lists as above for the machine of the page, with every version in stock to choose from. Data only: the
     rows are drawn by src/shopify/swap.js when the button is pressed. Booked products are left out: a time is picked first. */
  const picks = `{%- liquid
  assign os26_fams = ','
  assign os26_want = ''
  assign os26_mats = ''
  assign os26_own = false
  case product.handle
${when}
${Object.entries(own).map(([h, list]) => `    when '${h}'\n      assign os26_own = true\n      assign os26_want = ',${list.join(",")}'`).join("\n")}
  endcase
  assign os26_list = os26_want | append: os26_mats | remove_first: ',' | split: ','
  assign os26_booked = ',${BOOKED.join(",")},'
  assign os26_n = 0
-%}
{%- if os26_want != blank -%}
<script type="application/json" id="os26-picks"{% if os26_own %} data-own{% endif %}>[
{%- for h in os26_list -%}
  {%- assign os26_key = h | prepend: ',' | append: ',' -%}
  {%- if os26_booked contains os26_key -%}{%- continue -%}{%- endif -%}
  {%- assign p = all_products[h] -%}
  {%- if p.id == blank or p.available == false -%}{%- continue -%}{%- endif -%}
  {%- liquid
    assign os26_names = ''
    assign os26_name = p.title
    assign os26_pack = ''
    case h
${versions}
    endcase
    case h
${sheets}
    endcase
    assign os26_only = os26_names | remove_first: '|'
  -%}
  {%- capture os26_vs -%}
    {%- for v in p.variants -%}
      {%- if v.available == false -%}{%- continue -%}{%- endif -%}
      {%- if os26_only != '' and v.title != os26_only -%}{%- continue -%}{%- endif -%}
      ,[{{ v.id | json }},{{ v.title | json }},{{ v.price | json }},{{ v.price | money | json }}{% if v.featured_image %},{{ v.featured_image | image_url: width: 200 | json }}{% endif %}]
    {%- endfor -%}
  {%- endcapture -%}
  {%- if os26_vs == blank -%}{%- continue -%}{%- endif -%}
  {%- if os26_n > 0 -%},{%- endif -%}{%- assign os26_n = os26_n | plus: 1 -%}
  {"h":{{ h | json }},"title":{{ p.title | json }},"name":{{ os26_name | json }},"pack":{{ os26_pack | json }},"url":{{ p.url | json }},"img":{{ p.featured_image | image_url: width: 200 | json }},"one":{{ p.has_only_default_variant | json }},"v":[{{ os26_vs | strip | remove_first: ',' }}]}
{%- endfor -%}
]</script>
{%- endif -%}
`;

  /* Returns: the Refund Policy's "Software and other related services purchases are final and non-refundable", so the
     30-day line is shown only when something returnable is in the cart, and final-sale items are named as such. */
  const notes = `{%- liquid
  assign os26_machine = false
  assign os26_back = false
  assign os26_final = false
  assign os26_refurb = false
  assign os26_final_list = ',${finalList},'
  for item in cart.items
    if item.product.type == 'Laser'
      assign os26_machine = true
    endif
    assign os26_key = ',' | append: item.product.handle | append: ','
    if item.product.type == 'Refurbished machine'
      assign os26_refurb = true
      assign os26_machine = true
    elsif os26_final_list contains os26_key or item.product.type == 'Consultation'
      assign os26_final = true
    elsif item.product.gift_card? == false
      assign os26_back = true
    endif
  endfor
-%}
{%- if cart != empty -%}
{%- comment -%} Final sale is said in the open; the rest is one line that opens (the user, 12-21: "信息太多了") {%- endcomment -%}
{%- if os26_final or os26_refurb -%}<p class="os26-cd-final">{% if os26_final %}<span>Software and services are final sale.</span>{% endif %}{% if os26_refurb %} <span>Refurbished machines are final sale: no returns or exchanges.</span>{% endif %}</p>{%- endif -%}
<details class="os26-cd-info"><summary>Shipping and returns</summary>
<div class="os26-cd-notes">
  <p>${ICON.truck}<span><span>Orders are processed in ${process[0]}–${process[1]} business days.</span>{% if os26_machine %} <span>Someone must be there to receive and inspect the delivery.</span>{% endif %} <span>Outside the lower 48? Call (626) 800-4130 for a shipping quote.</span></span></p>
  {%- if os26_back or os26_final or os26_refurb -%}
  <p>${ICON.back}<span>{% if os26_back %}<span>${returns}</span>{% endif %} <a href="{{ shop.refund_policy.url | default: '/policies/refund-policy' }}">Return policy</a></span></p>
  {%- endif -%}
</div></details>
{%- endif -%}
`;

  const heading = `<span class="os26-cd-added">${ICON.check}Added to your cart</span><span class="os26-cd-title">{{ 'sections.cart.title' | t }}</span>`;

  const pay = `{%- if cart != empty -%}
  {%- if additional_checkout_buttons -%}<div class="os26-cd-wallets additional-checkout-buttons"><p class="os26-or">Or pay faster with</p>{{ content_for_additional_checkout_buttons }}</div>{%- endif -%}
  <p class="os26-cd-links"><a class="os26-cd-view" href="{{ routes.cart_url }}">View cart</a><a class="os26-cd-view" href="/pages/contact-us" data-os26-quote="cart">Get a quote</a></p>
{%- endif -%}
{%- comment -%} what this drawer was drawn with, line by line: compared with the store's cart before Check out is offered (src/shopify/oldtheme.js) {%- endcomment -%}
<span hidden data-os26-cart="{% for item in cart.items %}{{ item.key | escape }}:{{ item.quantity }}{% unless forloop.last %},{% endunless %}{% endfor %}|{{ cart.total_price }}"></span>
`;

  const style = `<style>
  cart-drawer .drawer__heading{display:flex;align-items:center;gap:10px;font-weight:700}
  cart-drawer.os26-adding :is([name="checkout"],.os26-cd-wallets,.cart__dynamic-checkout-buttons,.os26-cd-view){pointer-events:none;opacity:.45}
  cart-drawer.os26-adding :is(quantity-input,cart-remove-button){pointer-events:none;opacity:.6}
  cart-drawer .os26-cd-added{display:none;align-items:center;gap:10px}
  cart-drawer.os26-added .os26-cd-added{display:inline-flex}
  cart-drawer.os26-added .os26-cd-title{display:none}
  cart-drawer .os26-cd-ok{flex:none}
  cart-drawer .os26-cd-pair{display:flex;align-items:center}
  /* the drawer shows two add-ons and two materials, the cart page three and three (cartux.js, pairsOnPage); "Show others" brings the next ones (swap.js) */
  cart-drawer .os26-cd-more{display:none}
  cart-drawer .os26-cd-pair-opt{display:block;color:#5f5f64;font-size:12px;line-height:1.35}
  cart-drawer .os26-cd-pair-opt span{display:inline-block}
  cart-drawer .os26-cd-pairs ul{list-style:none;margin:0;padding:0;display:grid}
  cart-drawer .os26-cd-pair-img{flex:none;overflow:hidden;display:block}
  cart-drawer .os26-cd-pair-img img{width:100%;height:100%;object-fit:contain;display:block}
  cart-drawer .os26-cd-pair-text{flex:1;min-width:0;display:grid;gap:2px}
  cart-drawer .os26-cd-pair-text a{color:#111;line-height:1.3;text-decoration:none;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  cart-drawer .os26-cd-pair-text a:hover{text-decoration:underline}
  cart-drawer .os26-cd-pair-price s{margin-left:4px;color:rgba(18,18,18,.45)}
  cart-drawer .os26-cd-add{flex:none;border-radius:999px;background:#fff;color:#111;font:inherit;cursor:pointer}
  cart-drawer .os26-cd-add[aria-busy="true"]{opacity:.5;cursor:progress}
  cart-drawer .os26-cd-notes{display:grid}
  cart-drawer .os26-cd-notes p{display:flex;gap:8px;align-items:flex-start;margin:0}
  cart-drawer .os26-cd-notes svg{flex:none;margin-top:1px}
  cart-drawer .os26-cd-notes a{color:inherit;text-decoration:underline}
  cart-drawer .os26-cd-wallets{--shopify-accelerated-checkout-button-border-radius:999px;--shopify-accelerated-checkout-row-gap:8px}
  cart-drawer .os26-cd-view{display:block;text-align:center;font-weight:600;text-decoration:underline}
  /* The look (2026-12-11), under #CartDrawer so it outranks the theme's own ".cart-drawer .x" rules: a light grey canvas with white cards (items, pairings, note, trust badges), hairlines in
     place of boxes, a white footer with a soft edge. Overrides the theme's drawer and the trust box's own styles. */
  cart-drawer #CartDrawer .drawer__inner{background:#f5f5f7;padding:0;border:0;box-shadow:-12px 0 40px rgba(0,0,0,.12)}
  cart-drawer #CartDrawer .drawer__header{padding:18px 22px 16px;background:#fff;border-bottom:1px solid #ececef;align-items:center}
  cart-drawer #CartDrawer .drawer__heading{font-size:19px;letter-spacing:-.01em;margin:0}
  cart-drawer #CartDrawer .drawer__close{width:40px;height:40px;border-radius:50%;top:auto;right:12px;background:#f3f3f5;color:#3c3c43;transition:background-color .2s}
  cart-drawer #CartDrawer .cart-drawer__warnings .drawer__close{top:14px}
  cart-drawer #CartDrawer .drawer__close:hover{background:#e6e6ea}
  cart-drawer #CartDrawer .drawer__close svg{width:16px;height:16px;transition:transform .3s cubic-bezier(.2,.8,.2,1)}
  @media (hover:hover){cart-drawer #CartDrawer .drawer__close:hover svg{transform:rotate(90deg)}}
  cart-drawer #CartDrawer cart-drawer-items{padding:14px 16px 6px}
  cart-drawer #CartDrawer .drawer__cart-items-wrapper{padding:0}
  cart-drawer #CartDrawer .cart-items thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  cart-drawer #CartDrawer .cart-items,cart-drawer #CartDrawer .cart-items tbody{display:block}
  cart-drawer #CartDrawer .cart-item{display:grid!important;grid-template-columns:84px 1fr auto;grid-template-areas:"media details totals" "media qty qty";column-gap:14px;row-gap:10px;align-items:start;margin:0 0 10px;padding:14px;background:#fff;border-radius:16px;box-shadow:0 1px 2px rgba(16,24,40,.04)}
  cart-drawer #CartDrawer .cart-item>td{padding:0!important;border:0}
  cart-drawer #CartDrawer .cart-items .cart-item:last-child{margin-bottom:0}
  cart-drawer #CartDrawer #CartDrawer-CartErrors:empty{display:none}
  cart-drawer #CartDrawer .cart-item__media{grid-area:media;width:84px!important}
  cart-drawer #CartDrawer .cart-item__link{display:block;height:84px}
  cart-drawer #CartDrawer .cart-item__image{width:84px!important;height:84px!important;max-width:none;object-fit:contain;background:#f5f5f7;border-radius:12px;padding:6px}
  cart-drawer #CartDrawer .cart-item__details{grid-area:details;min-width:0}
  cart-drawer #CartDrawer .cart-item__name{font-size:14.5px;font-weight:600;line-height:1.35;letter-spacing:0;color:#111;text-decoration:none;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:0}
  cart-drawer #CartDrawer .cart-item__name:hover{text-decoration:underline}
  cart-drawer #CartDrawer .cart-item__details dl{margin:4px 0 0;display:block;font-size:12.5px;line-height:1.4;color:#6b6b70}
  cart-drawer #CartDrawer .cart-item__details .product-option{display:inline;margin:0 4px 0 0;font-size:inherit;line-height:inherit;color:inherit}
  cart-drawer #CartDrawer .cart-item__details .product-option dt{display:none}
  cart-drawer #CartDrawer .cart-item__details .product-option dd{margin:0}
  cart-drawer #CartDrawer .cart-item__details p.product-option:empty{display:none}
  cart-drawer #CartDrawer .cart-item__totals{grid-area:totals;text-align:right}
  cart-drawer #CartDrawer .cart-item__totals .price{font-size:14.5px;font-weight:700;color:#111;white-space:nowrap}
  cart-drawer #CartDrawer .cart-item__quantity{grid-area:qty;width:auto!important}
  cart-drawer #CartDrawer .cart-item__quantity-wrapper{display:flex;align-items:center;gap:6px}
  cart-drawer #CartDrawer quantity-input.quantity{width:112px;min-height:34px;border-radius:999px;background:#f5f5f7}
  cart-drawer #CartDrawer quantity-input.quantity:after,cart-drawer #CartDrawer quantity-input.quantity:before{display:none}
  cart-drawer #CartDrawer .quantity__button{width:34px}
  cart-drawer #CartDrawer .quantity__input{font-size:14px;font-weight:600;height:auto;align-self:stretch;margin:0;padding:0;opacity:1;color:#262629;background:transparent}
  cart-drawer #CartDrawer cart-remove-button .button{min-width:34px;min-height:34px;padding:0;border-radius:50%;color:#8a8a8f}
  cart-drawer #CartDrawer cart-remove-button .button:hover{background:#fdecea;color:#e7310e}
  cart-drawer #CartDrawer cart-remove-button .button:after,cart-drawer #CartDrawer cart-remove-button .button:before{display:none}
  /* phones: the name takes the whole width, the quantity and the price share the line under it, as on the cart page; small links
     and the bin get a finger-sized area around them */
  @media (max-width:480px){
    cart-drawer #CartDrawer .cart-item{grid-template-columns:72px 1fr auto;grid-template-areas:"media details details" "qty qty totals";row-gap:12px}
    cart-drawer #CartDrawer .cart-item__media{width:72px!important}
    cart-drawer #CartDrawer .cart-item__link{height:72px}
    cart-drawer #CartDrawer .cart-item__image{width:72px!important;height:72px!important}
    cart-drawer #CartDrawer .cart-item__totals{align-self:center}
    cart-drawer #CartDrawer .cart-item__quantity{align-self:center}
    cart-drawer #CartDrawer :is(.os26-cd-notes a,.os26-cd-fin-go,.os26-cd-view,cart-remove-button .button){position:relative}
    cart-drawer #CartDrawer :is(.os26-cd-notes a,.os26-cd-fin-go,.os26-cd-view)::after{content:"";position:absolute;inset:-12px -6px}
    cart-drawer #CartDrawer cart-remove-button .button:after{content:"";display:block;position:absolute;inset:-5px;border:0;box-shadow:none;background:none}
    cart-drawer #CartDrawer .os26-swap{min-height:44px;margin:-10px 0}
  }
  /* pairs: one white card, rows split by hairlines */
  cart-drawer #CartDrawer .os26-cd-pairs{margin:12px 0 12px;padding:14px 14px 4px;background:#fff;border-radius:16px}
  cart-drawer .os26-swap-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 6px}
  cart-drawer .os26-swap{display:inline-flex;flex:none;align-items:center;gap:6px;min-height:32px;margin:-4px 0;padding:0;border:0;background:none;color:#0a70aa;font:600 13px/20px Poppins,sans-serif;cursor:pointer}
  cart-drawer .os26-swap svg{transition:transform .3s}
  cart-drawer .os26-swap:active svg{transform:rotate(180deg)}
  @media (hover:hover){cart-drawer .os26-swap:hover span{text-decoration:underline}}
  cart-drawer #CartDrawer .os26-cd-pairs-h{margin:0;font-size:13px;font-weight:700;letter-spacing:0;text-transform:none;color:#111}
  cart-drawer #CartDrawer .os26-cd-pairs ul{gap:0}
  cart-drawer #CartDrawer .os26-cd-pair{padding:10px 0;border:0;border-radius:0;border-top:1px solid #f0f0f2;background:none;gap:12px}
  cart-drawer #CartDrawer .os26-cd-pair:first-child{border-top:0}
  cart-drawer #CartDrawer .os26-cd-pair-img{width:52px;height:52px;border-radius:10px;background:#f5f5f7;padding:4px}
  cart-drawer #CartDrawer .os26-cd-pair-text a{font-size:13.5px;font-weight:600}
  cart-drawer #CartDrawer .os26-cd-pair-price{font-size:13px;font-weight:600;color:#111}
  cart-drawer #CartDrawer .os26-cd-pair-price s{font-weight:400}
  cart-drawer #CartDrawer .os26-cd-add{min-width:0;padding:7px 14px;border:1px solid #d6d6db;font-size:13px;font-weight:600;transition:background .15s,border-color .15s,color .15s}
  cart-drawer #CartDrawer .os26-cd-add:before{content:"+";margin-right:4px;font-weight:500}
  cart-drawer #CartDrawer .os26-cd-add:hover{background:#111;border-color:#111;color:#fff}
  cart-drawer #CartDrawer a.os26-cd-book{display:inline-block;text-decoration:none}
  cart-drawer #CartDrawer a.os26-cd-book:before{content:none}
  /* order note and the store's trust box: quiet rows */
  cart-drawer #CartDrawer #Details-CartDrawer{margin:0 0 12px;padding:0 14px;background:#fff;border-radius:16px}
  cart-drawer #CartDrawer #Details-CartDrawer summary{padding:14px 0;font-size:13.5px}
  cart-drawer #CartDrawer #Details-CartDrawer .summary__title{font-size:13.5px;font-weight:600}
  cart-drawer #CartDrawer #Details-CartDrawer[open] cart-note{display:block;padding:0 0 14px}
  cart-drawer #CartDrawer #Details-CartDrawer cart-note{position:static;top:auto;margin:0}
  cart-drawer #CartDrawer #Details-CartDrawer cart-note:before,cart-drawer #CartDrawer #Details-CartDrawer cart-note:after{display:none}
  cart-drawer #CartDrawer #Details-CartDrawer textarea{display:block;width:100%;min-height:84px;margin:0;padding:10px 12px;border:1px solid #dcdce0;border-radius:12px;box-shadow:none;outline:0;background:#fafafb;font-size:14px;line-height:1.45;color:#111;resize:vertical}
  cart-drawer #CartDrawer #Details-CartDrawer textarea:focus{border-color:#111;background:#fff}
  cart-drawer #CartDrawer .custom-cart-trust_box{margin:0 0 12px!important;padding:14px!important;background:#fff!important;border:0!important;border-radius:16px!important;box-shadow:none!important}
  cart-drawer #CartDrawer .custom-cart-trust_box .trust-badges-title{font-size:13px!important;font-weight:700!important;margin:0 0 10px!important;padding:0!important;text-align:left!important;border:0!important}
  cart-drawer #CartDrawer .custom-cart-trust_box .trust-badges-grid{gap:10px 12px!important}
  cart-drawer #CartDrawer .custom-cart-trust_box .badge-icon{width:26px!important;height:26px!important}
  cart-drawer #CartDrawer .custom-cart-trust_box .badge-text p{font-size:12px!important;line-height:1.35!important;color:#555!important}
  /* footer: white sheet with a soft edge */
  cart-drawer #CartDrawer .drawer__footer{padding:14px 22px 14px;background:#fff;border-top:0;box-shadow:0 -8px 24px rgba(16,24,40,.06)}
  cart-drawer #CartDrawer .totals{align-items:baseline}
  cart-drawer #CartDrawer .totals__total{font-size:15px;font-weight:600}
  cart-drawer #CartDrawer .totals__total-value{font-size:22px;font-weight:700;letter-spacing:-.01em}
  /* Check out: the same light and small hop as the buy buttons of the machine pages (pdp.css; the user, 12-21: "结算按钮也加光效和微动效").
     Both rest under the pointer, while it works, and for readers who asked their device for less motion. */
  @property --os26-sweep { syntax: "<percentage>"; inherits: false; initial-value: 140%; }
  @keyframes os26-sweep { 0%, 62% { --os26-sweep: 140%; } 86%, 100% { --os26-sweep: -40%; } }
  @keyframes os26-hop { 0%, 86%, 100% { translate: 0 0; } 89% { translate: 0 -4px; } 92% { translate: 0 0; } 95% { translate: 0 -2px; } 98% { translate: 0 0; } }
  cart-drawer #CartDrawer :is(#CartDrawer-Checkout, .os26-cd-bar .button):not(:disabled) { background: linear-gradient(105deg, rgba(255, 255, 255, 0) 44%, rgba(255, 255, 255, .38) 50%, rgba(255, 255, 255, 0) 56%) var(--os26-sweep, 140%) 0 / 240% 100% no-repeat, linear-gradient(90deg, #f0431c, #d92405) !important; animation: os26-sweep 6s ease-in-out infinite, os26-hop 6s ease-out infinite; }
  cart-drawer #CartDrawer :is(#CartDrawer-Checkout, .os26-cd-bar .button):is(:hover, :focus-visible, :active, .os26-busy) { animation-play-state: paused; }
  @media (prefers-reduced-motion: reduce) { cart-drawer #CartDrawer :is(#CartDrawer-Checkout, .os26-cd-bar .button):not(:disabled) { animation: none; } }
  /* Check out under way, pre-orders with their ship time (src/shopify/cartux.js) */
  cart-drawer .os26-busy { position: relative !important; cursor: progress; }
  cart-drawer .os26-busy > .os26-busy-in { position: absolute; z-index: 2; inset: 0; display: flex; align-items: center; justify-content: center; gap: 10px; border-radius: inherit; background: inherit; color: #fff; font: 600 16px/24px Poppins, sans-serif !important; }
  cart-drawer .os26-busy-in::before { content: ""; flex: none; width: 16px; height: 16px; border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: os26-turn .7s linear infinite; }
  @keyframes os26-turn { to { transform: rotate(1turn); } }
  cart-drawer #CartDrawer .os26-pre{margin:2px 0 0;font-size:12px;line-height:16px;color:#6e6e73}
  cart-drawer #CartDrawer .os26-pre b{margin-right:4px;font-weight:600;color:#b3400e}
  /* less to read (the user, 12-21): the store's payment terms are on its checkout page, the only way on from here when it
     draws no express buttons; where to ship and returns wait in one line */
  cart-drawer #CartDrawer .os26-cd-wallets:has(shopify-accelerated-checkout-cart[wallet-configs="[]"]){display:none}
  cart-drawer #CartDrawer .os26-cd-wallets:not(:has(shopify-accelerated-checkout-cart:defined,.dynamic-checkout__content iframe)){display:none}
  cart-drawer #CartDrawer .os26-or{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 8px;font-size:12px;line-height:16px;color:#6e6e73}
  cart-drawer #CartDrawer .os26-or::before,cart-drawer #CartDrawer .os26-or::after{content:"";flex:1;height:1px;background:#e5e6ea}
  cart-drawer #CartDrawer .os26-cost-note{display:none!important}
  cart-drawer #CartDrawer .os26-cd-final{margin:8px 0 0;font-size:12px;line-height:16px;color:#6e6e73}
  cart-drawer #CartDrawer .os26-cd-info{margin:8px 0 0}
  cart-drawer #CartDrawer .os26-cd-info summary{display:inline-flex;align-items:center;gap:6px;padding:2px 0;font-size:12px;line-height:16px;color:#0a70aa;cursor:pointer;list-style:none}
  cart-drawer #CartDrawer .os26-cd-info summary::-webkit-details-marker{display:none}
  cart-drawer #CartDrawer .os26-cd-info summary::after{content:"";width:6px;height:6px;margin-top:-3px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);transition:transform .15s}
  cart-drawer #CartDrawer .os26-cd-info[open] summary::after{margin-top:3px;transform:rotate(225deg)}
  cart-drawer #CartDrawer :is(p,span,a,b,small,button,div,summary,dt,dd){letter-spacing:0!important}
  /* shipping, sales tax and the total before tax (src/shopify/costs.js) */
  cart-drawer #CartDrawer .custom-totals-container-box{display:grid;gap:4px}
  cart-drawer #CartDrawer :is(.totals__subtotal,.totals__subtotal-value,.totals__saved,.totals__saved-value){margin:0;font-size:14px!important;line-height:20px!important;font-weight:500!important}
  cart-drawer #CartDrawer .os26-cost-items{display:none;margin:0;font-size:14px;line-height:20px;font-weight:500;color:#262629}
  cart-drawer #CartDrawer .os26-has-costs :is(.tax-note,.totals--total .totals__total){display:none}
  cart-drawer #CartDrawer .os26-has-costs .os26-cost-items{display:block}
  cart-drawer #CartDrawer .os26-has-costs .totals--total .totals__total-value{font-size:14px!important;line-height:20px!important;font-weight:500}
  /* "Subtotal" less "Saved" is the items total: with both there, and our total below, that line says nothing new */
  cart-drawer #CartDrawer .os26-costs-known .totals--saved ~ .totals--total{display:none}
  cart-drawer #CartDrawer .os26-cost{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:4px 0 0;font-size:14px;line-height:20px;font-weight:500;color:#262629}
  cart-drawer #CartDrawer .os26-cost small{font-size:12px;color:#6e6e73}
  cart-drawer #CartDrawer .os26-cost b{flex:none;font-weight:500;font-variant-numeric:tabular-nums}
  cart-drawer #CartDrawer .os26-cost b.os26-free{color:#1a7f45;font-weight:600}
  cart-drawer #CartDrawer .os26-cost-wait{display:inline-block;width:64px;height:14px;border-radius:6px;vertical-align:middle;background:linear-gradient(90deg,#e6e7eb 25%,#f4f4f6 50%,#e6e7eb 75%) 0 0/200% 100%;animation:os26-cost-wait 1.2s linear infinite}
  cart-drawer #CartDrawer .os26-cost-total .os26-cost-wait{width:96px;height:20px}
  @keyframes os26-cost-wait{from{background-position:150% 0}to{background-position:-50% 0}}
  @media (prefers-reduced-motion:reduce){cart-drawer #CartDrawer .os26-cost-wait{animation:none}}
  cart-drawer #CartDrawer .os26-cost-total{margin-top:8px;padding-top:8px;border-top:1px solid #ececef;font-size:16px;font-weight:600}
  cart-drawer #CartDrawer .os26-cost-total b{font-size:20px;line-height:28px;font-weight:700}
  cart-drawer #CartDrawer .os26-cost-note{display:block;margin-top:4px;font-size:12px;line-height:16px;color:#6e6e73}
  cart-drawer #CartDrawer .tax-note{margin:4px 0 0;font-size:12px;color:#77777c;text-align:left}
  cart-drawer #CartDrawer .os26-cd-notes{margin:8px 0 0;gap:3px}
  cart-drawer #CartDrawer .os26-cd-notes p{font-size:11.5px;line-height:1.4;color:#77777c}
  cart-drawer #CartDrawer .os26-cd-notes svg{width:14px;height:14px}
  cart-drawer #CartDrawer .affirm-as-low-as{margin:8px 0 0!important;padding:0!important;font-size:12px!important;line-height:1.5!important;background:none!important}
  /* over $20,000 Affirm shows a sentence without its popup, over $30,000 nothing: our ways-to-pay popup opens there */
  cart-drawer #CartDrawer .os26-cd-fin{margin:8px 0 0;font-size:12px;line-height:18px;cursor:pointer}
  cart-drawer #CartDrawer .os26-cd-fin .affirm-as-low-as{display:inline!important;margin:0!important}
  cart-drawer #CartDrawer .os26-cd-fin a{color:#0a70aa;font-weight:600;text-decoration:underline;text-underline-offset:2px}
  cart-drawer #CartDrawer .os26-cd-fin:has(.affirm-modal-trigger) .os26-cd-fin-go{display:none}
  body:has(cart-drawer.active) :is(#os26-header,#os26-layer) .tdlg-scrim{z-index:1000000001}
  cart-drawer #CartDrawer .cart__ctas{margin-top:10px}
  cart-drawer #CartDrawer #CartDrawer-Checkout,cart-drawer #CartDrawer .os26-cd-bar .button{min-height:48px;border-radius:999px;font-size:16px;font-weight:600;letter-spacing:.01em}
  cart-drawer #CartDrawer .os26-cd-wallets{margin-top:8px}
  cart-drawer #CartDrawer .os26-cd-links{display:flex;justify-content:center;gap:28px;margin:8px 0 0}
  cart-drawer #CartDrawer .os26-cd-view{margin:0;font-size:13px;color:#555}
  cart-drawer .os26-cd-bar{display:none}
  /* Phones: Shopify stacks the quick-pay buttons one per row, so the footer would leave the items almost no room. The
     whole drawer scrolls instead, and a bar with the total and Check out stays at the bottom (the footer's own button is
     the same submit, hidden here). */
  @media screen and (max-width:749px){
    cart-drawer .drawer__inner{overflow-y:auto;overscroll-behavior:contain}
    cart-drawer cart-drawer-items{overflow:visible!important;flex:none!important}
    cart-drawer .drawer__header{position:sticky;top:0;z-index:3;background:rgb(var(--color-background))}
    cart-drawer .drawer__footer{flex:none;padding-bottom:12px}
    cart-drawer .drawer__footer .cart__ctas{display:none}
    cart-drawer .os26-cd-bar{display:flex;align-items:center;gap:12px;position:sticky;bottom:0;z-index:3;margin-top:auto;padding:12px 1.5rem calc(12px + env(safe-area-inset-bottom));background:rgb(var(--color-background));border-top:1px solid rgba(18,18,18,.1)}
    cart-drawer .os26-cd-bar-total{display:grid;line-height:1.2}
    cart-drawer .os26-cd-bar-total small{font-size:12px;color:rgba(18,18,18,.7)}
    cart-drawer .os26-cd-bar-total b{font-size:16px}
    cart-drawer .os26-cd-bar .button{flex:1;min-height:48px;margin:0;border-radius:999px;font-size:16px;font-weight:600}
    cart-drawer #CartDrawer .drawer__header{background:#fff}
    cart-drawer #CartDrawer cart-drawer-items{padding:12px 12px 4px}
    cart-drawer #CartDrawer .cart-item{grid-template-columns:72px 1fr auto;padding:12px}
    cart-drawer #CartDrawer .cart-item__media{width:72px!important}
    cart-drawer #CartDrawer .cart-item__link{height:72px}
    cart-drawer #CartDrawer .cart-item__image{width:72px!important;height:72px!important}
    cart-drawer #CartDrawer .drawer__footer{padding:14px 16px 12px;box-shadow:none;border-top:1px solid #ececef}
    cart-drawer .os26-cd-bar{background:#fff;box-shadow:0 -8px 24px rgba(16,24,40,.08);border-top:0}
  }
</style>
`;
  // the phones' bottom bar (see the style): the same Check out as the footer's, a submit of the drawer's form
  const bar = `{%- if cart != empty -%}
<div class="os26-cd-bar"><span class="os26-cd-bar-total"><small>Total</small><b>{{ cart.total_price | money }}</b></span><button type="submit" name="checkout" form="CartDrawer-Form" class="cart__checkout-button button">{{ 'sections.cart.checkout' | t }}</button></div>
{%- endif -%}
`;
  /* The warranty badge says what the Warranty Policy gives the machines in this cart (the user, 12-21: "按 3/2/1 年"): 3/2/1
     years is for the X Series and Hydra only, a Cobra has one year, a VertiGo's differs by part, accessories have their
     own. One line for everything would promise a Cobra buyer too much. Kept by scripts/check-cart-notes.mjs. */
  const warranty = `{%- liquid
  assign os26_three = false
  assign os26_one = false
  assign os26_other = false
  for item in cart.items
    if item.product.type == 'Laser'
      if item.product.handle contains 'hydra' or item.product.handle contains 'xrf' or item.product.handle contains '-xt-'
        assign os26_three = true
      elsif item.product.handle contains 'cobra-galvo'
        assign os26_other = true
      elsif item.product.handle contains 'cobra'
        assign os26_one = true
      else
        assign os26_other = true
      endif
    elsif item.product.type == 'Refurbished machine'
      assign os26_other = true
    endif
  endfor
-%}
{%- if os26_three and os26_one == false and os26_other == false -%}<p>3/2/1-Year Warranty</p>
{%- elsif os26_one and os26_three == false and os26_other == false -%}<p>1-Year Warranty</p>
{%- else -%}<p>Limited Warranty</p>
{%- endif -%}
`;
  return { "os26-cart-warranty": warranty, "os26-cart-bar": bar, "os26-cart-pairs": pairs, "os26-picks": picks, "os26-cart-notes": notes, "os26-cart-heading": heading, "os26-cart-pay": pay, "os26-cart-style": style };
}
