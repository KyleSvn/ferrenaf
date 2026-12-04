import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { appsettings } from '../configuracion/appsettings';
import { Solicitud } from '../models/Solicitud';

@Injectable({
  providedIn: 'root',
})
export class Solicitudservice {
  private http = inject(HttpClient);
  private miurl = appsettings.apiurl + 'solicitudes';

  listar() {
    return this.http.get<Solicitud[]>(this.miurl);
  }

  buscar(id: number) {
    return this.http.get<Solicitud>(`${this.miurl}/${id}`);
  }

  guardar(entidad: object) {
    return this.http.post<Solicitud>(this.miurl, entidad);
  }

  actualizar(id: number, entidad: object) {
    return this.http.put<Solicitud>(`${this.miurl}/${id}`, entidad);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.miurl}/${id}`);
  }

  listarEliminados() {
    return this.http.get<Solicitud[]>(`${this.miurl}/eliminados`);
  }

  restaurar(id: number) {
    return this.http.put<Solicitud>(`${this.miurl}/${id}/restaurar`, {});
  }
}
