#!/bin/sh
# A browser test of the park on ports of its own (4274, 8874), beside whatever else runs: e2e.sh <out> <spec …>
# (Named dist-…: the copy on the iMac leaves those alone when it is refreshed.)
out=$1; shift
sed -e 's/const PORT = 4174/const PORT = 4274/' -e 's/8787/8874/g' -e "s/dist-e2e/dist-e2e-k7/" playwright.config.ts > dist-k7.config.ts
sed -e "s#./playwright.config#./dist-k7.config#" -e "s#test-results-gpu#dist-results-k7#" playwright.gpu.config.ts > dist-k7gpu.config.ts
npx vite build --mode test --base /CityBloom/ --outDir dist-e2e-k7 > /dev/null 2>&1
npx playwright test -c dist-k7gpu.config.ts "$@"
code=$?
cp -R dist-results-k7 "$out/" 2>/dev/null
exit $code
