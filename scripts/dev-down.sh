#!/usr/bin/env bash
# Stops the local stack. --purge also removes this project's volume and images (atb/*).
. "$(dirname "$0")/lib.sh"
if [ "${1:-}" = --purge ]; then
  "${COMPOSE[@]}" down -v --rmi local --remove-orphans
  docker image ls --filter label=project=angular-trading-blotter -q | xargs -r docker image rm -f >/dev/null 2>&1 || true
else
  "${COMPOSE[@]}" down --remove-orphans
fi
