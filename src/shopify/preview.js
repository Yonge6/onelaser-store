/* In a theme that is not live Shopify lays its own bar over the bottom 68px of the page (snippets/os26-preview-bar.liquid lifts ours above it).
   A buy or checkout button lying under it cannot be pressed, so there it counts as out of view, and our bar comes. 0 on the live store. */
export const previewBar = () => (window.Shopify?.theme && window.Shopify.theme.role !== "main" && !window.Shopify.designMode ? 68 : 0);
