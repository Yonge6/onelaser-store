#!/bin/zsh
# the same steps as "npm run theme" and the checks of "npm run build", side by side: checks before the theme build together,
# then the build, then the checks after it together. Usage: zsh scripts/theme-par.sh [repo]
export PATH="$HOME/.local/opt/node-v22.23.4-darwin-arm64/bin:$HOME/.local/bin:$PATH"
cd "${1:-.}" || exit 1; export PATH="$PWD/node_modules/.bin:$PATH"
D=$(mktemp -d) && [ -n "$D" ] && mkdir "$D/run" || { echo "no temporary folder"; exit 1; }
trap 'rm -rf "$D"' EXIT
L="$D/run"; bad=0
run() { # commands from stdin, at most 6 at once
  local n=0 c pids=() names=()
  while IFS= read -r c; do
    [ -z "$c" ] && continue
    ( eval "$c" > $L/$n.log 2>&1; echo $? > $L/$n.rc; echo "$c" > $L/$n.cmd ) &
    n=$((n+1)); (( n % 6 == 0 )) && wait
  done; wait
  for f in $L/*.rc(N); do [ "$(cat $f)" = 0 ] || { bad=1; echo "FAILED: $(cat ${f%.rc}.cmd)"; tail -15 ${f%.rc}.log | cut -c1-300; }; done
  rm -f "${L:?}"/*(N)
}
steps=("${(@f)$(node -e 'const s=require("./package.json").scripts;console.log(s.theme.split(/\s*&&\s*/).join("\n"))')}")
i=${steps[(i)*shopify-theme.mjs*]}
print -l $steps[1,i-1] > $L.a; { print -l $steps[i+1,-1]; } > $L.b
run < $L.a
[ $bad = 0 ] || { echo "a check before the build failed: the theme was not built"; exit 1; }
eval $steps[i] > $L.build 2>&1 || { echo "FAILED: build"; tail -20 $L.build; exit 1; }
run < $L.b
node -e 'const s=require("./package.json").scripts;console.log(s.build.split(/\s*&&\s*/).join("\n"))' | sort -u > $L.c
grep -vxFf <(cat $L.a $L.b) $L.c > $L.d
run < $L.d
[ $bad = 0 ] && echo "all ${#steps} theme steps and the site build passed"
exit $bad
