#!/bin/zsh
# Usage: BASE=<commit last uploaded> zsh scripts/upload-draft.sh
# Uploads the theme files changed since $BASE to the shared draft, only where the draft still holds a version of this branch
# (one of its commits, or something this script uploaded from this branch before it was committed).
# Ends with 0 only when every changed file is in the draft.
export PATH="$HOME/.local/opt/node-v22.23.4-darwin-arm64/bin:$HOME/.local/bin:$PATH"
STORE=8cdd52-e4.myshopify.com THEME=194680389666
cd "${REPO:-.}" || exit 1
git rev-parse --verify -q "${BASE:?set BASE to the commit last uploaded}^{commit}" > /dev/null || { echo "BASE=$BASE is not a commit here; nothing was uploaded"; exit 1; }
branch=$(git symbolic-ref -q --short HEAD) || { echo "not on a branch; nothing was uploaded"; exit 1; }
list=$(git diff --name-status --no-renames $BASE -- shopify-theme) || { echo "git diff failed; nothing was uploaded"; exit 1; }
# a new file git does not follow yet is part of the change too
new=$(git ls-files --others --exclude-standard -- shopify-theme) || { echo "git ls-files failed; nothing was uploaded"; exit 1; }
for f in ${(f)new}; do list+=$'\nA\t'"$f"; done
W=$(mktemp -d) && [ -n "$W" ] || exit 1
trap 'rm -rf "$W"' EXIT
mkdir -p $W/draft $W/up/{assets,snippets,sections,templates,layout,config,locales} || exit 1
a=(); files=(); left=0
while IFS=$'\t' read -r how f; do
  [ -z "$f" ] && continue
  g=${f#shopify-theme/}
  if [ "$how" = D ]; then echo "removed here, still in the draft (take it out by hand): $g"; left=1; else files+=($g); a+=(--only $g); fi
done <<< "$list"
(( ${#files} )) || { echo "nothing to upload"; exit $left; }
shopify theme pull --store $STORE --theme $THEME --nodelete $a --path $W/draft > $W/pull.log 2>&1 || { tail -20 $W/pull.log; exit 1; }
# what was uploaded from this branch to this theme, also when it was never committed
mark="$(git rev-parse --git-common-dir)/os26-uploaded-$THEME-${branch//\//_}"; touch "$mark" || exit 1
b=()
for g in $files; do
  if cmp -s shopify-theme/$g $W/draft/$g; then echo "already there $g"; continue; fi
  mine=0
  if [ ! -e $W/draft/$g ]; then mine=1
  elif grep -qxF "$(git hash-object $W/draft/$g) $g" "$mark"; then mine=1
  else for c in $(git rev-parse $BASE) $(git rev-list $BASE..HEAD); do git show "${c}:shopify-theme/$g" 2>/dev/null | cmp -s - $W/draft/$g && { mine=1; break; }; done; fi
  if (( mine )); then cp shopify-theme/$g $W/up/$g || exit 1; b+=(--only $g); echo "up $g"; else echo "SOMEONE ELSE'S in draft, left alone: $g"; left=1; fi
done
if (( ${#b} )); then
  shopify theme push --store $STORE --theme $THEME --nodelete $b --path $W/up > $W/push.log 2>&1 || { tail -20 $W/push.log; exit 1; }
  # read back what the draft holds now; Shopify may write a .json file in its own way, so for those only their being there counts
  mkdir -p $W/after && shopify theme pull --store $STORE --theme $THEME --nodelete $b --path $W/after > $W/after.log 2>&1 || { tail -20 $W/after.log; echo "sent, but could not be read back"; exit 1; }
  for g in $b; do
    [[ $g == --only ]] && continue
    if [ ! -e $W/after/$g ] || { [[ $g != *.json ]] && ! cmp -s $W/up/$g $W/after/$g; }; then echo "NOT in the draft as sent: $g"; left=1; continue; fi
    echo "$(git hash-object $W/up/$g) $g" >> "$mark"
  done
fi
(( left )) && { echo "NOT everything is in the draft, see above"; exit 2; }
echo "every changed file is in the draft"
