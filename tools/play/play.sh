#!/bin/sh
# Plays the game by hand: appends the commands to the log, replays, prints the position.
#   tools/play/play.sh <game dir> ["command" ...]
# The game dir holds log.txt and report.txt; use an absolute path. PLAY_SEED picks the seed.
set -e
dir=$1
shift
mkdir -p "$dir"
for command in "$@"; do echo "$command" >> "$dir/log.txt"; done
cd "$(dirname "$0")/../.."
PLAY_DIR="$dir" PLAY_SEED="${PLAY_SEED:-1}" npx vitest run tools/play/play.test.ts > /dev/null 2>&1 || {
  echo "the game could not be replayed; run vitest on tools/play/play.test.ts to see why" >&2
  exit 1
}
cat "$dir/report.txt"
