#!/bin/sh
# (On the iMac, from the copy of the worktree) a browser test on ports of its own: e2e.sh <out> <spec …>
out=$1; shift
sed -e 's/const PORT = 4174/const PORT = 4274/' -e 's/8787/8874/g' -e "s/dist-e2e/dist-e2e-k7/" playwright.config.ts > playwright.k7.config.ts
sed -e "s#./playwright.config#./playwright.k7.config#" -e "s#test-results-gpu#test-results-k7#" playwright.gpu.config.ts > playwright.k7gpu.config.ts
npx vite build --mode test --base /CityBloom/ --outDir dist-e2e-k7 > /dev/null 2>&1
npx playwright test -c playwright.k7gpu.config.ts "$@"
code=$?
cp -R test-results-k7 "$out/" 2>/dev/null
exit $code
