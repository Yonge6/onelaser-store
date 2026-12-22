/* Addresses of the store's pictures; plain functions, so scripts/check-supplies.mjs can try them. */

/** The address without the size it already asks for: a second width beside the first made a wrong request. */
export const bare = (src) => {
  const [file, query = ""] = src.split("?");
  const rest = query.split("&").filter((x) => x && !/^width=/.test(x));
  return rest.length ? `${file}?${rest.join("&")}` : file;
};

/** The picture at a given width, asked for once. */
export const sized = (src, width) => { const s = bare(src); return `${s}${s.includes("?") ? "&" : "?"}width=${width}`; };

/* Our store gives one and the same file under two addresses: cdn.shopify.com/s/files/1/0747/8748/7778/files/x and 1laser.com/cdn/shop/files/x. */
const sameFile = (src) => src.split("?")[0]
  .replace(/^(?:https?:)?\/\/cdn\.shopify\.com\/s\/files\/1\/0747\/8748\/7778\//, "/cdn/shop/")
  .replace(/^(?:https?:)?\/\/(?:www\.)?1laser\.com\//, "/");

/** Each picture once, in the order given; of two addresses of one file the first is kept. */
export const oncePerFile = (list) => {
  const had = new Set();
  return list.filter((src) => { const f = src && sameFile(src); return f && !had.has(f) && had.add(f); });
};
