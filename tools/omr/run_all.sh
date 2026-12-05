#!/usr/bin/env bash
# Regenerates the synthetic photos of the real printed sheet and runs the accuracy bench.
# needs: playwright (node), python3 with opencv-python + numpy, a running server on $URL (default http://localhost:8770/).
set -e
cd "$(dirname "$0")/../.."
OUT=${OMR_DIR:-/tmp/omr}; URLB=${URL:-http://localhost:8770/}
NODE_PATH=$(npm root -g) node tools/omr/render_sheet.js "$OUT" "$URLB"
rm -rf "$OUT/ph"; for lv in clean normal hard rot lowres; do for cfg in k4 k5 k6 k8 odd; do python3 tools/omr/synth.py "$OUT" "$OUT/ph" $lv $cfg ${N:-6} 2 >/dev/null; done; python3 tools/omr/synth.py "$OUT" "$OUT/ph" $lv mix230 ${N:-6} 2 >/dev/null; done
rm -rf "$OUT/ph_ui"; python3 tools/omr/synth.py "$OUT" "$OUT/ph_ui" normal k4 3 11 >/dev/null
LAYOUTS="$OUT" node tools/omr/bench.js "$OUT/ph"
