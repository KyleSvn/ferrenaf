import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { appsettings } from '../configuracion/appsettings';
import { VisitaTecnica } from '../models/VisitaTecnica';

@Injectable({
  providedIn: 'root',
})
export class VisitaTecnicaservice {
  private http = inject(HttpClient);
  private miurl = appsettings.apiurl + 'visitas-tecnicas';

  listar() {
    return this.http.get<VisitaTecnica[]>(this.miurl);
  }

  buscar(id: number) {
    return this.http.get<VisitaTecnica>(`${this.miurl}/${id}`);
  }

  guardar(entidad: object) {
    return this.http.post<VisitaTecnica>(this.miurl, entidad);
  }

  actualizar(id: number, entidad: object) {
    return this.http.put<VisitaTecnica>(`${this.miurl}/${id}`, entidad);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.miurl}/${id}`);
  }

  listarEliminados() {
    return this.http.get<VisitaTecnica[]>(`${this.miurl}/eliminados`);
  }

  restaurar(id: number) {
    return this.http.put<VisitaTecnica>(`${this.miurl}/${id}/restaurar`, {});
  }
}
