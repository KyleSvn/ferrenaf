import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Authservice } from './services/authservice';

const ANCHO_ESCRITORIO = 992;

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private auth = inject(Authservice);
  private router = inject(Router);

  // Sesión actual: si no hay (login), no se muestra el menú
  protected sesion = signal(this.auth.getSesion());
  protected rol = computed(() => this.sesion()?.rol ?? '');
  protected titulo = computed(() =>
    this.rol() === 'ADMIN' ? 'Administrador' : this.rol() === 'TECNICO' ? 'Técnico' : 'Cliente'
  );

  // En computadora el menú empieza abierto; en celular o tablet, cerrado
  protected menuAbierto = signal(window.innerWidth >= ANCHO_ESCRITORIO);

  constructor() {
    // Cada vez que se navega (por ejemplo, después de iniciar o cerrar sesión), se actualiza el menú
    this.router.events
      .pipe(filter((evento) => evento instanceof NavigationEnd))
      .subscribe(() => {
        this.sesion.set(this.auth.getSesion());
        if (window.innerWidth < ANCHO_ESCRITORIO) {
          this.menuAbierto.set(false); // en celular, el menú se cierra al elegir una opción
        }
      });
  }

  alternarMenu() {
    this.menuAbierto.update((abierto) => !abierto);
  }

  cerrarMenu() {
    this.menuAbierto.set(false);
  }

  async cerrarSesion() {
    try {
      await this.auth.logout();
    } finally {
      this.sesion.set(null);
      this.menuAbierto.set(window.innerWidth >= ANCHO_ESCRITORIO);
      await this.router.navigate(['/login']);
    }
  }
}
