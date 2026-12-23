#!/bin/zsh
# the same steps as "npm run theme" and the checks of "npm run build", side by side: checks before the theme build together,
# then the build, then the checks after it together. Usage: zsh scripts/theme-par.sh [repo]
export PATH="$HOME/.local/opt/node-v22.23.4-darwin-arm64/bin:$HOME/.local/bin:$PATH"
cd "${1:-.}" || exit 1; export PATH="$PWD/node_modules/.bin:$PATH"
D=$(mktemp -d) && [ -n "$D" ] && mkdir "$D/run" || { echo "no temporary folder"; exit 1; }
trap 'rm -rf "$D"' EXIT
L="$D/run"; bad=0; zmodload zsh/parameter || exit 1
run() { # commands from stdin, at most 8 at once: the next one starts as soon as one is done
  local n=0 c on=()
  while IFS= read -r c; do
    [ -z "$c" ] && continue
    ( eval "$c" > $L/$n.log 2>&1; echo $? > $L/$n.rc; echo "$c" > $L/$n.cmd ) &
    # jobstates, not $(jobs -r): in zsh a command substitution knows none of this shell's jobs, so nothing was held back
    n=$((n+1)); on=(${(M)jobstates:#running*}); while (( ${#on} >= 8 )); do sleep 0.05; on=(${(M)jobstates:#running*}); done
  done; wait
  for ((c = 0; c < n; c++)); do [ -s $L/$c.rc ] || { bad=1; echo "FAILED: step $((c+1)) of this round never finished"; }; done
  for f in $L/*.rc(N); do [ "$(cat $f)" = 0 ] || { bad=1; echo "FAILED: $(cat ${f%.rc}.cmd)"; tail -15 ${f%.rc}.log | cut -c1-300; }; done
  rm -f "${L:?}"/*(N)
}
read_steps() { node -e 'const s=require("./package.json").scripts[process.argv[1]];if(!s||!s.trim())throw Error("package.json has no script \""+process.argv[1]+"\"");console.log(s.split(/\s*&&\s*/).join("\n"))' $1; }
text=$(read_steps theme) && site=$(read_steps build) || { echo "the steps could not be read from $PWD/package.json: nothing was checked"; exit 1; }
steps=("${(@f)text}")
i=${steps[(i)*shopify-theme.mjs*]}
(( i <= ${#steps} )) || { echo "no shopify-theme.mjs in the theme script: nothing would be built"; exit 1; }
print -l $steps[1,i-1] > $L.a; { print -l $steps[i+1,-1]; } > $L.b
run < $L.a
[ $bad = 0 ] || { echo "a check before the build failed: the theme was not built"; exit 1; }
eval $steps[i] > $L.build 2>&1 || { echo "FAILED: build"; tail -20 $L.build; exit 1; }
run < $L.b
print -r -- "$site" | sort -u > $L.c
grep -vxFf <(cat $L.a $L.b) $L.c > $L.d
run < $L.d
[ $bad = 0 ] && echo "all ${#steps} theme steps and the site build passed"
exit $bad
