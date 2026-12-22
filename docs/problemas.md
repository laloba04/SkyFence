# Problemas

## Cualquiera podía registrarse como administrador

- **Qué pasaba:** `POST /api/auth/register` es público y aceptaba un campo `role`. El formulario enviaba siempre `OPERATOR`, pero bastaba con llamar a la API con `"role": "ADMIN"`.
- **Causa:** se confiaba en un valor que controla el cliente. Es un caso de control de acceso roto, la categoría A01 del OWASP Top 10.
- **Solución:** el campo ya no existe en `RegisterRequest` y el rol se fija en el servidor.
- **Cómo se evita que vuelva:** `AuthorizationIntegrationTest.publicRegistration_cannotCreateAdmin`.

## La clave de los JWT tenía un valor por defecto en el repositorio

- **Qué pasaba:** si faltaba `JWT_SECRET`, el backend arrancaba con una clave publicada en GitHub. Con ella se puede firmar un token de cualquier usuario.
- **Solución:** no hay valor por defecto y `JwtService` no arranca si la clave falta, es corta o es la que estuvo publicada.

## Un operador podía borrar cualquier zona

- **Qué pasaba:** `DELETE /api/zones/{id}` solo pedía estar autenticado, y el registro está abierto. React ocultaba el botón, pero la API lo permitía.
- **Solución:** `@PreAuthorize("hasRole('ADMIN')")` y un test por cada caso: sin token, operador y administrador.

## Sin token, la API respondía 403 en vez de 401

- **Qué pasaba:** el cliente no podía distinguir una sesión caducada de una falta de permisos.
- **Causa:** Spring Security responde 403 si no se configura un `AuthenticationEntryPoint`.
- **Solución:** `HttpStatusEntryPoint(401)`. También hubo que permitir el reenvío interno a `/error`: no lleva el usuario, y un 404 habría llegado como 401.

## Los tests no detectaban una migración rota

- **Qué pasaba:** los tests usan H2 y crean las tablas desde las entidades, así que Flyway no se ejecutaba nunca.
- **Solución:** `PostgresMigrationTest` aplica las migraciones en un PostgreSQL 16 con Testcontainers.

## Pendiente

- El botón «Añadir zona» de React sigue desactivado al llegar a 3 zonas, también para administradores. Se crean desde el panel.
- Las fechas de las alertas no llevan zona horaria: se muestran con la hora del servidor.
- Comprobar en producción qué IP usa el rate limiting detrás del proxy de Render.
- El token dura 24 horas y no se puede revocar (issue #46).
