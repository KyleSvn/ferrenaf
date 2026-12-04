import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { appsettings } from '../configuracion/appsettings';
import { VisitaRecurso } from '../models/VisitaRecurso';

@Injectable({
  providedIn: 'root',
})
export class VisitaRecursoservice {
  private http = inject(HttpClient);
  private miurl = appsettings.apiurl + 'visitas-recursos';

  listar() {
    return this.http.get<VisitaRecurso[]>(this.miurl);
  }

  buscar(id: number) {
    return this.http.get<VisitaRecurso>(`${this.miurl}/${id}`);
  }

  guardar(entidad: object) {
    return this.http.post<VisitaRecurso>(this.miurl, entidad);
  }

  actualizar(id: number, entidad: object) {
    return this.http.put<VisitaRecurso>(`${this.miurl}/${id}`, entidad);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.miurl}/${id}`);
  }

  listarEliminados() {
    return this.http.get<VisitaRecurso[]>(`${this.miurl}/eliminados`);
  }

  restaurar(id: number) {
    return this.http.put<VisitaRecurso>(`${this.miurl}/${id}/restaurar`, {});
  }
}
