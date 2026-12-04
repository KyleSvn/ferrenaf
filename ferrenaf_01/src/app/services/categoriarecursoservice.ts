import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { appsettings } from '../configuracion/appsettings';
import { CategoriaRecurso } from '../models/CategoriaRecurso';

@Injectable({
  providedIn: 'root',
})
export class CategoriaRecursoservice {
  private http = inject(HttpClient);
  private miurl = appsettings.apiurl + 'categorias-recurso';

  listar() {
    return this.http.get<CategoriaRecurso[]>(this.miurl);
  }

  buscar(id: number) {
    return this.http.get<CategoriaRecurso>(`${this.miurl}/${id}`);
  }

  guardar(entidad: object) {
    return this.http.post<CategoriaRecurso>(this.miurl, entidad);
  }

  actualizar(id: number, entidad: object) {
    return this.http.put<CategoriaRecurso>(`${this.miurl}/${id}`, entidad);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.miurl}/${id}`);
  }

  listarEliminados() {
    return this.http.get<CategoriaRecurso[]>(`${this.miurl}/eliminados`);
  }

  restaurar(id: number) {
    return this.http.put<CategoriaRecurso>(`${this.miurl}/${id}/restaurar`, {});
  }
}
