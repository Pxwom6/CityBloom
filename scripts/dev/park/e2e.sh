#!/bin/sh
# A browser test of the park on ports of its own (4274, 8874), beside whatever else runs: e2e.sh <out> <spec …>
# ENGINE=webkit runs it in Safari's engine; KEEP=1 uses the build that is there.
# (Named dist-…: the copy on the iMac leaves those alone when it is refreshed.)
out=$1; shift
sed -e 's/const PORT = 4174/const PORT = 4274/' -e 's/8787/8874/g' -e "s/dist-e2e/dist-e2e-k7/" playwright.config.ts > dist-k7.config.ts
sed -e "s#./playwright.config#./dist-k7.config#" -e "s#test-results-gpu#dist-results-k7#" playwright.gpu.config.ts > dist-k7gpu.config.ts
sed -e 's/const PORT = 4185/const PORT = 4275/' -e 's/8787/8874/g' -e "s/dist-e2e/dist-e2e-k7/" -e "s/test-results-webkit/dist-results-k7/" playwright.webkit.config.ts > dist-k7webkit.config.ts
[ -n "$KEEP" ] || VITE_RELAY_URL=ws://127.0.0.1:8874 npx vite build --mode test --base /CityBloom/ --outDir dist-e2e-k7 > /dev/null 2>&1
config=dist-k7gpu.config.ts
[ "$ENGINE" = webkit ] && config=dist-k7webkit.config.ts
npx playwright test -c $config "$@"
code=$?
mkdir -p "$out"; cp -R dist-results-k7 "$out/" 2>/dev/null
exit $code
