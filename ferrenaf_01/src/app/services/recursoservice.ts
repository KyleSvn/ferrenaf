import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { appsettings } from '../configuracion/appsettings';
import { Recurso } from '../models/Recurso';

@Injectable({
  providedIn: 'root',
})
export class Recursoservice {
  private http = inject(HttpClient);
  private miurl = appsettings.apiurl + 'recursos';

  listar() {
    return this.http.get<Recurso[]>(this.miurl);
  }

  buscar(id: number) {
    return this.http.get<Recurso>(`${this.miurl}/${id}`);
  }

  guardar(entidad: object) {
    return this.http.post<Recurso>(this.miurl, entidad);
  }

  actualizar(id: number, entidad: object) {
    return this.http.put<Recurso>(`${this.miurl}/${id}`, entidad);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.miurl}/${id}`);
  }

  listarEliminados() {
    return this.http.get<Recurso[]>(`${this.miurl}/eliminados`);
  }

  restaurar(id: number) {
    return this.http.put<Recurso>(`${this.miurl}/${id}/restaurar`, {});
  }
}
