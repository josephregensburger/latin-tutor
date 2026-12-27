#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
exec docker compose -p latin-tutor-lab -f docker-compose.yml -f docker-compose.lab.yml "$@"
