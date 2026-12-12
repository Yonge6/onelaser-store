"""Average colour of the sheet in every material option's photo, written to src/data/swatches.json ({option id: "#rrggbb"}).
The material pages (src/pages/Supply.jsx) sort and group colours with it; the swatch itself is cut from the photo by
Shopify's image server. All MakerDepot pack photos of one material have the sheet in the same place (CUT, share of the picture).
Run by hand after new colours are added to the catalog: python3 scripts/build-swatches.py (needs Pillow)."""
import io, json, urllib.request
from PIL import Image
CUT = {"acrylic": (.52, .33, .22), "leatherette": (.66, .42, .2)}  # left, top, side: scripts/check-supplies.mjs compares it with CUT in src/data/supplies.js
H = {"User-Agent": "Mozilla/5.0", "Accept": "image/webp,image/jpeg"}
out = {}
for p in json.load(open("src/data/catalog.json"))["products"]:
    if p["kind"] != "material": continue
    for v in p["variants"]:
        if not v["image"]: print("no photo:", p["handle"], v["title"]); continue
        im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(v["image"] + "&width=300", headers=H)).read())).convert("RGB")
        w, h = im.size
        if w != h: print("not square, check the cut:", p["handle"], v["title"], im.size)
        x, y, s = CUT["leatherette" if "leatherette" in p["handle"] else "acrylic"]
        c = im.crop((int(x * w), int(y * h), int((x + s) * w), int((y + s) * h))).resize((1, 1), Image.BOX).getpixel((0, 0))
        out[v["id"]] = "#%02x%02x%02x" % c
json.dump(out, open("src/data/swatches.json", "w"), indent=0)
print(len(out), "colours")
