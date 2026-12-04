import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { appsettings } from '../configuracion/appsettings';
import { SolicitudAdjunto } from '../models/SolicitudAdjunto';

@Injectable({
  providedIn: 'root',
})
export class SolicitudAdjuntoservice {
  private http = inject(HttpClient);
  private miurl = appsettings.apiurl + 'solicitudes-adjuntos';

  listar() {
    return this.http.get<SolicitudAdjunto[]>(this.miurl);
  }

  buscar(id: number) {
    return this.http.get<SolicitudAdjunto>(`${this.miurl}/${id}`);
  }

  guardar(entidad: object) {
    return this.http.post<SolicitudAdjunto>(this.miurl, entidad);
  }

  actualizar(id: number, entidad: object) {
    return this.http.put<SolicitudAdjunto>(`${this.miurl}/${id}`, entidad);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.miurl}/${id}`);
  }

  listarEliminados() {
    return this.http.get<SolicitudAdjunto[]>(`${this.miurl}/eliminados`);
  }

  restaurar(id: number) {
    return this.http.put<SolicitudAdjunto>(`${this.miurl}/${id}/restaurar`, {});
  }
}
