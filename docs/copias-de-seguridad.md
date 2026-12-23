# Copias de seguridad

La base de datos de producción está en Neon. En el plan gratuito, Neon permite volver atrás solo unas 6 horas, y esa protección desaparece si se borra el proyecto. Por eso hay una copia diaria fuera de Neon.

```mermaid
flowchart LR
  neon[(PostgreSQL en Neon)] -->|pg_dump| cifrar[Cifrado AES-256]
  cifrar --> restaurar[Restauración en un<br/>PostgreSQL vacío]
  restaurar -->|si funciona| artefacto[Artefacto de GitHub<br/>30 días]
  restaurar -->|si falla| issue[Issue de aviso]
```

- **Cuándo:** cada noche a las 02:17 UTC, y a mano desde **Actions → Copia de seguridad → Run workflow**.
- **Comprobación:** cada copia se descifra y se restaura antes de guardarla. Si algo falla, se abre un issue.
- **Cifrado:** el repositorio es público y sus artefactos también se pueden descargar. La copia lleva correos y hashes de contraseñas, así que nunca se guarda sin cifrar.

## Configuración

En GitHub, **Settings → Secrets and variables → Actions → New repository secret**:

| Secreto | Valor |
|---|---|
| `BACKUP_DATABASE_URL` | La cadena que da Neon en **Connect**, con **Connection pooling desactivado**. Empieza por `postgresql://` |
| `BACKUP_PASSPHRASE` | Una contraseña larga y aleatoria |

La contraseña de cifrado hay que guardarla también en un gestor de contraseñas. GitHub no deja volver a leerla y sin ella las copias no se pueden abrir.

## Restaurar

Hace falta el cliente de PostgreSQL 18, `gpg` y una base de datos **vacía**.

1. Descarga el artefacto desde la ejecución del workflow y descomprímelo.
2. Restaura:

```bash
export TARGET_URL='postgresql://usuario:contraseña@servidor/base_vacia'
export BACKUP_PASSPHRASE='...'
scripts/restore-db.sh skyfence-AAAA-MM-DD-HHMM.dump.gpg
```

3. Cambia `SPRING_DATASOURCE_*` en Render para que el backend use la base de datos nueva.

El script se detiene si el destino ya tiene tablas, para no sobrescribir producción por error.

## Límites

- Se puede perder hasta un día de datos.
- GitHub desactiva las tareas programadas de un repositorio público tras 60 días sin actividad. Se reactivan desde la pestaña Actions.
