import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

/** Añade el token a las llamadas a nuestra API y cierra la sesión si el backend responde 401. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // El token no debe salir hacia ningún otro dominio
  if (!req.url.startsWith(`${environment.apiUrl}/`)) return next(req);

  const token = auth.validToken();
  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      // En el login, un 401 son credenciales incorrectas y lo muestra el formulario
      if (error.status === 401 && !req.url.endsWith('/api/auth/login')) {
        auth.logout();
        router.navigate(['/login'], { queryParams: { caducada: 1 } });
      }
      return throwError(() => error);
    }),
  );
};
