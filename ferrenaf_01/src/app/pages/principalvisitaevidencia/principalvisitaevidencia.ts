import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { VisitaEvidenciaservice } from '../../services/visitaevidenciaservice';
import { VisitaTecnicaservice } from '../../services/visitatecnicaservice';
import { VisitaEvidencia } from '../../models/VisitaEvidencia';
import { VisitaTecnica } from '../../models/VisitaTecnica';
import { Authservice } from '../../services/authservice';
import { Archivoservice } from '../../services/archivoservice';

@Component({
  selector: 'app-principalvisitaevidencia',
  imports: [FormsModule],
  templateUrl: './principalvisitaevidencia.html',
  styleUrl: './principalvisitaevidencia.css',
})
export class Principalvisitaevidencia implements OnInit {
  private servicio = inject(VisitaEvidenciaservice);
  private svcvisitas = inject(VisitaTecnicaservice);
  private auth = inject(Authservice);
  private archivos = inject(Archivoservice);
  private todos: VisitaEvidencia[] = [];
  private sesionId = this.auth.getSesion()?.id ?? 0;

  public rol = this.auth.getRol() ?? '';
  public puedeEditar = this.rol === 'ADMIN' || this.rol === 'TECNICO';
  public listado = signal<VisitaEvidencia[]>([]);
  public visitas = signal<VisitaTecnica[]>([]);
  public verHistorial = signal(false);
  public mostrarForm = signal(false);
  public editandoId = signal<number | null>(null);
  public mensaje = signal('');
  public error = signal('');

  public visitaId: number | null = null;
  public url: string = '';
  public archivo: File | null = null;
  public subiendo = signal(false);

  ngOnInit(): void {
    this.listar();
    this.svcvisitas.listar().subscribe({
      next: (data) => this.visitas.set(data.filter((visita) =>
        visita.estado !== 'REALIZADA' && (this.rol !== 'TECNICO' || visita.tecnico.id === this.sesionId)
      )),
    });
  }

  // Cada rol ve solo lo que le corresponde
  private visible(item: VisitaEvidencia): boolean {
    return this.rol !== 'TECNICO' || item.visita.tecnico.id === this.sesionId;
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
    this.listado.set(this.todos.filter((item) => (item.urlFoto).toLowerCase().includes(t)));
  }

  nuevo() {
    this.limpiar();
    this.mostrarForm.set(true);
  }

  editar(item: VisitaEvidencia) {
    this.mensaje.set('');
    this.error.set('');
    this.editandoId.set(item.id);
    this.visitaId = item.visita.id;
    this.url = item.urlFoto;
    this.archivo = null;
    this.mostrarForm.set(true);
  }

  cancelar() {
    this.mostrarForm.set(false);
    this.limpiar();
  }

  guardar() {
    this.mensaje.set('');
    this.error.set('');
    if (this.visitaId === null) {
      this.error.set('Completa el campo: Visita');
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
      visita: { id: this.visitaId },
      urlFoto: this.url
    };
    const id = this.editandoId();
    const peticion = id === null ? this.servicio.guardar(datos) : this.servicio.actualizar(id, datos);

    peticion.subscribe({
      next: () => {
        this.mensaje.set(id === null ? 'Evidencia creada correctamente' : 'Evidencia actualizada correctamente');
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

  eliminar(item: VisitaEvidencia) {
    if (!confirm('¿Eliminar la evidencia? Quedará guardada en el historial.')) {
      return;
    }
    this.mensaje.set('');
    this.error.set('');
    this.servicio.eliminar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Evidencia eliminada. Quedó guardada en el historial.');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo eliminar. Intenta de nuevo.');
      },
    });
  }

  restaurar(item: VisitaEvidencia) {
    this.mensaje.set('');
    this.error.set('');
    this.servicio.restaurar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Evidencia restaurada correctamente');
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
    this.visitaId = null;
    this.url = '';
    this.archivo = null;
  }
}
