import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Role } from './models';

export interface Session {
  token: string;
  username: string;
  role: Role;
}

const STORAGE_KEY = 'skyfence_admin_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<Session | null>(readStoredSession());

  readonly username = computed(() => this.session()?.username ?? '');

  /**
   * Devuelve false si las credenciales son correctas pero la cuenta no es ADMIN.
   * Es comodidad, no seguridad: quien decide de verdad los permisos es el backend.
   */
  login(username: string, password: string): Observable<boolean> {
    return this.http
      .post<Session>(`${environment.apiUrl}/api/auth/login`, { username, password })
      .pipe(
        map((session) => {
          if (session.role !== 'ADMIN') return false;
          // sessionStorage y no localStorage: la sesión de administración
          // termina al cerrar la pestaña
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
          this.session.set(session);
          return true;
        }),
      );
  }

  logout(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
  }

  /** El token, o null si no hay sesión o ya ha caducado. */
  validToken(): string | null {
    const token = this.session()?.token;
    return token && !isExpired(token) ? token : null;
  }
}

function readStoredSession(): Session | null {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function isExpired(token: string, now = Date.now()): boolean {
  try {
    // Un JWT usa base64url, que atob no entiende sin cambiar estos dos caracteres
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).exp * 1000 <= now;
  } catch {
    return true;
  }
}
