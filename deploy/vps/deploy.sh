#!/usr/bin/env bash
# Builds and starts one commit of the site, smoke-tests it, and rolls back on failure.
#
#   deploy.sh <full-commit-sha>   deploy a commit of main by hand
#   deploy.sh --github            CI: the commit comes from SSH_ORIGINAL_COMMAND
#                                 (the deploy key is locked to this command)
#
# Source comes from the public GitHub repo (bare clone in source.git).
# Server-specific settings live in .env next to this script; see env.example.
set -euo pipefail

base=$(cd -- "$(dirname -- "$0")" && pwd)
branch=refs/heads/main

case "${1:-}" in
  --github) sha=${SSH_ORIGINAL_COMMAND:-} ;;
  *) sha=${1:-} ;;
esac
[[ $sha =~ ^[0-9a-f]{40}$ ]] || { echo 'Usage: deploy.sh <full-commit-sha> | --github' >&2; exit 2; }

exec 9>"$base/deploy.lock"
flock 9

set -a
# shellcheck source=/dev/null
source "$base/.env"
set +a

git --git-dir="$base/source.git" fetch --quiet --no-tags origin "$branch"
head=$(git --git-dir="$base/source.git" rev-parse FETCH_HEAD)
if [[ $head != "$sha" ]]; then
  if [[ ${1:-} == --github ]]; then
    # A newer push is already on main; its own CI run will deploy it.
    echo "Skipping $sha: main is now at $head."
    exit 0
  fi
  git --git-dir="$base/source.git" merge-base --is-ancestor "$sha" "$head" ||
    { echo "$sha is not on main." >&2; exit 1; }
fi

export RELEASE_SHA=$sha
export SOURCE_DIR
SOURCE_DIR=$(mktemp -d "$base/source.XXXXXXXX")
trap 'rm -rf -- "$SOURCE_DIR"' EXIT
git --git-dir="$base/source.git" archive "$sha" | tar -x -C "$SOURCE_DIR"

# Files that may not be in the public repo (the licensed robot model) live in
# private-assets/, laid out like public/, and are added to every build.
private="$base/private-assets"
if [[ -d $private ]]; then
  cp -R -- "$private/." "$SOURCE_DIR/public/"
fi

compose=(docker compose --project-directory "$base" -f "$base/compose.yml")
current=$(cat "$base/current" 2>/dev/null || true)

smoke_test() {
  local url="http://127.0.0.1:$WEB_PORT"
  # Read the whole response so grep cannot close curl's pipe early under pipefail.
  curl -fsS --max-time 10 "$url/" | grep -F 'Sao Visal' >/dev/null &&
    curl -fsS --max-time 10 -o /dev/null "$url/profile.jpg" &&
    curl -fsS --max-time 10 -o /dev/null "$url/Sao_Visal_CV.pdf" &&
    { [[ ! -f $private/models/robot.glb ]] ||
      curl -fsS --max-time 10 -o /dev/null "$url/models/robot.glb"; }
}

if [[ $current == "$sha" ]] && smoke_test; then
  echo "$sha is already live."
  exit 0
fi

"${compose[@]}" build web

if "${compose[@]}" up -d --no-build --wait --wait-timeout 60 && smoke_test; then
  if [[ $current != "$sha" ]]; then
    printf '%s\n' "$current" >"$base/previous.tmp" && mv "$base/previous.tmp" "$base/previous"
    printf '%s\n' "$sha" >"$base/current.tmp" && mv "$base/current.tmp" "$base/current"
  fi
  # Keep only the current and previous images.
  docker image ls --format '{{.Repository}}:{{.Tag}}' saovisal-portfolio-web |
    grep -Ev ":(${sha}|${current:-none})$" | xargs -r docker image rm >/dev/null || true
  echo "Deployed $sha."
  exit 0
fi

echo 'The new release failed its smoke test.' >&2
"${compose[@]}" logs --tail 40 >&2 || true
if [[ $current =~ ^[0-9a-f]{40}$ ]]; then
  echo "Restoring $current." >&2
  RELEASE_SHA=$current "${compose[@]}" up -d --no-build --wait --wait-timeout 60
fi
exit 1
