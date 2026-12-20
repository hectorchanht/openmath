#!/bin/sh
# Step 109 Part A(1): main against the series branch, 12 rounds a side with four `yes` hogs, as steps 99–100 / 108.
# Serves main on 8195 and experiment-step108-series-ship on 8196 (chunk-serve), starts four `yes` hogs, runs final-rotate
# (which writes the host load before every run), then kills the hogs and the servers. Run it under the host suite lock:
#   node ~/agent-board/tools/suite-lock/suite-lock.js --label openmath -- sh measure/step109/run-hogs.sh <main dir> <branch dir> <out dir> [rounds = 12]
MAIN=$1 BR=$2 OUT=$3 R=${4:-12}
S=$(cd "$(dirname "$0")/../.." && pwd)/scripts
node "$S/chunk-serve.mjs" --port=8195 --root="$MAIN" & P1=$!
node "$S/chunk-serve.mjs" --port=8196 --root="$BR" & P2=$!
yes > /dev/null & H1=$!; yes > /dev/null & H2=$!; yes > /dev/null & H3=$!; yes > /dev/null & H4=$!
trap 'kill $H1 $H2 $H3 $H4 $P1 $P2 2>/dev/null' EXIT INT TERM
sleep 2
node "$S/final-rotate.mjs" "$OUT" "$R" \
  '?x=-0.743643887037151&y=0.13182590420533&z=100000000&md=22&mc=1.9&mt=1.4,?x=0.36636298342276435&y=0.5915337732614453&z=10000000&md=22&mc=1.9&mt=1.4,?x=0.001643721971153&y=-0.822467633298876&z=300000000&md=22&mc=1.9&mt=1.4' \
  main=http://localhost:8195,--workers=4 sa=http://localhost:8196,--workers=4 -- --cpu=4 --headful
