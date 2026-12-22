export type Role = 'ADMIN' | 'OPERATOR';
export type ZoneType = 'AIRPORT' | 'MILITARY' | 'NUCLEAR';
export type Severity = 'HIGH' | 'MEDIUM';

export interface Zone {
  id: number;
  name: string;
  type: ZoneType;
  latitude: number;
  longitude: number;
  radiusKm: number;
}

export type ZoneInput = Omit<Zone, 'id'>;

export interface Alert {
  id: number;
  aircraftIcao: string;
  aircraftCallsign: string | null;
  zoneName: string;
  zoneType: ZoneType;
  distanceKm: number;
  severity: Severity;
  detectedAt: string;
}

/** Los campos que usamos de la página que devuelve Spring Data. */
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
}

export interface AppUser {
  id: number;
  username: string;
  role: Role;
  email: string | null;
  subscriptionStatus: 'FREE' | 'PRO';
}

export const ZONE_TYPE_LABELS: Record<ZoneType, string> = {
  AIRPORT: 'Aeropuerto',
  MILITARY: 'Base militar',
  NUCLEAR: 'Central nuclear',
};
