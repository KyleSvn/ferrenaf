import { Component, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Authservice } from '../../services/authservice';

type DatosDocumento = { nombres: string; apellidos: string } | { razonSocial: string };

@Component({
  selector: 'app-registro',
  imports: [FormsModule, RouterLink],
  templateUrl: './registro.html',
  styleUrl: './registro.css',
})
export class Registro {
  private auth = inject(Authservice);
  private router = inject(Router);

  public tipoDocumento = 'DNI';
  public numeroDocumento = '';
  public nombres = '';
  public apellidos = '';
  public razonSocial = '';
  public correo = '';
  public telefono = '';
  public password = '';
  public confirmacion = '';

  public verClave = signal(false);
  public cargando = signal(false);
  public error = signal('');

  // Con RUC se registra una empresa (razón social); con DNI o CE, una persona
  get esEmpresa(): boolean {
    return this.tipoDocumento === 'RUC';
  }

  public autorizaConsultaDocumento = false;
  public consultandoDocumento = signal(false);
  public estadoDocumento = signal('');
  private consultaDocumento?: Subscription;
  private datosDocumento?: DatosDocumento;

  cambiarDocumento(tipo: string, numero: string) {
    this.cancelarConsultaDocumento();
    if (tipo !== this.tipoDocumento) this.autorizaConsultaDocumento = false;
    this.tipoDocumento = tipo;
    this.numeroDocumento = numero;
    this.consultarDocumento();
  }

  cambiarAutorizacionDocumento(autoriza: boolean) {
    this.cancelarConsultaDocumento();
    this.autorizaConsultaDocumento = autoriza;
    this.consultarDocumento();
  }

  private cancelarConsultaDocumento() {
    this.consultaDocumento?.unsubscribe();
    this.consultandoDocumento.set(false);
    this.estadoDocumento.set('');
    if (this.datosDocumento && 'razonSocial' in this.datosDocumento) {
      if (this.razonSocial === this.datosDocumento.razonSocial) this.razonSocial = '';
    } else if (this.datosDocumento) {
      if (this.nombres === this.datosDocumento.nombres) this.nombres = '';
      if (this.apellidos === this.datosDocumento.apellidos) this.apellidos = '';
    }
    this.datosDocumento = undefined;
  }

  private consultarDocumento() {
    const numero = this.numeroDocumento.trim();
    const esDni = this.tipoDocumento === 'DNI';
    if (!this.autorizaConsultaDocumento ||
        !(esDni ? /^[0-9]{8}$/.test(numero) : this.esEmpresa && /^[0-9]{11}$/.test(numero))) return;

    this.consultandoDocumento.set(true);
    const solicitud: Observable<DatosDocumento> = esDni
      ? this.auth.consultarDni(numero)
      : this.auth.consultarRuc(numero);
    this.consultaDocumento = solicitud.subscribe({
      next: (datos) => {
        this.datosDocumento = datos;
        if ('razonSocial' in datos) {
          this.razonSocial = datos.razonSocial;
          this.estadoDocumento.set('Revisa la razón social antes de crear tu cuenta.');
        } else {
          this.nombres = datos.nombres;
          this.apellidos = datos.apellidos;
          this.estadoDocumento.set('Revisa los nombres y apellidos antes de crear tu cuenta.');
        }
        this.consultandoDocumento.set(false);
      },
      error: (err) => {
        const aviso = err.error?.error ?? 'No se pudo consultar el documento.';
        this.estadoDocumento.set(aviso + ' Puedes completar tus datos a mano.');
        this.consultandoDocumento.set(false);
      },
    });
  }

  registrar() {
    if (this.consultandoDocumento()) return;
    this.error.set('');

    const numero = this.numeroDocumento.trim();
    if (this.tipoDocumento === 'DNI' && !/^[0-9]{8}$/.test(numero)) {
      this.error.set('El DNI debe tener 8 dígitos');
      return;
    }
    if (this.tipoDocumento === 'RUC' && !/^[0-9]{11}$/.test(numero)) {
      this.error.set('El RUC debe tener 11 dígitos');
      return;
    }
    if (this.tipoDocumento === 'CE' && !/^[A-Za-z0-9]{8,12}$/.test(numero)) {
      this.error.set('El carné de extranjería debe tener entre 8 y 12 letras o números');
      return;
    }
    if (this.esEmpresa && !this.razonSocial.trim()) {
      this.error.set('Ingresa la razón social de la empresa');
      return;
    }
    if (!this.esEmpresa && (!this.nombres.trim() || !this.apellidos.trim())) {
      this.error.set('Ingresa tus nombres y apellidos');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(this.correo.trim())) {
      this.error.set('Ingresa un correo válido');
      return;
    }
    if (!/^[+0-9\s-]{7,20}$/.test(this.telefono.trim())) {
      this.error.set('Ingresa un teléfono válido (solo números, mínimo 7 dígitos)');
      return;
    }
    if (this.password.length < 8) {
      this.error.set('La contraseña debe tener al menos 8 caracteres');
      return;
    }
    if (this.password !== this.confirmacion) {
      this.error.set('Las contraseñas no coinciden');
      return;
    }

    this.cargando.set(true);
    this.auth
      .registrar({
        tipoDocumento: this.tipoDocumento,
        numeroDocumento: numero,
        nombres: this.esEmpresa ? null : this.nombres.trim(),
        apellidos: this.esEmpresa ? null : this.apellidos.trim(),
        razonSocial: this.esEmpresa ? this.razonSocial.trim() : null,
        correo: this.correo.trim(),
        telefono: this.telefono.trim(),
        password: this.password,
      })
      .subscribe({
        next: () => {
          this.cargando.set(false);
          this.router.navigate([this.auth.rutaInicio()]);
        },
        error: (err) => {
          this.cargando.set(false);
          this.error.set(
            err.error?.error ?? (err.status === 0 ? 'No se pudo conectar con el servidor' : 'No se pudo crear la cuenta')
          );
        },
      });
  }
}
