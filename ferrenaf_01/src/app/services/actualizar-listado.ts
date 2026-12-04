import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, filter, merge, Observable, Subject, switchMap, timer } from 'rxjs';

export function actualizarListado<T>() {
  const destroyRef = inject(DestroyRef);
  const manual = new Subject<void>();

  return {
    solicitar: () => manual.next(),
    conectar(leer: () => Observable<T>, mostrar: (datos: T) => void, automatico: () => boolean) {
      merge(manual, timer(5000, 5000).pipe(filter(() => automatico() && !document.hidden)))
        .pipe(switchMap(() => leer().pipe(catchError(() => EMPTY))), takeUntilDestroyed(destroyRef))
        .subscribe(mostrar);
    },
  };
}
