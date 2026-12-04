import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { appsettings } from '../configuracion/appsettings';
import { Rol } from '../models/Rol';

@Injectable({
  providedIn: 'root',
})
export class Rolservice {
  private http = inject(HttpClient);
  private miurl = appsettings.apiurl + 'roles';

  listar() {
    return this.http.get<Rol[]>(this.miurl);
  }

  buscar(id: number) {
    return this.http.get<Rol>(`${this.miurl}/${id}`);
  }

  guardar(entidad: object) {
    return this.http.post<Rol>(this.miurl, entidad);
  }

  actualizar(id: number, entidad: object) {
    return this.http.put<Rol>(`${this.miurl}/${id}`, entidad);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.miurl}/${id}`);
  }

  listarEliminados() {
    return this.http.get<Rol[]>(`${this.miurl}/eliminados`);
  }

  restaurar(id: number) {
    return this.http.put<Rol>(`${this.miurl}/${id}/restaurar`, {});
  }
}
