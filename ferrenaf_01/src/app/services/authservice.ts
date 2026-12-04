import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, tap } from 'rxjs';
import { appsettings } from '../configuracion/appsettings';
import { Sesion } from '../models/Sesion';

@Injectable({
  providedIn: 'root',
})
export class Authservice {
  private http = inject(HttpClient);
  private miurl = appsettings.apiurl + 'auth';

  consultarDni(dni: string) {
    return this.http.post<{ nombres: string; apellidos: string }>(`${this.miurl}/consulta-dni`, {
      dni,
      autorizado: true,
    });
  }

  consultarRuc(ruc: string) {
    return this.http.post<{ razonSocial: string }>(`${this.miurl}/consulta-ruc`, {
      ruc,
      autorizado: true,
    });
  }

  login(correo: string, password: string) {
    return this.http.post<Sesion>(`${this.miurl}/login`, { correo, password }).pipe(
      tap((sesion) => sessionStorage.setItem('sesion', JSON.stringify(sesion)))
    );
  }

  // Crea una cuenta nueva (siempre de cliente) y deja la sesión iniciada
  registrar(datos: object) {
    return this.http.post<Sesion>(`${this.miurl}/registro`, datos).pipe(
      tap((sesion) => sessionStorage.setItem('sesion', JSON.stringify(sesion)))
    );
  }

  sesionActual() {
    return this.http.get<Sesion>(`${this.miurl}/sesion`).pipe(
      tap((sesion) => sessionStorage.setItem('sesion', JSON.stringify(sesion)))
    );
  }

  async logout() {
    this.limpiarSesion();
    await firstValueFrom(this.http.post<void>(`${this.miurl}/logout`, {}));
  }

  limpiarSesion() {
    sessionStorage.removeItem('sesion');
  }

  getSesion(): Sesion | null {
    try {
      const texto = sessionStorage.getItem('sesion');
      return texto ? (JSON.parse(texto) as Sesion) : null;
    } catch {
      return null;
    }
  }

  getRol(): string | null {
    return this.getSesion()?.rol ?? null;
  }

  isLoggedIn(): boolean {
    return this.getSesion() !== null;
  }

  // Panel al que entra cada rol: /admin, /tecnico o /cliente
  rutaInicio(): string {
    const rol = this.getRol();
    return rol === 'ADMIN' || rol === 'TECNICO' || rol === 'CLIENTE' ? '/' + rol.toLowerCase() : '/login';
  }
}
