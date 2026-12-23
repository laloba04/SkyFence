#!/usr/bin/env bash
# Copia cifrada de la base de datos.
#   DATABASE_URL=... BACKUP_PASSPHRASE=... scripts/backup-db.sh copia.dump.gpg
set -euo pipefail

: "${DATABASE_URL:?Falta DATABASE_URL}"
: "${BACKUP_PASSPHRASE:?Falta BACKUP_PASSPHRASE}"
out="${1:?Uso: backup-db.sh <archivo.dump.gpg>}"

# La clave va por un descriptor y no como argumento: los argumentos se ven con «ps».
# El volcado pasa directo a gpg, así que nunca se escribe sin cifrar en el disco.
pg_dump --format=custom --no-owner --no-acl --dbname="$DATABASE_URL" |
  gpg --batch --yes --quiet --symmetric --cipher-algo AES256 \
    --pinentry-mode loopback --passphrase-fd 3 --output "$out" 3<<<"$BACKUP_PASSPHRASE"

echo "Copia creada: $out ($(du -h "$out" | cut -f1))"
