# Decisiones

## Un panel en Angular aparte del frontend en React

El frontend público y la administración tienen usuarios distintos y cambian por motivos distintos. Separados, el código de administración no se envía a quien solo mira el mapa. A cambio, hay dos proyectos que mantener y un tipo de pantalla (zonas, usuarios) que existe en ambos.

## Signals, sin NgRx

Cada pantalla carga y modifica solo sus datos. Lo único compartido es la sesión y las alertas en directo, que caben en dos servicios.

## WebSocket nativo, sin sockjs-client

El backend publica `/ws` con SockJS, y SockJS ofrece también WebSocket nativo en `/ws/websocket`. El panel se conecta ahí y se ahorra una dependencia. A cambio, no tiene la alternativa por HTTP para redes que bloquean WebSocket.

## La sesión del panel en `sessionStorage`

Se borra al cerrar la pestaña, más prudente para una cuenta de administración que `localStorage`. Ninguna de las dos protege frente a XSS: contra eso está la CSP, que solo permite scripts propios.

## El registro crea siempre operadores

El rol no se acepta en la petición, ni siquiera para rechazarlo: `RegisterRequest` no tiene ese campo. Un administrador asciende a otros usuarios desde el panel.

## Los administradores no tienen límite de zonas

El límite de 3 zonas es del plan gratuito de los operadores. El sistema arranca con 14 zonas, así que un administrador sin plan Pro no podía crear ninguna.

## Los E2E usan un backend simulado

Son rápidos y no dependen de una base de datos. Lo que no cubren (permisos y validación reales) lo prueban los tests de integración del backend. Queda pendiente un E2E contra el sistema completo.

## Trivy bloquea solo fallos críticos con parche

Si detuviera el pipeline por fallos que aún no tienen arreglo, nadie podría hacer nada y se acabaría desactivando. La action va fijada por SHA porque en marzo de 2026 un atacante reescribió sus etiquetas con código malicioso.

## El backend solo se mantiene despierto de día

Render da 750 horas gratuitas al mes para todos los servicios. Mantener despiertos también Grafana y Prometheus supera esa cifra. Por la noche, la primera visita espera entre 4 y 5 minutos a que arranque el backend.

## Las copias de seguridad se restauran cada noche

Una copia que nunca se ha restaurado puede no servir. El workflow la restaura en un PostgreSQL vacío y solo entonces la guarda. Va cifrada porque el repositorio es público. A cambio, si se pierde la contraseña de cifrado, las copias no se pueden abrir. Detalles en [copias-de-seguridad.md](copias-de-seguridad.md).
