# Arquitectura

```mermaid
flowchart LR
  adsb[API adsb.fi] -->|HTTP, retry y circuit breaker| ingest
  mqtt[Sensores MQTT<br/>opcional] --> ingest
  subgraph backend[Backend · Spring Boot]
    ingest[Ingesta] --> geo[GeofenceService]
    geo --> alert[AlertService]
    rest[API REST<br/>JWT y roles]
  end
  alert --> db[(PostgreSQL)]
  rest <--> db
  alert -->|STOMP /topic/alerts| react[Frontend React<br/>mapa público]
  alert -->|STOMP /topic/alerts| angular[Panel Angular<br/>administración]
  react <--> rest
  angular <--> rest
```

Dos clientes, una sola API. React es la vista pública con el mapa; Angular es la herramienta interna de los administradores.

## Qué pasa cuando una aeronave entra en una zona

1. El scheduler pide posiciones a adsb.fi.
2. `GeofenceService` calcula la distancia a cada zona con Haversine. Dentro del 50 % del radio, la severidad es `HIGH`; en el resto, `MEDIUM`.
3. `AlertService` descarta la alerta si la misma aeronave ya avisó en esa zona hace menos de 5 minutos.
4. Si no, la guarda en PostgreSQL y la publica en `/topic/alerts`.
5. Los dos clientes la reciben por WebSocket, sin recargar.

## Autenticación en el panel

1. `POST /api/auth/login` devuelve un JWT y el rol. Si no es `ADMIN`, el panel no guarda la sesión.
2. `authInterceptor` añade el token solo a las llamadas a esta API.
3. `adminGuard` impide abrir el panel sin sesión o con el token caducado.
4. Si el backend responde `401`, se cierra la sesión y se vuelve al login.

El guard es comodidad para quien usa el panel. Los permisos los decide siempre el backend, con `@PreAuthorize`.

## Organización del panel

- `core/`: lo que comparten las pantallas (API, sesión, interceptor, guard y WebSocket).
- `features/`: una carpeta por pantalla, cargada solo al entrar en ella.

El estado se guarda en signals. No hay librería de estado porque cada pantalla solo necesita sus propios datos.
