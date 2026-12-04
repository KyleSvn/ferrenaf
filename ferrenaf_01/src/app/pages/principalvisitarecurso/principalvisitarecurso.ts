import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Recursoservice } from '../../services/recursoservice';
import { VisitaRecursoservice } from '../../services/visitarecursoservice';
import { VisitaTecnicaservice } from '../../services/visitatecnicaservice';
import { Recurso } from '../../models/Recurso';
import { VisitaRecurso } from '../../models/VisitaRecurso';
import { VisitaTecnica } from '../../models/VisitaTecnica';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-principalvisitarecurso',
  imports: [FormsModule],
  templateUrl: './principalvisitarecurso.html',
  styleUrl: './principalvisitarecurso.css',
})
export class Principalvisitarecurso implements OnInit {
  private servicio = inject(VisitaRecursoservice);
  private svcvisitas = inject(VisitaTecnicaservice);
  private svcrecursos = inject(Recursoservice);
  private auth = inject(Authservice);
  private todos: VisitaRecurso[] = [];
  private sesionId = this.auth.getSesion()?.id ?? 0;

  public rol = this.auth.getRol() ?? '';
  public puedeEditar = this.rol === 'ADMIN' || this.rol === 'TECNICO';
  public listado = signal<VisitaRecurso[]>([]);
  public visitas = signal<VisitaTecnica[]>([]);
  public recursos = signal<Recurso[]>([]);
  public verHistorial = signal(false);
  public mostrarForm = signal(false);
  public editandoId = signal<number | null>(null);
  public mensaje = signal('');
  public error = signal('');

  public visitaId: number | null = null;
  public recursoId: number | null = null;
  public cantidad: number | null = null;
  public costo: number | null = null;

  ngOnInit(): void {
    this.listar();
    this.svcvisitas.listar().subscribe({
      next: (data) => this.visitas.set(data.filter((visita) =>
        visita.estado !== 'REALIZADA' && (this.rol !== 'TECNICO' || visita.tecnico.id === this.sesionId)
      )),
    });
    this.svcrecursos.listar().subscribe({ next: (data) => this.recursos.set(data.filter((o) => o.estado)) });
  }

  // Cada rol ve solo lo que le corresponde
  private visible(item: VisitaRecurso): boolean {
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
    this.listado.set(this.todos.filter((item) => (item.recurso.nombre).toLowerCase().includes(t)));
  }

  nuevo() {
    this.limpiar();
    this.mostrarForm.set(true);
  }

  editar(item: VisitaRecurso) {
    this.mensaje.set('');
    this.error.set('');
    this.editandoId.set(item.id);
    this.visitaId = item.visita.id;
    this.recursoId = item.recurso.id;
    this.cantidad = item.cantidad;
    this.costo = item.costoUnitarioAplicado ?? null;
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
    if (this.recursoId === null) {
      this.error.set('Completa el campo: Recurso');
      return;
    }
    if (this.cantidad === null) {
      this.error.set('Completa el campo: Cantidad');
      return;
    }

    const datos = {
      visita: { id: this.visitaId },
      recurso: { id: this.recursoId },
      cantidad: this.cantidad,
      costoUnitarioAplicado: this.costo
    };
    const id = this.editandoId();
    const peticion = id === null ? this.servicio.guardar(datos) : this.servicio.actualizar(id, datos);

    peticion.subscribe({
      next: () => {
        this.mensaje.set(id === null ? 'Recurso de la visita creado correctamente' : 'Recurso de la visita actualizado correctamente');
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

  eliminar(item: VisitaRecurso) {
    if (!confirm('¿Eliminar el recurso de la visita? Quedará guardado en el historial.')) {
      return;
    }
    this.mensaje.set('');
    this.error.set('');
    this.servicio.eliminar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Recurso de la visita eliminado. Quedó guardado en el historial.');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo eliminar. Intenta de nuevo.');
      },
    });
  }

  restaurar(item: VisitaRecurso) {
    this.mensaje.set('');
    this.error.set('');
    this.servicio.restaurar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Recurso de la visita restaurado correctamente');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo restaurar. Intenta de nuevo.');
      },
    });
  }

  alElegirRecurso(id: number | null) {
    const recurso = this.recursos().find((r) => r.id === id);
    if (recurso && this.editandoId() === null) {
      this.costo = recurso.costoUnitarioRef ?? null;
    }
  }

  private limpiar() {
    this.editandoId.set(null);
    this.visitaId = null;
    this.recursoId = null;
    this.cantidad = null;
    this.costo = null;
  }
}
