/* The theme build must not delete a picture that git could not bring back (review, 12-23): scripts/theme-pictures.mjs is run on a
   small repository of its own, and scripts/shopify-theme.mjs has to ask it before its first rmSync. Run by npm run theme. */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stopOnStrays, themePictures } from "./theme-pictures.mjs";

const fails = [], root = mkdtempSync(join(tmpdir(), "os26-pictures-")), out = "shopify-theme/assets";
try {
  const git = (...a) => execFileSync("git", ["-c", "user.name=check", "-c", "user.email=check@localhost", ...a], { cwd: root, stdio: "ignore" });
  const put = (f, text = "x") => { mkdirSync(join(root, f, ".."), { recursive: true }); writeFileSync(join(root, f), text); };
  const stopped = () => { try { stopOnStrays(out, themePictures(root), root); return ""; } catch (e) { return e.message; } };
  git("init", "-q");
  put("public/assets/front/a.webp"); put("src/shopify/spin/xrf/1.webp"); put(`${out}/os26-old.webp`); put(`${out}/team.webp`);
  git("add", "-A"); git("commit", "-qm", "x", "--no-gpg-sign");
  put(`${out}/os26-front-a.webp`); put(`${out}/os26-spin-xrf-1.webp`); put(`${out}/os26-part-new.js`); put(`${out}/team-2.webp`);
  if (stopped()) fails.push(`stops on files it makes itself or never clears: ${stopped()}`);
  for (const f of ["os26-demo.webp", "os26-演示 图.webp", "os26-clip.mp4"]) { put(`${out}/${f}`); if (!stopped().includes(f)) fails.push(`${f}, put there by hand, would be deleted without a word`); rmSync(join(root, out, f)); }
  put(`${out}/os26-old.webp`, "changed by hand"); if (!stopped().includes("os26-old.webp")) fails.push("a picture changed by hand and not committed would be deleted without a word");
} finally { rmSync(root, { recursive: true, force: true }); }
const build = readFileSync("scripts/shopify-theme.mjs", "utf8"), asks = build.search(/^stopOnStrays\(/m);
if (asks < 0 || asks > build.search(/rmSync\(/)) fails.push("scripts/shopify-theme.mjs has to call stopOnStrays() before it clears the folder");
if (fails.length) { console.error(fails.map((f) => "  " + f).join("\n")); process.exit(1); }
console.log("the theme build stops before it would delete a picture without a source");
