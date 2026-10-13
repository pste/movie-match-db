#!/bin/bash
# PostgreSQL locale per lo sviluppo, con le credenziali di .env.
# Stessa versione che gira sul cluster (vedi movie-match-k8s/k8s/postgres.yaml):
# allinearle evita di scoprire in produzione una differenza di comportamento.

set -e
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "Manca .env: copialo da .env.dist e valorizzalo."
  exit 1
fi

# shellcheck disable=SC1091
. ./.env

docker run -d \
  --name movie-match-pg \
  -p "${PG_PORT:-5432}:5432" \
  -e POSTGRES_DB="${PG_DB}" \
  -e POSTGRES_USER="${PG_USER}" \
  -e POSTGRES_PASSWORD="${PG_PASSWORD}" \
  -v "$PWD/private/pgdata:/var/lib/postgresql/data" \
  postgres:17.6

echo "movie-match-pg avviato. Log: docker logs -f movie-match-pg"
