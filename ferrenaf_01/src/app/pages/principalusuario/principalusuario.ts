import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Usuarioservice } from '../../services/usuarioservice';
import { Rolservice } from '../../services/rolservice';
import { Usuario } from '../../models/Usuario';
import { Rol } from '../../models/Rol';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-principalusuario',
  imports: [FormsModule],
  templateUrl: './principalusuario.html',
  styleUrl: './principalusuario.css',
})
export class Principalusuario implements OnInit {
  private servicio = inject(Usuarioservice);
  private rolservice = inject(Rolservice);
  private auth = inject(Authservice);
  private todos: Usuario[] = [];

  public esAdmin = this.auth.getRol() === 'ADMIN';
  public listado = signal<Usuario[]>([]);
  public roles = signal<Rol[]>([]);
  public verHistorial = signal(false);
  public mostrarForm = signal(false);
  public editandoId = signal<number | null>(null);
  public mensaje = signal('');
  public error = signal('');

  public rolId: number | null = null;
  public correo = '';
  public password = '';
  public telefono = '';
  public tipoDocumento = 'DNI';
  public numeroDocumento = '';
  public nombres = '';
  public apellidos = '';
  public razonSocial = '';
  public estado = true;

  ngOnInit(): void {
    this.listar();
    this.rolservice.listar().subscribe({ next: (data) => this.roles.set(data) });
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
    this.listado.set(
      this.todos.filter((item) =>
        [item.nombres, item.apellidos, item.razonSocial, item.correo].join(' ').toLowerCase().includes(t)
      )
    );
  }

  nuevo() {
    this.limpiar();
    this.mostrarForm.set(true);
  }

  editar(item: Usuario) {
    this.mensaje.set('');
    this.error.set('');
    this.editandoId.set(item.id);
    this.rolId = item.rol.id;
    this.correo = item.correo;
    this.password = '';
    this.telefono = item.telefono ?? '';
    this.tipoDocumento = item.tipoDocumento ?? 'DNI';
    this.numeroDocumento = item.numeroDocumento ?? '';
    this.nombres = item.nombres ?? '';
    this.apellidos = item.apellidos ?? '';
    this.razonSocial = item.razonSocial ?? '';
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
    const id = this.editandoId();

    if (this.rolId === null) {
      this.error.set('Selecciona un rol');
      return;
    }
    if (!this.correo.trim()) {
      this.error.set('El correo es obligatorio');
      return;
    }
    if (id === null && !this.password) {
      this.error.set('La contraseña es obligatoria');
      return;
    }
    const esRuc = this.tipoDocumento === 'RUC';
    const razonSocial = esRuc ? this.razonSocial.trim() || null : null;
    if (!this.nombres.trim() && !razonSocial) {
      this.error.set(esRuc ? 'Ingresa los nombres o la razón social' : 'Ingresa los nombres');
      return;
    }

    const datos: Record<string, unknown> = {
      rol: { id: this.rolId },
      correo: this.correo.trim(),
      telefono: this.telefono.trim() || null,
      tipoDocumento: this.tipoDocumento || null,
      numeroDocumento: this.numeroDocumento.trim() || null,
      nombres: this.nombres.trim() || null,
      apellidos: this.apellidos.trim() || null,
      razonSocial,
      estado: this.estado,
    };
    if (this.password) {
      datos['passwordHash'] = this.password;
    }

    const peticion = id === null ? this.servicio.guardar(datos) : this.servicio.actualizar(id, datos);
    peticion.subscribe({
      next: () => {
        this.mensaje.set(id === null ? 'Usuario creado correctamente' : 'Usuario actualizado correctamente');
        this.cancelar();
        this.listar();
      },
      error: (err) => {
        this.error.set(
          err.status === 0
            ? 'No se pudo conectar con el servidor'
            : 'No se pudo guardar. Revisa que el correo o el documento no estén repetidos.'
        );
      },
    });
  }

  eliminar(item: Usuario) {
    if (item.id === this.auth.getSesion()?.id) {
      this.mensaje.set('');
      this.error.set('No puedes eliminar tu propio usuario');
      return;
    }
    if (!confirm(`¿Eliminar al usuario "${item.correo}"? Quedará guardado en el historial.`)) {
      return;
    }
    this.mensaje.set('');
    this.error.set('');
    this.servicio.eliminar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Usuario eliminado. Quedó guardado en el historial.');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo eliminar. Intenta de nuevo.');
      },
    });
  }

  restaurar(item: Usuario) {
    this.mensaje.set('');
    this.error.set('');
    this.servicio.restaurar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Usuario restaurado correctamente');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo restaurar. Intenta de nuevo.');
      },
    });
  }

  private limpiar() {
    this.editandoId.set(null);
    this.rolId = null;
    this.correo = '';
    this.password = '';
    this.telefono = '';
    this.tipoDocumento = 'DNI';
    this.numeroDocumento = '';
    this.nombres = '';
    this.apellidos = '';
    this.razonSocial = '';
    this.estado = true;
  }
}
