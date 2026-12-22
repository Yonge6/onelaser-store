/* scripts/upload-draft.sh against a made-up draft (gpt-review 12-22, blocked four times): it must never say "every changed file
   is in the draft" when it is not, never send half a change, and never write over somebody else's version. The "shopify"
   command is a stand-in that copies files between two temporary folders: nothing leaves this computer. */
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (spawnSync("zsh", ["-c", "true"]).status !== 0) { console.log("upload: no zsh on this computer, not checked"); process.exit(0); }
const T = mkdtempSync(join(tmpdir(), "os26-upload-")), fails = [];
try {
  const repo = join(T, "repo"), shop = join(T, "shop"), here = (f) => join(repo, "shopify-theme", f), there = (f) => join(shop, f);
  for (const d of ["assets", "snippets", "templates"]) { mkdirSync(here(d), { recursive: true }); mkdirSync(there(d), { recursive: true }); }
  mkdirSync(join(T, "bin"));
  writeFileSync(join(T, "bin/shopify"), `#!/bin/zsh
p=\${@[-1]}; only=(); while (( $# )); do [ "$1" = --only ] && only+=($2); [ "$1" = push ] && how=push; shift; done
[ -n "$LOSE" ] && [ "$how" = push ] && exit 0
for g in $only; do
  if [ "$how" = push ]; then cp $p/$g ${shop}/$g; elif [ -e ${shop}/$g ]; then mkdir -p $p/\${g:h}; cp ${shop}/$g $p/$g; fi
done; exit 0
`);
  chmodSync(join(T, "bin/shopify"), 0o755);
  writeFileSync(join(T, "u.sh"), readFileSync("scripts/upload-draft.sh", "utf8").replace(/^export PATH=.*$/m, `export PATH="${join(T, "bin")}:$PATH"`));
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: repo });
  const run = (what, code, { env = {}, only = [] } = {}) => {
    const r = spawnSync("zsh", [join(T, "u.sh"), ...only], { cwd: repo, encoding: "utf8", env: { ...process.env, PATH: `${process.execPath.replace(/\/node$/, "")}:${process.env.PATH}`, BASE: "HEAD", REPO: "", ...env } });
    if (r.status !== code) fails.push(`${what}: ends with ${r.status}, not ${code}\n    ${(r.stdout + r.stderr).trim().replace(/\n/g, "\n    ")}`);
  };
  const holds = (what, f, text) => { const now = existsSync(there(f)) ? readFileSync(there(f), "utf8") : null; if (now !== text) fails.push(`${what}: the draft holds ${JSON.stringify(now)} in ${f}, not ${JSON.stringify(text)}`); };

  writeFileSync(here("assets/a.js"), "a"); writeFileSync(here("templates/t.json"), '{"b":1,"a":[1]}'); writeFileSync(here("snippets/s.liquid"), "s");
  git("init", "-q", "."); git("add", "-A"); git("commit", "-qm", "a");
  writeFileSync(there("assets/a.js"), "a"); writeFileSync(there("snippets/s.liquid"), "s"); writeFileSync(there("templates/t.json"), '/* Shopify */ { "a": [1], "b": 1 }');
  writeFileSync(here("assets/a.js"), "b"); writeFileSync(here("templates/t.json"), '{"b":2,"a":[1]}'); writeFileSync(here("snippets/n.liquid"), "new");

  run("what was sent never arrived", 2, { env: { LOSE: "1" } });
  writeFileSync(there("assets/a.js"), "theirs");
  run("one file is somebody else's", 2);
  holds("one file is somebody else's", "snippets/n.liquid", null); holds("one file is somebody else's", "assets/a.js", "theirs");
  run("one file named", 0, { only: ["snippets/n.liquid"] }); holds("one file named", "snippets/n.liquid", "new");
  run("a name that did not change", 1, { only: ["snippets/zzz.liquid"] });
  writeFileSync(there("assets/a.js"), "a");
  run("everything", 0); holds("everything", "assets/a.js", "b"); holds("everything", "templates/t.json", '{"b":2,"a":[1]}');
  writeFileSync(there("templates/t.json"), '/* Shopify */ { "a": [1], "b": 2 }');
  run("a .json written Shopify's way", 0); holds("a .json written Shopify's way", "templates/t.json", '/* Shopify */ { "a": [1], "b": 2 }');
  writeFileSync(here("assets/a.js"), "a");
  run("a change taken back after it was sent", 0); holds("a change taken back after it was sent", "assets/a.js", "a");
  writeFileSync(there("assets/a.js"), "later");
  run("somebody works on that file since", 0); holds("somebody works on that file since", "assets/a.js", "later");
  run("that file named, somebody else's now", 2, { only: ["assets/a.js"] }); holds("that file named, somebody else's now", "assets/a.js", "later");
  renameSync(there("assets/a.js"), join(T, "gone-a"));
  run("that file named, taken out of the draft", 2, { only: ["assets/a.js"] }); holds("that file named, taken out of the draft", "assets/a.js", null);
  renameSync(join(T, "gone-a"), there("assets/a.js"));
  renameSync(here("snippets/n.liquid"), join(T, "gone-n")); writeFileSync(here("assets/a.js"), "a2"); writeFileSync(there("assets/a.js"), "a");
  run("a new file taken back beside another change", 2); holds("a new file taken back beside another change", "assets/a.js", "a2");
  renameSync(join(T, "gone-n"), here("snippets/n.liquid")); writeFileSync(here("assets/a.js"), "a");
  run("that change taken back too", 0);
  writeFileSync(here("snippets/s.liquid"), "s2"); renameSync(there("snippets/s.liquid"), join(T, "gone"));
  run("a file somebody took out of the draft", 2); holds("a file somebody took out of the draft", "snippets/s.liquid", null);
  run("a BASE that is no commit", 1, { env: { BASE: "nowhere" } });
} finally { rmSync(T, { recursive: true, force: true }); }
if (fails.length) { console.error(`upload: ${fails.length} problem(s) in scripts/upload-draft.sh\n- ${fails.join("\n- ")}`); process.exit(1); }
console.log("upload: scripts/upload-draft.sh tells the truth in every case tried, and leaves other people's work alone");
