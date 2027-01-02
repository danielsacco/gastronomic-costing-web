#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
api_root="$repo_root/../gastronomic-costing-api"
if [[ ! -d "$api_root" ]]; then
  printf 'API repository not found: %s\n' "$api_root" >&2
  exit 1
fi

api_root="$(cd "$api_root" && pwd)"
api_start_script="$api_root/scripts/start-local.sh"
api_pid=''

if [[ ! -f "$api_start_script" ]]; then
  printf 'API local startup script not found: %s\n' "$api_start_script" >&2
  exit 1
fi

if [[ ! -x "$repo_root/node_modules/.bin/vite" ]]; then
  printf 'Web dependencies are not installed. Run npm ci in the Web repository.\n' >&2
  exit 1
fi

if [[ ! -x "$api_root/node_modules/.bin/prisma" ]]; then
  printf 'API dependencies are not installed. Run npm ci in the API repository.\n' >&2
  exit 1
fi

cleanup() {
  if [[ -n "$api_pid" ]] && kill -0 "$api_pid" 2>/dev/null; then
    kill -TERM "$api_pid" 2>/dev/null || true
    wait "$api_pid" 2>/dev/null || true
  fi
}

trap cleanup EXIT

bash "$api_start_script" &
api_pid=$!

bash "$repo_root/scripts/start-web-local.sh"
