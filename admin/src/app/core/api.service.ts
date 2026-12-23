import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Alert, AppUser, Page, Role, Severity, Zone, ZoneInput } from './models';

export interface AlertFilters {
  page: number;
  severity: Severity | '';
  hours: number | null;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api`;

  zones(): Observable<Zone[]> {
    return this.http.get<Zone[]>(`${this.base}/zones`);
  }

  createZone(zone: ZoneInput): Observable<Zone> {
    return this.http.post<Zone>(`${this.base}/zones`, zone);
  }

  updateZone(id: number, zone: ZoneInput): Observable<Zone> {
    return this.http.put<Zone>(`${this.base}/zones/${id}`, zone);
  }

  deleteZone(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/zones/${id}`);
  }

  simulateIntrusion(zoneId: number): Observable<Alert> {
    return this.http.post<Alert>(`${this.base}/simulate`, null, { params: { zoneId } });
  }

  alerts({ page, severity, hours }: AlertFilters): Observable<Page<Alert>> {
    let params = new HttpParams().set('page', page).set('size', 20);
    if (severity) params = params.set('severity', severity);
    if (hours) params = params.set('hours', hours);
    return this.http.get<Page<Alert>>(`${this.base}/alerts`, { params });
  }

  users(): Observable<AppUser[]> {
    return this.http.get<AppUser[]>(`${this.base}/users`);
  }

  changeRole(id: number, role: Role): Observable<AppUser> {
    return this.http.patch<AppUser>(`${this.base}/users/${id}/role`, { role });
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/users/${id}`);
  }
}

/** Convierte un fallo HTTP en un mensaje que diga qué ha pasado y qué se puede hacer. */
export function describeError(error: HttpErrorResponse, action: string): string {
  switch (error.status) {
    case 0:
      return `${action}: el servidor no responde. Si estaba dormido tarda alrededor de un minuto en arrancar; vuelve a intentarlo.`;
    case 403:
      return `${action}: tu cuenta no tiene permiso.`;
    case 404:
      return `${action}: ya no existe. Actualiza la lista.`;
    case 429:
      return `${action}: demasiadas peticiones seguidas. Espera un minuto.`;
    default:
      return `${action}: ${error.error?.message ?? error.error?.error ?? 'error inesperado del servidor'}.`;
  }
}
