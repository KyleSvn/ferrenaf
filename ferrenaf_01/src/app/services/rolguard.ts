import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Authservice } from './authservice';

// Deja pasar solo si el rol de la sesión coincide con el de la ruta (data: { rol: '...' })
export const rolGuard: CanActivateFn = (route, state) => {
  const auth = inject(Authservice);
  const router = inject(Router);
  return auth.sesionActual().pipe(
    map((sesion) => sesion.rol === route.data['rol']
      ? true
      : router.createUrlTree([auth.rutaInicio()])),
    catchError(error => {
      const vencio = error.status === 401 && auth.isLoggedIn();
      auth.limpiarSesion();
      const cotizacion = /^\/cliente\/pago-de-prueba\/([1-9][0-9]*)$/.exec(state.url)?.[1];
      return of(router.createUrlTree(['/login'], {
        queryParams: { aviso: vencio ? 'sesion' : null, pagoPrueba: cotizacion },
      }));
    })
  );
};
