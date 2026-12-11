/* OneLaser blocks on the thank-you page (the design's "OneLaser app block"s): what happens next, the crate checklist,
   getting ready, and help from an engineer. Shown only when the order has a machine; the words come from content.js.
   Checkout styling comes from the store's checkout branding, so there are no colours here: the design's black help card
   is a subdued box. */
import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { plan, TRAINING_HANDLE, SITE } from "./content.js";

export default async () => {
  render(<Extension />, document.body);
};

function useTrainingPrice(wanted) {
  const [price, setPrice] = useState(null);
  useEffect(() => {
    if (!wanted) return;
    shopify
      .query(`query ($h: String!) { product(handle: $h) { availableForSale priceRange { minVariantPrice { amount currencyCode } } } }`, { variables: { h: TRAINING_HANDLE } })
      .then(({ data }) => {
        const p = data?.product;
        if (!p?.availableForSale) return setPrice(false);
        const m = p.priceRange.minVariantPrice;
        setPrice(shopify.i18n.formatCurrency(Number(m.amount), { currency: m.currencyCode }));
      })
      .catch(() => setPrice(false));
  }, [wanted]);
  return price;
}

function Extension() {
  const p = plan(shopify.lines.value, shopify.shippingAddress?.value);
  const price = useTrainingPrice(Boolean(p?.help.training));
  if (!p) return null;
  return (
    <s-stack gap="large-200">
      <Timeline p={p} />
      <Checklist items={p.inspect} />
      <Ready items={p.ready} />
      <Help help={p.help} price={price} />
    </s-stack>
  );
}

const Dot = ({ icon, strong }) => (
  <s-box padding="small-200" borderRadius="max" border={strong ? "none" : "base"} background={strong ? "base" : "transparent"}>
    <s-icon type={icon} tone={strong ? "success" : "auto"} />
  </s-box>
);

function Timeline({ p }) {
  return (
    <s-section heading={p.title}>
      <s-stack gap="base">
        <s-text color="subdued">{p.lead}</s-text>
        <s-text color="subdued">
          Your order confirmation email has your order's details. Timing rules: <s-link href={p.policy[0][0]}>{p.policy[0][1]}</s-link> and{" "}
          <s-link href={p.policy[1][0]}>{p.policy[1][1]}</s-link>.
        </s-text>
        {p.steps.map((s) => (
          <s-grid gridTemplateColumns="auto 1fr" columnGap="base" alignItems="start" key={s.title}>
            <Dot icon={s.icon} strong={s.done} />
            <s-stack gap="small-300">
              <s-stack direction="inline" justifyContent="space-between" gap="small-200">
                <s-text type="strong">{s.title}</s-text>
                {s.when ? <s-text color="subdued">{s.when}</s-text> : null}
              </s-stack>
              <s-text color="subdued">{s.text}</s-text>
            </s-stack>
          </s-grid>
        ))}
      </s-stack>
    </s-section>
  );
}

function Checklist({ items }) {
  return (
    <s-box padding="base" borderRadius="large" background="subdued">
      <s-stack gap="base">
        <s-stack direction="inline" gap="small-200" alignItems="center">
          <s-icon type="alert-triangle" tone="warning" />
          <s-heading>Before you sign for the crate</s-heading>
        </s-stack>
        <s-grid gridTemplateColumns="1fr 1fr" gap="base">
          {items.map((i) => (
            <s-grid gridTemplateColumns="auto 1fr" columnGap="small-200" key={i.title}>
              <s-icon type={i.icon} />
              <s-stack gap="small-400">
                <s-text type="strong">{i.title}</s-text>
                <s-text color="subdued">{i.text}</s-text>
              </s-stack>
            </s-grid>
          ))}
        </s-grid>
      </s-stack>
    </s-box>
  );
}

function Ready({ items }) {
  return (
    <s-section heading="Get ready while you wait">
      <s-grid gridTemplateColumns="1fr 1fr" gap="base">
        {items.map((i) => (
          <s-box padding="base" borderRadius="large" border="base" key={i.title}>
            <s-stack gap="small-200">
              <s-icon type={i.icon} />
              <s-text type="strong">{i.title}</s-text>
              <s-text color="subdued">{i.text}</s-text>
              {i.link ? (
                <s-link href={i.link[0]} target={i.external ? "_blank" : "auto"}>
                  {i.link[1]}
                </s-link>
              ) : null}
              {(i.links || []).map(([href, label]) => (
                <s-link href={href} key={href}>
                  {label}
                </s-link>
              ))}
            </s-stack>
          </s-box>
        ))}
      </s-grid>
    </s-section>
  );
}

function Help({ help, price }) {
  return (
    <s-box padding="large-100" borderRadius="large" background="subdued">
      <s-stack gap="base">
        <s-heading>{help.title}</s-heading>
        <s-text color="subdued">{help.text}</s-text>
        <s-stack direction="inline" gap="base">
          <s-button variant="primary" href={help.contact}>
            Talk to an engineer
          </s-button>
          <s-button variant="secondary" href={help.phone.href}>
            Call {help.phone.label}
          </s-button>
        </s-stack>
        <s-text color="subdued">
          Or email <s-link href={`mailto:${help.email}`}>{help.email}</s-link>
        </s-text>
        {help.warranty ? (
          <>
            <s-divider />
            <s-stack direction="inline" gap="small-200" alignItems="center">
              <s-icon type="check-circle" />
              <s-text>{help.warranty}</s-text>
            </s-stack>
          </>
        ) : null}
        {help.training && price ? (
          <s-link href={`${SITE}/products/${TRAINING_HANDLE}`}>Want a guided first session? Add 1-on-1 engineer training · {price}</s-link>
        ) : null}
      </s-stack>
    </s-box>
  );
}
