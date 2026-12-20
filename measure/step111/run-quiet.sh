#!/bin/sh
# Step 111 Part A(1): main against the series branch, quiet, 12 rounds a side, on the seahorse at 1e8 alone
# (-0.743643887037151 + 0.13182590420533i, inside share 8.3%): is the series slower there (step 110: 246.1 -> 254.2 ms,
# the branch's runs split 247 / 269), or was it noise? Serves main on 8195 and experiment-step108-series-ship on 8196
# (chunk-serve), runs final-rotate (host load written before every run), kills the servers. Read with
#   node scripts/view-ab.mjs <out dir> main sa --paired   and   node scripts/view-ab.mjs <out dir> sa main --paired
# Run it under the host suite lock:
#   node ~/agent-board/tools/suite-lock/suite-lock.js --label openmath -- sh measure/step111/run-quiet.sh <main dir> <branch dir> <out dir> [rounds = 12]
MAIN=$1 BR=$2 OUT=$3 R=${4:-12}
S=$(cd "$(dirname "$0")/../.." && pwd)/scripts
node "$S/chunk-serve.mjs" --port=8195 --root="$MAIN" & P1=$!
node "$S/chunk-serve.mjs" --port=8196 --root="$BR" & P2=$!
trap 'kill $P1 $P2 2>/dev/null' EXIT INT TERM
sleep 2
node "$S/final-rotate.mjs" "$OUT" "$R" \
  '?x=-0.743643887037151&y=0.13182590420533&z=100000000&md=22&mc=1.9&mt=1.4' \
  main=http://localhost:8195,--workers=4 sa=http://localhost:8196,--workers=4 -- --cpu=4 --headful
