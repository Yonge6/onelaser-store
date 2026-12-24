#!/bin/zsh
# Usage: BASE=<commit last uploaded> zsh scripts/upload-draft.sh [assets/os26-app.js ...]
# Uploads the theme files changed since $BASE to the shared draft (with names given: only those of them). Everything is
# checked first: when the draft holds somebody else's version of even one file, nothing is sent, because a new script beside
# an old template breaks the page. "Ours" is a version from one of this branch's commits, or one this script uploaded from
# this branch before it was committed. A file removed here but still in the draft does not hold the rest back: taking it out first
# would leave the draft's old pages asking for a file that is gone. It is named, and the script does not end with 0. Ends with 0 only when every changed file is in the draft, read back and compared.
export PATH="$HOME/.local/opt/node-v22.23.4-darwin-arm64/bin:$HOME/.local/bin:$PATH"
STORE=8cdd52-e4.myshopify.com THEME=194680389666
cd "${REPO:-.}" || exit 1
git rev-parse --verify -q "${BASE:?set BASE to the commit last uploaded}^{commit}" > /dev/null || { echo "BASE=$BASE is not a commit here; nothing was uploaded"; exit 1; }
branch=$(git symbolic-ref -q --short HEAD) || { echo "not on a branch; nothing was uploaded"; exit 1; }
list=$(git diff --name-status --no-renames $BASE -- shopify-theme) || { echo "git diff failed; nothing was uploaded"; exit 1; }
# a new file git does not follow yet is part of the change too
new=$(git ls-files --others --exclude-standard -- shopify-theme) || { echo "git ls-files failed; nothing was uploaded"; exit 1; }
for f in ${(f)new}; do list+=$'\nA\t'"$f"; done
# a build that stopped half way leaves the theme folder with hundreds of files gone (12-23: it was sent like that once)
gone=$(print -r -- "$list" | grep -c '^D')
[ "$gone" -gt 20 ] && { echo "$gone theme files are gone here: the build did not finish. Run scripts/theme-par.sh until it says all steps passed; nothing was uploaded"; exit 1; }
W=$(mktemp -d) && [ -n "$W" ] || exit 1
trap 'rm -rf "$W"' EXIT
mkdir -p $W/draft $W/after $W/up/{assets,snippets,sections,templates,layout,config,locales} || exit 1

# what a file says, from stdin: Shopify writes a .json file in its own way (a comment on top, other spacing), so for those the content counts
sum() {
  if [[ $1 == *.json ]]; then
    node -e 'const s=require("fs").readFileSync(0,"utf8");const o=(v)=>Array.isArray(v)?v.map(o):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map((k)=>[k,o(v[k])])):v;let r=s;try{r="json:"+JSON.stringify(o(JSON.parse(s.replace(/^\s*\/\*[^]*?\*\//,""))))}catch{}process.stdout.write(r)' | git hash-object --stdin
  else git hash-object --stdin; fi
}

a=(); files=(); left=0; stop=0
while IFS=$'\t' read -r how f; do
  [ -z "$f" ] && continue
  g=${f#shopify-theme/}
  (( $# )) && [ -z "${(M)@:#$g}" ] && continue
  if [ "$how" = D ]; then echo "removed here, still in the draft (take it out by hand): $g"; left=1; else files+=($g); a+=(--only $g); fi
done <<< "$list"
# what was uploaded from this branch to this theme, also when it was never committed
mark="$(git rev-parse --git-common-dir)/os26-uploaded-$THEME-${branch//\//_}"; touch "$mark" || exit 1
# a file sent earlier and then put back as it was is no change any more, but the draft may still hold what was sent
back=()
for g in ${(u)${(f)"$(cut -d' ' -f2- "$mark")"}}; do
  (( ${files[(Ie)$g]} )) || { (( $# )) && ! (( ${@[(Ie)$g]} )); } && continue
  back+=($g); files+=($g); a+=(--only $g)
done
for g in "$@"; do (( ${files[(Ie)$g]} )) || { echo "$g is not among the files changed since $BASE; nothing was uploaded"; exit 1; }; done
(( ${#files} )) || { echo "nothing to upload"; exit $left; }
shopify theme pull --store $STORE --theme $THEME --nodelete $a --path $W/draft > $W/pull.log 2>&1 || { tail -20 $W/pull.log; exit 1; }

b=()
for g in $files; do
  if (( ${back[(Ie)$g]} )); then
    if [ ! -e $W/draft/$g ]; then # named on the command line: "in the draft" may not be said of a file that is gone there
      (( $# )) && [ -e shopify-theme/$g ] && { echo "TAKEN OUT of the draft by somebody: $g"; stop=1; }
      continue
    fi
    there=$(sum $g < $W/draft/$g)
    if [ ! -e shopify-theme/$g ]; then grep -qxF "$there $g" "$mark" && { echo "sent earlier and gone here, still in the draft (take it out by hand): $g"; left=1; }
    elif [ "$there" != "$(sum $g < shopify-theme/$g)" ] && grep -qxF "$there $g" "$mark"; then
      b+=(--only $g); echo "put back $g"
    elif (( $# )) && [ "$there" != "$(sum $g < shopify-theme/$g)" ]; then echo "SOMEONE ELSE'S in the draft: $g"; stop=1
    fi
    continue # anything else is somebody's later work on a file this branch no longer changes
  fi
  if [ ! -e $W/draft/$g ]; then
    if git cat-file -e "${BASE}:shopify-theme/$g" 2> /dev/null; then echo "TAKEN OUT of the draft by somebody: $g"; stop=1; else b+=(--only $g); echo "new $g"; fi
    continue
  fi
  there=$(sum $g < $W/draft/$g)
  if [ "$there" = "$(sum $g < shopify-theme/$g)" ]; then echo "already there $g"; continue; fi
  ours=0
  if grep -qxF "$there $g" "$mark"; then ours=1
  else
    blobs=(); for c in $(git rev-parse $BASE) $(git rev-list $BASE..HEAD); do blobs+=($(git rev-parse -q --verify "${c}:shopify-theme/$g")); done
    for x in ${(u)blobs}; do [ "$(git cat-file blob $x | sum $g)" = "$there" ] && { ours=1; break; }; done
  fi
  if (( ours )); then b+=(--only $g); echo "change $g"; else echo "SOMEONE ELSE'S in the draft: $g"; stop=1; fi
done
(( stop )) && { echo "NOTHING was uploaded: bring those versions into this branch first, or name the files to upload"; exit 2; }
if (( ${#b} )); then
  for g in $b; do [[ $g == --only ]] || cp shopify-theme/$g $W/up/$g || exit 1; done
  shopify theme push --store $STORE --theme $THEME --nodelete $b --path $W/up > $W/push.log 2>&1 || { tail -20 $W/push.log; exit 1; }
  shopify theme pull --store $STORE --theme $THEME --nodelete $b --path $W/after > $W/after.log 2>&1 || { tail -20 $W/after.log; echo "sent, but could not be read back"; exit 1; }
  for g in $b; do
    [[ $g == --only ]] && continue
    if [ ! -e $W/after/$g ] || [ "$(sum $g < $W/after/$g)" != "$(sum $g < $W/up/$g)" ]; then echo "NOT in the draft as sent: $g"; left=1; continue; fi
    echo "$(sum $g < $W/after/$g) $g" >> "$mark"
  done
fi
(( left )) && { echo "NOT everything is in the draft, see above"; exit 2; }
(( $# )) && { echo "the files named are in the draft"; exit 0; }
echo "every changed file is in the draft"
