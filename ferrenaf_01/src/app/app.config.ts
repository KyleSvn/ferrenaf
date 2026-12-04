import { ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Authservice } from './services/authservice';

import { routes } from './app.routes';

import { appsettings } from './configuracion/appsettings';

const enviarSesion: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(appsettings.apiurl)) return next(request);

  const conSesion = request.clone({ withCredentials: true });
  if (request.url.startsWith(appsettings.apiurl + 'auth/')) return next(conSesion);

  const auth = inject(Authservice);
  const router = inject(Router);
  return next(conSesion).pipe(catchError(error => {
    if (error.status === 401 && auth.isLoggedIn()) {
      auth.limpiarSesion();
      void router.navigate(['/login'], { queryParams: { aviso: 'sesion' } });
    }
    return throwError(() => error);
  }));
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([enviarSesion])),
    provideRouter(routes)
  ]
};
