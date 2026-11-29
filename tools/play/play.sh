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
# The bundle goes next to the log, so the repository stays clean.
node node_modules/rolldown/bin/cli.mjs tools/play/play.ts --platform node --format esm \
  --file "$dir/play.mjs" > "$dir/build.log" 2>&1 || {
  echo "the game could not be built; see $dir/build.log" >&2
  exit 1
}
PLAY_DIR="$dir" PLAY_SEED="${PLAY_SEED:-1}" node "$dir/play.mjs" || {
  echo "the game could not be replayed" >&2
  exit 1
}
cat "$dir/report.txt"
