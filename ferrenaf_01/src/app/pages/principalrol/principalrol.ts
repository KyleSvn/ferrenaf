import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Rolservice } from '../../services/rolservice';
import { Rol } from '../../models/Rol';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-principalrol',
  imports: [FormsModule],
  templateUrl: './principalrol.html',
  styleUrl: './principalrol.css',
})
export class Principalrol implements OnInit {
  private servicio = inject(Rolservice);
  private todos: Rol[] = [];

  public esAdmin = inject(Authservice).getRol() === 'ADMIN';
  public listado = signal<Rol[]>([]);
  public verHistorial = signal(false);
  public mostrarForm = signal(false);
  public editandoId = signal<number | null>(null);
  public mensaje = signal('');
  public error = signal('');

  public nombre = '';
  public estado = true;

  ngOnInit(): void {
    this.listar();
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

  editar(item: Rol) {
    this.mensaje.set('');
    this.error.set('');
    this.editandoId.set(item.id);
    this.nombre = item.nombre;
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
    if (!this.nombre.trim()) {
      this.error.set('El nombre es obligatorio');
      return;
    }
    const datos = { nombre: this.nombre.trim(), estado: this.estado };
    const id = this.editandoId();
    const peticion = id === null ? this.servicio.guardar(datos) : this.servicio.actualizar(id, datos);

    peticion.subscribe({
      next: () => {
        this.mensaje.set(id === null ? 'Rol creado correctamente' : 'Rol actualizado correctamente');
        this.cancelar();
        this.listar();
      },
      error: (err) => {
        this.error.set(
          err.status === 0
            ? 'No se pudo conectar con el servidor'
            : 'No se pudo guardar. Revisa que los datos no estén repetidos.'
        );
      },
    });
  }

  eliminar(item: Rol) {
    if (!confirm(`¿Eliminar el rol "${item.nombre}"? Quedará guardado en el historial.`)) {
      return;
    }
    this.mensaje.set('');
    this.error.set('');
    this.servicio.eliminar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Rol eliminado. Quedó guardado en el historial.');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo eliminar. Intenta de nuevo.');
      },
    });
  }

  restaurar(item: Rol) {
    this.mensaje.set('');
    this.error.set('');
    this.servicio.restaurar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Rol restaurado correctamente');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo restaurar. Intenta de nuevo.');
      },
    });
  }

  private limpiar() {
    this.editandoId.set(null);
    this.nombre = '';
    this.estado = true;
  }
}
