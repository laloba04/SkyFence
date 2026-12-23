# Problemas

## Cualquiera podía registrarse como administrador

- **Qué pasaba:** `POST /api/auth/register` es público y aceptaba un campo `role`. El formulario enviaba siempre `OPERATOR`, pero bastaba con llamar a la API con `"role": "ADMIN"`.
- **Causa:** se confiaba en un valor que controla el cliente. Es un caso de control de acceso roto, la categoría A01 del OWASP Top 10.
- **Solución:** el campo ya no existe en `RegisterRequest` y el rol se fija en el servidor.
- **Cómo se evita que vuelva:** `AuthorizationIntegrationTest.publicRegistration_cannotCreateAdmin`.

## La clave de los JWT tenía un valor por defecto en el repositorio

- **Qué pasaba:** si faltaba `JWT_SECRET`, el backend arrancaba con una clave publicada en GitHub. Con ella se puede firmar un token de cualquier usuario.
- **En producción:** la variable no estaba configurada en Render, así que se estaba usando esa clave. Se generó una nueva, lo que invalidó todos los tokens anteriores.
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

## Deadlocks al guardar aeronaves

- **Qué pasaba:** 14 `deadlock detected` en una semana en producción. El log culpaba a adsb.fi.
- **Causa:** el scheduler y las peticiones web guardaban las mismas filas a la vez y en distinto orden, así que cada transacción esperaba a la otra.
- **Solución:** guardar siempre ordenado por ICAO y dejar que solo un hilo actualice. Si la base de datos falla, se sirven los datos recibidos y el log dice la causa real.

## El panel se publicó sin parte de los estilos

- **Qué pasaba:** en Vercel, los campos y botones del panel salían con el aspecto por defecto del navegador. En local y en los tests se veía bien.
- **Causa:** al compilar para producción, Angular incrusta el CSS crítico y carga el resto con `media="print"`, que luego activa un script en línea. La CSP (`script-src 'self'`) bloquea ese script. En local no hay CSP, porque la pone `vercel.json`.
- **Solución:** `inlineCritical: false` en `angular.json`. La hoja de estilos se carga con un `<link>` normal y no hace falta relajar la CSP con `'unsafe-inline'`.

## Las alertas salían con una hora menos

- **Qué pasaba:** una alerta de las 09:56 aparecía como 08:56 en los dos frontends.
- **Causa:** `detectedAt` era un `LocalDateTime`, que no guarda la zona horaria. El servidor está en UTC y enviaba `08:56` sin decirlo; el navegador lo tomaba como hora local.
- **Solución:** `Instant` en la entidad. La API envía la fecha terminada en `Z` y cada navegador la convierte a su hora. La columna no cambia, porque ya contenía horas UTC.
- **Cómo se evita que vuelva:** `ApiContractTest.alertDatesIncludeTheTimeZone`.

## Pendiente

- Comprobar en producción qué IP usa el rate limiting detrás del proxy de Render.
- El token dura 24 horas y no se puede revocar (issue #46).
