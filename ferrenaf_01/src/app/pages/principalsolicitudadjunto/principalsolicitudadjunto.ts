import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Solicitudservice } from '../../services/solicitudservice';
import { SolicitudAdjuntoservice } from '../../services/solicitudadjuntoservice';
import { Solicitud } from '../../models/Solicitud';
import { SolicitudAdjunto } from '../../models/SolicitudAdjunto';
import { Authservice } from '../../services/authservice';
import { Archivoservice } from '../../services/archivoservice';

@Component({
  selector: 'app-principalsolicitudadjunto',
  imports: [FormsModule],
  templateUrl: './principalsolicitudadjunto.html',
  styleUrl: './principalsolicitudadjunto.css',
})
export class Principalsolicitudadjunto implements OnInit {
  private servicio = inject(SolicitudAdjuntoservice);
  private svcsolicitudes = inject(Solicitudservice);
  private auth = inject(Authservice);
  private archivos = inject(Archivoservice);
  private todos: SolicitudAdjunto[] = [];
  private sesionId = this.auth.getSesion()?.id ?? 0;

  public rol = this.auth.getRol() ?? '';
  public puedeEditar = this.rol === 'ADMIN' || this.rol === 'CLIENTE';
  public listado = signal<SolicitudAdjunto[]>([]);
  public solicitudes = signal<Solicitud[]>([]);
  public verHistorial = signal(false);
  public mostrarForm = signal(false);
  public editandoId = signal<number | null>(null);
  public mensaje = signal('');
  public error = signal('');

  public solicitudId: number | null = null;
  public url: string = '';
  public archivo: File | null = null;
  public subiendo = signal(false);
  public tipo: string = 'IMAGEN';

  ngOnInit(): void {
    this.listar();
    this.svcsolicitudes.listar().subscribe({ next: (data) => this.solicitudes.set(data.filter((o) => this.rol !== 'CLIENTE' || o.cliente.id === this.sesionId)) });
  }

  // Cada rol ve solo lo que le corresponde
  private visible(item: SolicitudAdjunto): boolean {
    return this.rol !== 'CLIENTE' || item.solicitud.cliente.id === this.sesionId;
  }

  listar() {
    const peticion = this.verHistorial() ? this.servicio.listarEliminados() : this.servicio.listar();
    peticion.subscribe({
      next: (data) => {
        this.todos = data.filter((item) => this.visible(item));
        this.listado.set(this.todos);
      },
    });
  }

  alternarHistorial() {
    this.verHistorial.update((valor) => !valor);
    this.mostrarForm.set(false);
    this.mensaje.set('');
    this.error.set('');
    this.listar();
  }

  buscar(texto: string) {
    const t = texto.trim().toLowerCase();
    if (t === '') {
      this.listado.set(this.todos);
      return;
    }
    this.listado.set(this.todos.filter((item) => ([item.tipoArchivo, item.urlArchivo].join(' ')).toLowerCase().includes(t)));
  }

  nuevo() {
    this.limpiar();
    this.mostrarForm.set(true);
  }

  editar(item: SolicitudAdjunto) {
    this.mensaje.set('');
    this.error.set('');
    this.editandoId.set(item.id);
    this.solicitudId = item.solicitud.id;
    this.url = item.urlArchivo;
    this.archivo = null;
    this.tipo = item.tipoArchivo ?? 'IMAGEN';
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
      this.error.set('Completa el campo: Solicitud');
      return;
    }
    if (!this.url.trim() && this.archivo === null) {
      this.error.set('Selecciona un archivo');
      return;
    }

    if (this.archivo !== null) {
      this.subiendo.set(true);
      this.archivos.subir(this.archivo).subscribe({
        next: (respuesta) => {
          this.url = respuesta.url;
          this.subiendo.set(false);
          this.enviar();
        },
        error: (err) => {
          this.subiendo.set(false);
          this.error.set(
            err.status === 413
              ? 'El archivo es muy grande (máximo 10 MB)'
              : 'No se pudo subir el archivo. Usa una imagen, PDF o documento de Office.'
          );
        },
      });
      return;
    }
    this.enviar();
  }

  private enviar() {
    const datos = {
      solicitud: { id: this.solicitudId },
      urlArchivo: this.url,
      tipoArchivo: this.tipo || null
    };
    const id = this.editandoId();
    const peticion = id === null ? this.servicio.guardar(datos) : this.servicio.actualizar(id, datos);

    peticion.subscribe({
      next: () => {
        this.mensaje.set(id === null ? 'Adjunto creado correctamente' : 'Adjunto actualizado correctamente');
        this.cancelar();
        this.listar();
      },
      error: (err) => {
        this.error.set(
          err.status === 0
            ? 'No se pudo conectar con el servidor'
            : 'No se pudo guardar. Revisa los datos (puede que ya exista un registro igual).'
        );
      },
    });
  }

  eliminar(item: SolicitudAdjunto) {
    if (!confirm('¿Eliminar el adjunto? Quedará guardado en el historial.')) {
      return;
    }
    this.mensaje.set('');
    this.error.set('');
    this.servicio.eliminar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Adjunto eliminado. Quedó guardado en el historial.');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo eliminar. Intenta de nuevo.');
      },
    });
  }

  restaurar(item: SolicitudAdjunto) {
    this.mensaje.set('');
    this.error.set('');
    this.servicio.restaurar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Adjunto restaurado correctamente');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo restaurar. Intenta de nuevo.');
      },
    });
  }

  elegirArchivo(evento: Event) {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files && entrada.files.length > 0 ? entrada.files[0] : null;
    if (archivo !== null && archivo.size > 10 * 1024 * 1024) {
      this.error.set('El archivo es muy grande (máximo 10 MB)');
      entrada.value = '';
      this.archivo = null;
      return;
    }
    this.error.set('');
    this.archivo = archivo;
  }

  enlace(url: string): string {
    return this.archivos.urlCompleta(url);
  }

  private limpiar() {
    this.editandoId.set(null);
    this.solicitudId = null;
    this.url = '';
    this.archivo = null;
    this.tipo = 'IMAGEN';
  }
}
