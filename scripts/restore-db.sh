#!/usr/bin/env bash
# Restaura una copia de backup-db.sh en una base de datos VACÍA.
#   TARGET_URL=... BACKUP_PASSPHRASE=... scripts/restore-db.sh copia.dump.gpg
set -euo pipefail

: "${TARGET_URL:?Falta TARGET_URL}"
: "${BACKUP_PASSPHRASE:?Falta BACKUP_PASSPHRASE}"
in="${1:?Uso: restore-db.sh <archivo.dump.gpg>}"

# No sobrescribe: si por error se apunta a producción, se detiene aquí
tables=$(psql "$TARGET_URL" -XAtc "select count(*) from pg_tables where schemaname = 'public'")
if [[ "$tables" != "0" ]]; then
  echo "La base de datos de destino no está vacía ($tables tablas). No se restaura nada." >&2
  exit 1
fi

# Una sola transacción: o se restaura todo o no queda nada a medias
gpg --batch --quiet --decrypt --pinentry-mode loopback --passphrase-fd 3 "$in" 3<<<"$BACKUP_PASSPHRASE" |
  pg_restore --no-owner --no-acl --exit-on-error --single-transaction --dbname="$TARGET_URL"

# Una copia de una base de datos vacía también se restaura sin errores
for table in users restricted_zone flyway_schema_history; do
  if [[ "$(psql "$TARGET_URL" -XAtc "select exists (select 1 from $table)")" != "t" ]]; then
    echo "La copia se ha restaurado, pero la tabla $table está vacía." >&2
    exit 1
  fi
done

echo "Copia restaurada y comprobada."
