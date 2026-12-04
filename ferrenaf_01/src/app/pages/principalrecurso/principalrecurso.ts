import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Recursoservice } from '../../services/recursoservice';
import { CategoriaRecursoservice } from '../../services/categoriarecursoservice';
import { Recurso } from '../../models/Recurso';
import { CategoriaRecurso } from '../../models/CategoriaRecurso';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-principalrecurso',
  imports: [FormsModule],
  templateUrl: './principalrecurso.html',
  styleUrl: './principalrecurso.css',
})
export class Principalrecurso implements OnInit {
  private servicio = inject(Recursoservice);
  private categoriaservice = inject(CategoriaRecursoservice);
  private todos: Recurso[] = [];

  public esAdmin = inject(Authservice).getRol() === 'ADMIN';
  public listado = signal<Recurso[]>([]);
  public categorias = signal<CategoriaRecurso[]>([]);
  public verHistorial = signal(false);
  public mostrarForm = signal(false);
  public editandoId = signal<number | null>(null);
  public mensaje = signal('');
  public error = signal('');

  public categoriaId: number | null = null;
  public nombre = '';
  public unidadMedida = '';
  public costo: number | null = null;
  public estado = true;

  ngOnInit(): void {
    this.listar();
    this.categoriaservice.listar().subscribe({ next: (data) => this.categorias.set(data) });
  }

  listar() {
    const peticion = this.verHistorial() ? this.servicio.listarEliminados() : this.servicio.listar();
    peticion.subscribe({
      next: (data) => {
        this.todos = data;
        this.listado.set(data);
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
    this.listado.set(this.todos.filter((item) => item.nombre.toLowerCase().includes(t)));
  }

  nuevo() {
    this.limpiar();
    this.mostrarForm.set(true);
  }

  editar(item: Recurso) {
    this.mensaje.set('');
    this.error.set('');
    this.editandoId.set(item.id);
    this.categoriaId = item.categoria.id;
    this.nombre = item.nombre;
    this.unidadMedida = item.unidadMedida ?? '';
    this.costo = item.costoUnitarioRef ?? null;
    this.estado = item.estado;
    this.mostrarForm.set(true);
  }

  cancelar() {
    this.mostrarForm.set(false);
    this.limpiar();
  }

  guardar() {
    this.mensaje.set('');
    this.error.set('');

    if (this.categoriaId === null) {
      this.error.set('Selecciona una categoría');
      return;
    }
    if (!this.nombre.trim()) {
      this.error.set('El nombre es obligatorio');
      return;
    }

    const datos = {
      categoria: { id: this.categoriaId },
      nombre: this.nombre.trim(),
      unidadMedida: this.unidadMedida.trim() || null,
      costoUnitarioRef: this.costo,
      estado: this.estado,
    };
    const id = this.editandoId();
    const peticion = id === null ? this.servicio.guardar(datos) : this.servicio.actualizar(id, datos);

    peticion.subscribe({
      next: () => {
        this.mensaje.set(id === null ? 'Recurso creado correctamente' : 'Recurso actualizado correctamente');
        this.cancelar();
        this.listar();
      },
      error: (err) => {
        this.error.set(
          err.status === 0 ? 'No se pudo conectar con el servidor' : 'No se pudo guardar. Revisa los datos.'
        );
      },
    });
  }

  eliminar(item: Recurso) {
    if (!confirm(`¿Eliminar el recurso "${item.nombre}"? Quedará guardado en el historial.`)) {
      return;
    }
    this.mensaje.set('');
    this.error.set('');
    this.servicio.eliminar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Recurso eliminado. Quedó guardado en el historial.');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo eliminar. Intenta de nuevo.');
      },
    });
  }

  restaurar(item: Recurso) {
    this.mensaje.set('');
    this.error.set('');
    this.servicio.restaurar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Recurso restaurado correctamente');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo restaurar. Intenta de nuevo.');
      },
    });
  }

  private limpiar() {
    this.editandoId.set(null);
    this.categoriaId = null;
    this.nombre = '';
    this.unidadMedida = '';
    this.costo = null;
    this.estado = true;
  }
}
