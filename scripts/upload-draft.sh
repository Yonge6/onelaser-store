#!/bin/zsh
# Usage: BASE=<commit last uploaded> zsh scripts/upload-draft.sh
# uploads theme files changed since $BASE to the shared draft, only where the draft still holds a version from this branch
export PATH="/Users/wdm0003/.local/opt/node-v22.23.4-darwin-arm64/bin:$HOME/.local/bin:$PATH"
cd "${REPO:-.}" || exit 1
W=$(mktemp -d); mkdir -p $W/draft $W/up/{assets,snippets,sections,templates,layout,config,locales}
a=(); files=()
for f in $(git diff --name-only $BASE -- shopify-theme); do g=${f#shopify-theme/}; files+=($g); a+=(--only $g); done
(( ${#files} )) || { echo "nothing to upload"; exit 0; }
shopify theme pull --store 8cdd52-e4.myshopify.com --theme 194680389666 --nodelete $a --path $W/draft > $W/pull.log 2>&1 || { tail -20 $W/pull.log; exit 1; }
b=()
for g in $files; do
  if cmp -s shopify-theme/$g $W/draft/$g; then echo "already there $g"; continue; fi
  mine=0; for c in $(git rev-list $BASE~1..HEAD); do git show "${c}:shopify-theme/$g" 2>/dev/null | cmp -s - $W/draft/$g && { mine=1; break; }; done
  if (( mine )); then cp shopify-theme/$g $W/up/$g; b+=(--only $g); echo "up $g"; else echo "SOMEONE ELSE'S in draft, left alone: $g"; fi
done
(( ${#b} )) || exit 0
shopify theme push --store 8cdd52-e4.myshopify.com --theme 194680389666 --nodelete $b --path $W/up 2>&1 | grep -iE "error|successfully|live"
