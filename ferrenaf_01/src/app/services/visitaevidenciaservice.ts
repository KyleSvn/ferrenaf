import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { appsettings } from '../configuracion/appsettings';
import { VisitaEvidencia } from '../models/VisitaEvidencia';

@Injectable({
  providedIn: 'root',
})
export class VisitaEvidenciaservice {
  private http = inject(HttpClient);
  private miurl = appsettings.apiurl + 'visitas-evidencias';

  listar() {
    return this.http.get<VisitaEvidencia[]>(this.miurl);
  }

  buscar(id: number) {
    return this.http.get<VisitaEvidencia>(`${this.miurl}/${id}`);
  }

  guardar(entidad: object) {
    return this.http.post<VisitaEvidencia>(this.miurl, entidad);
  }

  actualizar(id: number, entidad: object) {
    return this.http.put<VisitaEvidencia>(`${this.miurl}/${id}`, entidad);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.miurl}/${id}`);
  }

  listarEliminados() {
    return this.http.get<VisitaEvidencia[]>(`${this.miurl}/eliminados`);
  }

  restaurar(id: number) {
    return this.http.put<VisitaEvidencia>(`${this.miurl}/${id}/restaurar`, {});
  }
}
