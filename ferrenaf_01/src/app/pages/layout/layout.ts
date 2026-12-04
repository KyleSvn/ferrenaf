import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Authservice } from '../../services/authservice';
import { MENUS, TITULOS } from '../../configuracion/menus';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  private auth = inject(Authservice);
  private router = inject(Router);

  public sesion = this.auth.getSesion();
  public rol = this.auth.getRol() ?? '';
  public base = '/' + this.rol.toLowerCase();
  public menu = MENUS[this.rol] ?? [];
  public titulo = TITULOS[this.rol] ?? '';

  cerrarSesion() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
