#!/usr/bin/env bash
# GitHub-hosted Ubuntu runners may have a PostgreSQL client older than Neon.
set -euo pipefail
sudo apt-get update
if ! apt-cache show postgresql-client-18 >/dev/null 2>&1; then
  sudo apt-get install -y postgresql-common
  sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y
  sudo apt-get update
fi
sudo apt-get install -y age postgresql-client-18
