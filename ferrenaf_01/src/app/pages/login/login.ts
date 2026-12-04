import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private auth = inject(Authservice);
  private router = inject(Router);

  private parametros = inject(ActivatedRoute).snapshot.queryParamMap;
  public sesionVencida = this.parametros.get('aviso') === 'sesion';

  public correo = '';
  public password = '';
  public cargando = signal(false);
  public error = signal('');

  ingresar() {
    this.error.set('');
    this.cargando.set(true);

    this.auth.login(this.correo, this.password).subscribe({
      next: () => {
        this.cargando.set(false);
        const destino = this.auth.rutaInicio();
        if (destino === '/login') {
          this.auth.logout();
          this.error.set('Tu rol todavía no tiene un panel asignado');
          return;
        }
        const idPago = this.parametros.get('pagoPrueba');
        if (this.auth.getRol() === 'CLIENTE' && idPago && /^[1-9][0-9]*$/.test(idPago)) {
          void this.router.navigate(['/cliente', 'pago-de-prueba', idPago]);
          return;
        }
        void this.router.navigate([destino]);
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(
          err.status === 401
            ? 'Correo o contraseña incorrectos'
            : 'No se pudo conectar con el servidor'
        );
      },
    });
  }
}
