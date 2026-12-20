#!/bin/sh
# Step 110 Part A(2): main against the series branch, quiet, 6 rounds a side, on a minibrot view past the line (the period-273
# nucleus -0.7436450294784605 + 0.1318257612738192i at 1e8: inside share 4.9%, between the seahorse's 8.3% and the edge
# views' 0; N 71) with the seahorse at 1e8 and 0.3664 + 0.5915i at 1e7 as anchors in the same rounds. Serves main on 8195 and
# experiment-step108-series-ship on 8196 (chunk-serve), runs final-rotate (host load written before every run), kills the
# servers. Run it under the host suite lock:
#   node ~/agent-board/tools/suite-lock/suite-lock.js --label openmath -- sh measure/step110/run-quiet.sh <main dir> <branch dir> <out dir> [rounds = 6]
MAIN=$1 BR=$2 OUT=$3 R=${4:-6}
S=$(cd "$(dirname "$0")/../.." && pwd)/scripts
node "$S/chunk-serve.mjs" --port=8195 --root="$MAIN" & P1=$!
node "$S/chunk-serve.mjs" --port=8196 --root="$BR" & P2=$!
trap 'kill $P1 $P2 2>/dev/null' EXIT INT TERM
sleep 2
node "$S/final-rotate.mjs" "$OUT" "$R" \
  '?x=-0.7436450294784605&y=0.1318257612738192&z=100000000&md=22&mc=1.9&mt=1.4,?x=-0.743643887037151&y=0.13182590420533&z=100000000&md=22&mc=1.9&mt=1.4,?x=0.36636298342276435&y=0.5915337732614453&z=10000000&md=22&mc=1.9&mt=1.4' \
  main=http://localhost:8195,--workers=4 sa=http://localhost:8196,--workers=4 -- --cpu=4 --headful
