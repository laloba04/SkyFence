import { Injectable, signal } from '@angular/core';
import { Client } from '@stomp/stompjs';
import { environment } from '../../environments/environment';
import { Alert } from './models';

const MAX_ALERTS = 50;

/** Alertas en directo por STOMP. Se conecta al entrar en el panel y se desconecta al salir. */
@Injectable({ providedIn: 'root' })
export class LiveAlertsService {
  readonly alerts = signal<Alert[]>([]);
  readonly connected = signal(false);

  private client?: Client;

  connect(): void {
    if (this.client) return;
    this.client = new Client({
      // El backend publica /ws con SockJS, que ofrece WebSocket nativo en
      // /ws/websocket. Así el panel no necesita la librería sockjs-client.
      brokerURL: `${environment.apiUrl.replace(/^http/, 'ws')}/ws/websocket`,
      reconnectDelay: 5000,
      onConnect: () => {
        this.connected.set(true);
        this.client?.subscribe('/topic/alerts', (message) => this.add(JSON.parse(message.body)));
      },
      onWebSocketClose: () => this.connected.set(false),
    });
    this.client.activate();
  }

  disconnect(): void {
    this.client?.deactivate();
    this.client = undefined;
    this.connected.set(false);
    this.alerts.set([]);
  }

  add(alert: Alert): void {
    this.alerts.update((current) => [alert, ...current].slice(0, MAX_ALERTS));
  }
}
