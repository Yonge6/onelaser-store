/* The old theme's cart drawer (snippets/cart-drawer.liquid, the team's file) with the cart drawer design the user chose
   on 2026-12-11: a heading that says what just happened, "Pairs well with it" with one-tap Add, the shipping and returns
   lines under the total, the quick-pay buttons and "View cart" under Check out. The drawer keeps everything it had
   (quantities, savings, gift labels, trust badges, Affirm). These snippets are rendered from it (theme-patches/README.md);
   src/shopify/oldtheme.js switches the heading and runs the Add buttons. Written by scripts/shopify-theme.mjs. */

const ICON = {
  check: '<svg class="os26-cd-ok" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1a7f43"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  truck: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 6h11v9H3zM14 9h4l3 3v3h-7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="7" cy="17" r="1.8" fill="#fff" stroke="currentColor" stroke-width="1.6"/><circle cx="17" cy="17" r="1.8" fill="#fff" stroke="currentColor" stroke-width="1.6"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

/** { snippet name: Liquid } for the drawer. drawer = draw().drawer (src/shopify/ssr.jsx); machines = the catalog's machines. */
export function cartSnippets(drawer, machines) {
  const { addOns, first, returns, process, finalSale } = drawer;
  const finalList = finalSale.join(",");
  // each family's list: the rotary, LightBurn and training first (when the family has them), then the rest in order
  // Not offered as a one-tap add next to a lone machine: the conveyor feeder needs the Base Boost riser installed first
  // (its product page), so it is chosen on its page, not in the drawer.
  const NEEDS_MORE = ["onelaser-automatic-conveyor-feeder"];
  const lists = Object.fromEntries(Object.entries(addOns).map(([fam, all]) => {
    const hs = all.filter((h) => !NEEDS_MORE.includes(h));
    return [fam, [...first.filter((h) => hs.includes(h)), ...hs.filter((h) => !first.includes(h))]];
  }));
  const byFamily = {};
  for (const [h, fam] of [...machines.map((m) => [m.handle, m.family]), ...Object.entries(drawer.machines)]) {
    if (!lists[fam]) throw new Error(`theme build: machine "${h}" is in family "${fam}", which has no add-on list in addOns (src/data/site.js).`);
    (byFamily[fam] ||= []).push(h);
  }
  const common = first.filter((h) => !/rotary/.test(h)); // LightBurn and training fit every machine
  const when = Object.entries(byFamily).map(([fam, hs]) => `    when ${hs.map((h) => `'${h}'`).join(", ")}\n      assign os26_want = os26_want | append: ',${lists[fam].join(",")}'`).join("\n");

  const pairs = `{%- liquid
  assign os26_want = ''
  assign os26_have = ','
  for item in cart.items
    assign os26_have = os26_have | append: item.product.handle | append: ','
    case item.product.handle
${when}
    else
      if item.product.type == 'Laser'
        assign os26_want = os26_want | append: ',${common.join(",")}'
      endif
    endcase
  endfor
  assign os26_list = os26_want | remove_first: ',' | split: ','
  assign os26_seen = ','
  assign os26_shown = 0
-%}
{%- if os26_want != blank -%}
  {%- capture os26_items -%}
    {%- for h in os26_list -%}
      {%- if os26_shown >= 3 -%}{%- break -%}{%- endif -%}
      {%- assign os26_key = h | prepend: ',' | append: ',' -%}
      {%- if os26_have contains os26_key or os26_seen contains os26_key -%}{%- continue -%}{%- endif -%}
      {%- assign os26_seen = os26_seen | append: h | append: ',' -%}
      {%- assign p = all_products[h] -%}
      {%- if p.id == blank or p.available == false -%}{%- continue -%}{%- endif -%}
      {%- assign v = p.selected_or_first_available_variant -%}
      {%- assign os26_shown = os26_shown | plus: 1 -%}
      {%- assign os26_img = v.featured_image | default: p.featured_image -%}
      <li class="os26-cd-pair">
        <a class="os26-cd-pair-img" href="{{ p.url }}" tabindex="-1" aria-hidden="true">{%- if os26_img -%}{{ os26_img | image_url: width: 160 | image_tag: loading: 'lazy', width: 56, height: 56, alt: '' }}{%- endif -%}</a>
        <span class="os26-cd-pair-text"><a href="{{ p.url }}">{{ p.title | escape }}</a><span class="os26-cd-pair-price">{{ v.price | money }}{% if v.compare_at_price > v.price %} <s>{{ v.compare_at_price | money }}</s>{% endif %}</span></span>
        <button type="button" class="os26-cd-add" data-os26-pair="{{ v.id }}" data-os26-handle="{{ p.handle }}">Add</button>
      </li>
    {%- endfor -%}
  {%- endcapture -%}
  {%- if os26_shown > 0 -%}
    <div class="os26-cd-pairs"><p class="os26-cd-pairs-h">Pairs well with your machine</p><ul role="list">{{ os26_items }}</ul></div>
  {%- endif -%}
{%- endif -%}
`;

  /* Returns: the Refund Policy's "Software and other related services purchases are final and non-refundable", so the
     30-day line is shown only when something returnable is in the cart, and final-sale items are named as such. */
  const notes = `{%- liquid
  assign os26_machine = false
  assign os26_back = false
  assign os26_final = false
  assign os26_final_list = ',${finalList},'
  for item in cart.items
    if item.product.type == 'Laser'
      assign os26_machine = true
    endif
    assign os26_key = ',' | append: item.product.handle | append: ','
    if os26_final_list contains os26_key or item.product.type == 'Consultation'
      assign os26_final = true
    elsif item.product.gift_card? == false
      assign os26_back = true
    endif
  endfor
-%}
{%- if cart != empty -%}
<div class="os26-cd-notes">
  <p>${ICON.truck}<span><span>Shipping is calculated from your address at checkout. Orders are processed in ${process[0]}–${process[1]} business days.</span>{% if os26_machine %} <span>Someone must be there to receive and inspect the delivery.</span>{% endif %}</span></p>
  {%- if os26_back or os26_final -%}
  <p>${ICON.back}<span>{% if os26_back %}<span>${returns}</span>{% endif %}{% if os26_final %} <span>Software and services are final sale.</span>{% endif %} <a href="{{ shop.refund_policy.url | default: '/policies/refund-policy' }}">Return policy</a></span></p>
  {%- endif -%}
</div>
{%- endif -%}
`;

  const heading = `<span class="os26-cd-added">${ICON.check}Added to your cart</span><span class="os26-cd-title">{{ 'sections.cart.title' | t }}</span>`;

  const pay = `{%- if cart != empty -%}
  {%- if additional_checkout_buttons -%}<div class="os26-cd-wallets additional-checkout-buttons">{{ content_for_additional_checkout_buttons }}</div>{%- endif -%}
  <a class="os26-cd-view" href="{{ routes.cart_url }}">View cart</a>
{%- endif -%}
`;

  const style = `<style>
  cart-drawer .drawer__heading{display:flex;align-items:center;gap:10px;font-weight:700}
  cart-drawer.os26-adding :is([name="checkout"],.os26-cd-wallets,.cart__dynamic-checkout-buttons,.os26-cd-view){pointer-events:none;opacity:.45}
  cart-drawer.os26-adding :is(quantity-input,cart-remove-button){pointer-events:none;opacity:.6}
  cart-drawer .os26-cd-added{display:none;align-items:center;gap:10px}
  cart-drawer.os26-added .os26-cd-added{display:inline-flex}
  cart-drawer.os26-added .os26-cd-title{display:none}
  cart-drawer .os26-cd-ok{flex:none}
  cart-drawer .os26-cd-pairs{margin:6px 0 18px}
  cart-drawer .os26-cd-pairs-h{margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:rgba(18,18,18,.7)}
  cart-drawer .os26-cd-pairs ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}
  cart-drawer .os26-cd-pair{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid rgba(18,18,18,.1);border-radius:12px;background:#fff}
  cart-drawer .os26-cd-pair-img{flex:none;width:56px;height:56px;border-radius:8px;background:#f4f4f4;overflow:hidden;display:block}
  cart-drawer .os26-cd-pair-img img{width:100%;height:100%;object-fit:contain;display:block}
  cart-drawer .os26-cd-pair-text{flex:1;min-width:0;display:grid;gap:2px}
  cart-drawer .os26-cd-pair-text a{color:#121212;font-size:14px;font-weight:600;line-height:1.3;text-decoration:none;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  cart-drawer .os26-cd-pair-text a:hover{text-decoration:underline}
  cart-drawer .os26-cd-pair-price{font-size:13px;color:rgba(18,18,18,.7)}
  cart-drawer .os26-cd-pair-price s{margin-left:4px;color:rgba(18,18,18,.45)}
  cart-drawer .os26-cd-add{flex:none;min-width:64px;padding:8px 16px;border:1.5px solid #121212;border-radius:999px;background:#fff;color:#121212;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
  cart-drawer .os26-cd-add:hover{background:#121212;color:#fff}
  cart-drawer .os26-cd-add[aria-busy="true"]{opacity:.5;cursor:progress}
  cart-drawer .os26-cd-notes{margin:10px 0 0;display:grid;gap:6px}
  cart-drawer .os26-cd-notes p{display:flex;gap:8px;align-items:flex-start;margin:0;font-size:12.5px;line-height:1.45;color:rgba(18,18,18,.72)}
  cart-drawer .os26-cd-notes svg{flex:none;margin-top:1px}
  cart-drawer .os26-cd-notes a{color:inherit;text-decoration:underline}
  cart-drawer .os26-cd-wallets{margin-top:10px;--shopify-accelerated-checkout-button-border-radius:999px;--shopify-accelerated-checkout-row-gap:8px}
  cart-drawer .os26-cd-view{display:block;margin:12px auto 0;text-align:center;font-size:14px;font-weight:600;color:#121212;text-decoration:underline}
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
    cart-drawer .os26-cd-bar .button{flex:1;min-height:46px;margin:0}
  }
</style>
`;
  // the phones' bottom bar (see the style): the same Check out as the footer's, a submit of the drawer's form
  const bar = `{%- if cart != empty -%}
<div class="os26-cd-bar"><span class="os26-cd-bar-total"><small>Total</small><b>{{ cart.total_price | money }}</b></span><button type="submit" name="checkout" form="CartDrawer-Form" class="cart__checkout-button button">{{ 'sections.cart.checkout' | t }}</button></div>
{%- endif -%}
`;
  return { "os26-cart-bar": bar, "os26-cart-pairs": pairs, "os26-cart-notes": notes, "os26-cart-heading": heading, "os26-cart-pay": pay, "os26-cart-style": style };
}
