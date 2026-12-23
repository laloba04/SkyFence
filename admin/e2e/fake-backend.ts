import { Page, WebSocketRoute } from '@playwright/test';

/**
 * Backend simulado en memoria: responde como la API real, incluido STOMP.
 * Estos tests comprueban el panel; los permisos y la validación del backend se
 * comprueban en AuthorizationIntegrationTest.
 */
export async function fakeBackend(page: Page, role: 'ADMIN' | 'OPERATOR' = 'ADMIN') {
  let zones = [
    {
      id: 1,
      name: 'Aeropuerto Bilbao',
      type: 'AIRPORT',
      latitude: 43.3011,
      longitude: -2.9106,
      radiusKm: 4,
    },
    {
      id: 2,
      name: 'Base Naval de Rota',
      type: 'MILITARY',
      latitude: 36.6412,
      longitude: -6.3496,
      radiusKm: 5,
    },
    {
      id: 3,
      name: 'Central Nuclear Cofrentes',
      type: 'NUCLEAR',
      latitude: 39.2503,
      longitude: -1.0636,
      radiusKm: 3,
    },
  ];
  let users = [
    { id: 1, username: 'admin', role: 'ADMIN', email: null, subscriptionStatus: 'FREE' },
    {
      id: 2,
      username: 'operador',
      role: 'OPERATOR',
      email: 'operador@example.com',
      subscriptionStatus: 'PRO',
    },
  ];
  const alerts: object[] = [];
  const state = { sessionRevoked: false };
  let socket: WebSocketRoute | undefined;
  let nextId = 100;

  await page.routeWebSocket('ws://localhost:8080/ws/websocket', (ws) => {
    ws.onMessage((message) => {
      const frame = message.toString();
      if (frame.startsWith('CONNECT')) ws.send('CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0');
      if (frame.startsWith('SUBSCRIBE')) socket = ws;
    });
  });

  await page.route('http://localhost:8080/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const headers = {
      'access-control-allow-origin': 'http://localhost:4200',
      'access-control-allow-headers': 'authorization,content-type',
      'access-control-allow-methods': '*',
    };
    const reply = (status: number, body?: unknown) =>
      route.fulfill({
        status,
        headers,
        contentType: 'application/json',
        body: body === undefined ? '' : JSON.stringify(body),
      });

    if (method === 'OPTIONS') return reply(204);

    if (url.pathname === '/api/auth/login') {
      const { username, password } = request.postDataJSON();
      if (password !== 'correcta') return reply(401, { error: 'Invalid credentials' });
      const payload = btoa(
        JSON.stringify({ sub: username, exp: Math.floor(Date.now() / 1000) + 3600 }),
      );
      return reply(200, { token: `h.${payload}.s`, username, role });
    }

    if (method !== 'GET' && !request.headers()['authorization']) return reply(401);
    if (state.sessionRevoked) return reply(401);

    const [, , resource, idText] = url.pathname.split('/');
    const id = Number(idText);

    if (resource === 'zones') {
      if (method === 'GET') return reply(200, zones);
      if (method === 'DELETE') {
        zones = zones.filter((z) => z.id !== id);
        return reply(200);
      }
      const zone = { ...request.postDataJSON(), id: method === 'PUT' ? id : nextId++ };
      zones = method === 'PUT' ? zones.map((z) => (z.id === id ? zone : z)) : [...zones, zone];
      return reply(200, zone);
    }

    if (resource === 'simulate') {
      const zone = zones.find((z) => z.id === Number(url.searchParams.get('zoneId')))!;
      const alert = {
        id: nextId++,
        aircraftIcao: 'SIM4821',
        aircraftCallsign: 'UAV-4821',
        zoneName: zone.name,
        zoneType: zone.type,
        distanceKm: zone.radiusKm / 4,
        severity: 'HIGH',
        detectedAt: '2026-12-22T19:30:00Z',
      };
      alerts.unshift(alert);
      socket?.send(
        `MESSAGE\ndestination:/topic/alerts\nmessage-id:${alert.id}\nsubscription:sub-0\n\n${JSON.stringify(alert)}\0`,
      );
      return reply(200, alert);
    }

    if (resource === 'alerts') {
      return reply(200, {
        content: alerts,
        totalElements: alerts.length,
        totalPages: 1,
        number: 0,
      });
    }

    if (resource === 'users') {
      if (method === 'GET') return reply(200, users);
      if (method === 'DELETE') {
        users = users.filter((u) => u.id !== id);
        return reply(200, { message: 'User deleted' });
      }
      users = users.map((u) => (u.id === id ? { ...u, role: request.postDataJSON().role } : u));
      return reply(
        200,
        users.find((u) => u.id === id),
      );
    }

    return reply(404);
  });

  return state;
}

export async function login(page: Page, password = 'correcta') {
  await page.goto('/');
  await page.getByLabel('Usuario').fill('admin');
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}
