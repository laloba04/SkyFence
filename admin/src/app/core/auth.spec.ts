import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { adminGuard } from './admin.guard';
import { authInterceptor } from './auth.interceptor';
import { AuthService, isExpired } from './auth.service';
import { Role } from './models';
import { fakeToken } from './testing';

const LOGIN = `${environment.apiUrl}/api/auth/login`;
const ZONES = `${environment.apiUrl}/api/zones`;

describe('Autenticación', () => {
  let http: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => http.verify());

  function login(role: Role, token = fakeToken(3600)): boolean | undefined {
    let result: boolean | undefined;
    auth.login('admin', 'secreta').subscribe((ok) => (result = ok));
    http.expectOne(LOGIN).flush({ token, username: 'admin', role });
    return result;
  }

  const runGuard = () =>
    TestBed.runInInjectionContext(() => adminGuard({} as never, {} as never)) as boolean | UrlTree;

  it('guarda la sesión de un administrador', () => {
    expect(login('ADMIN')).toBe(true);
    expect(auth.validToken()).not.toBeNull();
    expect(runGuard()).toBe(true);
  });

  it('no guarda la sesión de un operador', () => {
    expect(login('OPERATOR')).toBe(false);
    expect(sessionStorage.length).toBe(0);
    expect(String(runGuard())).toBe('/login');
  });

  it('una sesión caducada no da acceso', () => {
    login('ADMIN', fakeToken(-10));
    expect(auth.validToken()).toBeNull();
    expect(String(runGuard())).toBe('/login');
  });

  it('trata como caducado un token que no se puede leer', () => {
    expect(isExpired('no-es-un-jwt')).toBe(true);
  });

  it('envía el token a la API y a ningún otro dominio', () => {
    login('ADMIN');
    const client = TestBed.inject(HttpClient);

    client.get(ZONES).subscribe();
    client.get('https://otro-dominio.example/datos').subscribe();
    client.get(`${environment.apiUrl}.otro-dominio.example/datos`).subscribe();

    const [toApi, ...others] = http.match(() => true);
    expect(toApi.request.headers.get('Authorization')).toMatch(/^Bearer /);
    expect(others.length).toBe(2);
    for (const other of others) expect(other.request.headers.has('Authorization')).toBe(false);
  });

  it('cierra la sesión cuando la API responde 401', () => {
    login('ADMIN');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    TestBed.inject(HttpClient)
      .get(ZONES)
      .subscribe({ error: () => undefined });
    http.expectOne(ZONES).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.validToken()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { caducada: 1 } });
  });
});
