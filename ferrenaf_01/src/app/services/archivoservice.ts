import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { appsettings } from '../configuracion/appsettings';

export interface ArchivoSubido {
  url: string;
  nombre: string;
}

@Injectable({
  providedIn: 'root',
})
export class Archivoservice {
  private http = inject(HttpClient);

  subir(archivo: File) {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post<ArchivoSubido>(appsettings.apiurl + 'archivos', datos);
  }

  // Si la dirección ya es un enlace completo (https://...) se usa tal cual;
  // si es un archivo de este sistema (/archivos/...) se le agrega la dirección del servidor
  urlCompleta(url: string): string {
    if (!url) {
      return '';
    }
    return /^https?:\/\//i.test(url) ? url : appsettings.apiurl.replace(/\/$/, '') + url;
  }
}
