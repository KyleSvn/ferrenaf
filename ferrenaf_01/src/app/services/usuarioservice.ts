import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { appsettings } from '../configuracion/appsettings';
import { Usuario } from '../models/Usuario';

@Injectable({
  providedIn: 'root',
})
export class Usuarioservice {
  private http = inject(HttpClient);
  private miurl = appsettings.apiurl + 'usuarios';

  listar() {
    return this.http.get<Usuario[]>(this.miurl);
  }

  buscar(id: number) {
    return this.http.get<Usuario>(`${this.miurl}/${id}`);
  }

  guardar(entidad: object) {
    return this.http.post<Usuario>(this.miurl, entidad);
  }

  actualizar(id: number, entidad: object) {
    return this.http.put<Usuario>(`${this.miurl}/${id}`, entidad);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.miurl}/${id}`);
  }

  listarEliminados() {
    return this.http.get<Usuario[]>(`${this.miurl}/eliminados`);
  }

  restaurar(id: number) {
    return this.http.put<Usuario>(`${this.miurl}/${id}/restaurar`, {});
  }
}
