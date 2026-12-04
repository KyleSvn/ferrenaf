import { actualizarListado } from '../../services/actualizar-listado';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cotizacionservice } from '../../services/cotizacionservice';
import { Solicitudservice } from '../../services/solicitudservice';
import { Cotizacion } from '../../models/Cotizacion';
import { Solicitud } from '../../models/Solicitud';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-principalcotizacion',
  imports: [FormsModule],
  templateUrl: './principalcotizacion.html',
  styleUrl: './principalcotizacion.css',
})
export class Principalcotizacion implements OnInit {
  private servicio = inject(Cotizacionservice);
  private svcSolicitudes = inject(Solicitudservice);
  private auth = inject(Authservice);
  private todos: Cotizacion[] = [];
  private refresco = actualizarListado<Cotizacion[]>();
  private filtro = '';
  private sesionId = this.auth.getSesion()?.id ?? 0;

  public rol = this.auth.getRol() ?? '';
  public puedeEditar = this.rol === 'ADMIN';
  public listado = signal<Cotizacion[]>([]);
  public solicitudes = signal<Solicitud[]>([]);
  public verHistorial = signal(false);
  public mostrarForm = signal(false);
  public editandoId = signal<number | null>(null);
  public mensaje = signal('');
  public error = signal('');

  public solicitudId: number | null = null;
  public costoBase: number | null = null;
  public pMargen: number | null = 0;
  public pIgv: number | null = 18;
  public estado: string = 'PENDIENTE';
  public urlPdf: string = '';

  ngOnInit(): void {
    this.refresco.conectar(
      () => this.verHistorial() ? this.servicio.listarEliminados() : this.servicio.listar(),
      data => {
        this.todos = data.filter(item => this.visible(item));
        this.buscar(this.filtro);
      },
      () => this.rol === 'ADMIN' && !this.verHistorial(),
    );
    this.listar();
    if (this.rol === 'ADMIN') {
      this.cargarSolicitudes();
    }
  }

  // Cada rol ve solo lo que le corresponde
  private visible(item: Cotizacion): boolean {
    return this.rol !== 'CLIENTE' || item.solicitud.cliente.id === this.sesionId;
  }

  listar() {
    this.refresco.solicitar();
  }

  alternarHistorial() {
    this.verHistorial.update((valor) => !valor);
    this.mostrarForm.set(false);
    this.mensaje.set('');
    this.error.set('');
    this.listar();
  }

  buscar(texto: string) {
    this.filtro = texto;
    const t = texto.trim().toLowerCase();
    if (t === '') {
      this.listado.set(this.todos);
      return;
    }
    this.listado.set(this.todos.filter((item) => ((item.estado ?? '')).toLowerCase().includes(t)));
  }

  private cargarSolicitudes() {
    this.svcSolicitudes.listar().subscribe({
      next: data => this.solicitudes.set(data.filter(item => item.estado === 'EN_PROCESO')),
      error: () => this.error.set('No se pudieron cargar las solicitudes en proceso.'),
    });
  }

  nuevo() {
    this.limpiar();
    this.cargarSolicitudes();
    this.mostrarForm.set(true);
  }

  editar(item: Cotizacion) {
    this.mensaje.set('');
    this.error.set('');
    this.editandoId.set(item.id);
    this.solicitudId = item.solicitud.id;
    this.costoBase = item.costoBaseTotal ?? null;
    this.pMargen = item.porcentajeMargen ?? 0;
    this.pIgv = item.porcentajeIgv ?? 18;
    this.estado = item.estado ?? 'PENDIENTE';
    this.urlPdf = item.urlPdfGenerado ?? '';
    this.mostrarForm.set(true);
  }

  cancelar() {
    this.mostrarForm.set(false);
    this.limpiar();
  }

  guardar() {
    this.mensaje.set('');
    this.error.set('');
    if (this.solicitudId === null) {
      this.error.set('Selecciona una solicitud en proceso.');
      return;
    }
    if (this.costoBase === null) {
      this.error.set('Completa el campo: Costo base total');
      return;
    }

    if (!Number.isFinite(this.costoBase) || this.costoBase < 0 || this.costoBase > 9_999_999_999.99) {
      this.error.set('Ingresa un costo base entre 0 y 9 999 999 999,99.');
      return;
    }
    const margen = this.pMargen ?? 0;
    const igv = this.pIgv ?? 0;
    if (!Number.isFinite(margen) || margen < 0 || margen > 999.99) {
      this.error.set('El margen debe estar entre 0 y 999,99 %.');
      return;
    }
    if (!Number.isFinite(igv) || igv < 0 || igv > 100) {
      this.error.set('El IGV debe estar entre 0 y 100 %.');
      return;
    }

    const datos = {
      solicitud: { id: this.solicitudId },
      costoBaseTotal: this.costoBase,
      porcentajeMargen: this.pMargen,
      porcentajeIgv: this.pIgv,
      estado: this.estado || null,
      urlPdfGenerado: this.urlPdf.trim() || null,
      montoMargen: this.montoMargen,
      montoIgv: this.montoIgv,
      precioFinal: this.precioFinal
    };
    const id = this.editandoId();
    const peticion = id === null ? this.servicio.guardar(datos) : this.servicio.actualizar(id, datos);

    peticion.subscribe({
      next: () => {
        this.mensaje.set(id === null ? 'Cotización creada correctamente' : 'Cotización actualizada correctamente');
        this.cancelar();
        this.listar();
      },
      error: (err) => {
        this.error.set(
          err.error?.error ?? (          err.status === 0
            ? 'No se pudo conectar con el servidor'
            : 'No se pudo guardar. Revisa los datos (puede que ya exista un registro igual).')
        );
      },
    });
  }

  eliminar(item: Cotizacion) {
    if (!confirm('¿Eliminar la cotización? Quedará guardada en el historial.')) {
      return;
    }
    this.mensaje.set('');
    this.error.set('');
    this.servicio.eliminar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Cotización eliminada. Quedó guardada en el historial.');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo eliminar. Intenta de nuevo.');
      },
    });
  }

  restaurar(item: Cotizacion) {
    this.mensaje.set('');
    this.error.set('');
    this.servicio.restaurar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Cotización restaurada correctamente');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo restaurar. Intenta de nuevo.');
      },
    });
  }

  // Los montos se calculan solos a partir del costo base y los porcentajes
  get montoMargen(): number {
    return this.redondear(((this.costoBase ?? 0) * (this.pMargen ?? 0)) / 100);
  }

  get montoIgv(): number {
    return this.redondear((((this.costoBase ?? 0) + this.montoMargen) * (this.pIgv ?? 0)) / 100);
  }

  get precioFinal(): number {
    return this.redondear((this.costoBase ?? 0) + this.montoMargen + this.montoIgv);
  }

  private redondear(valor: number): number {
    return Math.round(valor * 100) / 100;
  }

  private limpiar() {
    this.editandoId.set(null);
    this.solicitudId = null;
    this.costoBase = null;
    this.pMargen = 0;
    this.pIgv = 18;
    this.estado = 'PENDIENTE';
    this.urlPdf = '';
  }
}
