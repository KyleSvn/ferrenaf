import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { appsettings } from '../configuracion/appsettings';
import { Cotizacion, IntentoPagoPrueba, PagoPrueba } from '../models/Cotizacion';

export interface RecursoPdf {
  nombre: string;
  unidadMedida: string | null;
  cantidad: number;
}

@Injectable({
  providedIn: 'root',
})
export class Cotizacionservice {
  private http = inject(HttpClient);
  private miurl = appsettings.apiurl + 'cotizaciones';

  listar() {
    return this.http.get<Cotizacion[]>(this.miurl);
  }

  buscar(id: number) {
    return this.http.get<Cotizacion>(`${this.miurl}/${id}`);
  }

  recursosParaPdf(id: number) {
    return this.http.get<RecursoPdf[]>(`${this.miurl}/${id}/recursos-pdf`);
  }

  guardar(entidad: object) {
    return this.http.post<Cotizacion>(this.miurl, entidad);
  }

  actualizar(id: number, entidad: object) {
    return this.http.put<Cotizacion>(`${this.miurl}/${id}`, entidad);
  }


  aprobar(id: number, precioFinal: number) {
    return this.http.put<Cotizacion>(`${this.miurl}/${id}/aprobar`, { precioFinal });
  }

  iniciarPagoPrueba(id: number) {
    return this.http.post<IntentoPagoPrueba>(`${this.miurl}/${id}/pago-prueba/iniciar`, {});
  }

  simularPagoPrueba(id: number, resultado: PagoPrueba['estado']) {
    return this.http.post<IntentoPagoPrueba>(`${this.miurl}/${id}/pago-prueba/simular`, { resultado });
  }

  procesarPagoPrueba(id: number, tarjeta: { token: string; metodo: string; tipo: string; cuotas: number }) {
    return this.http.post<IntentoPagoPrueba>(`${this.miurl}/${id}/pago-prueba/procesar`, tarjeta);
  }

  enviarComprobante(id: number, correo: string) {
    return this.http.post<void>(`${this.miurl}/${id}/pago-prueba/comprobante`, { correo });
  }

  verificarPagoPrueba(id: number) {
    return this.http.post<IntentoPagoPrueba>(`${this.miurl}/${id}/pago-prueba/verificar`, {});
  }

  guardarCopiaPdf(id: number, url: string) {
    return this.http.put<void>(`${this.miurl}/${id}/pdf`, { url });
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.miurl}/${id}`);
  }

  listarEliminados() {
    return this.http.get<Cotizacion[]>(`${this.miurl}/eliminados`);
  }

  restaurar(id: number) {
    return this.http.put<Cotizacion>(`${this.miurl}/${id}/restaurar`, {});
  }
}
