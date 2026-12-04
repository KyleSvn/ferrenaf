import { actualizarListado } from '../../services/actualizar-listado';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Solicitudservice } from '../../services/solicitudservice';
import { Usuarioservice } from '../../services/usuarioservice';
import { Solicitud } from '../../models/Solicitud';
import { Usuario } from '../../models/Usuario';
import { Authservice } from '../../services/authservice';
import { mapaActivo } from '../../services/mapaservice';
import { MapaDireccion } from '../../componentes/mapa-direccion/mapa-direccion';

@Component({
  selector: 'app-principalsolicitud',
  imports: [FormsModule, MapaDireccion],
  templateUrl: './principalsolicitud.html',
  styleUrl: './principalsolicitud.css',
})
export class Principalsolicitud implements OnInit {
  private servicio = inject(Solicitudservice);
  private svcclientes = inject(Usuarioservice);
  private auth = inject(Authservice);
  private todos: Solicitud[] = [];
  private refresco = actualizarListado<Solicitud[]>();
  private filtro = '';
  private sesionId = this.auth.getSesion()?.id ?? 0;

  public rol = this.auth.getRol() ?? '';
  public puedeEditar = this.rol === 'ADMIN' || this.rol === 'CLIENTE';
  public listado = signal<Solicitud[]>([]);
  public clientes = signal<Usuario[]>([]);
  public verHistorial = signal(false);
  public mostrarForm = signal(false);
  public editandoId = signal<number | null>(null);
  public mensaje = signal('');
  public error = signal('');

  public clienteId: number | null = null;
  public descripcion: string = '';
  public direccion: string = '';
  public latitud: number | null = null;
  public longitud: number | null = null;
  public telefono: string = '';
  public estado: string = 'PENDIENTE';
  public observaciones: string = '';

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
      this.svcclientes.listar().subscribe({ next: (data) => this.clientes.set(data.filter((o) => o.rol.nombre.toUpperCase() === 'CLIENTE')) });
    }
  }

  // Cada rol ve solo lo que le corresponde
  private visible(item: Solicitud): boolean {
    return this.rol !== 'CLIENTE' || item.cliente.id === this.sesionId;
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
    this.listado.set(this.todos.filter((item) => ([item.descripcionServicio, item.direccionServicio].join(' ')).toLowerCase().includes(t)));
  }

  nuevo() {
    this.limpiar();
    if (this.rol === 'CLIENTE') {
      this.clienteId = this.sesionId;
      this.telefono = this.auth.getSesion()?.telefono ?? '';
    }
    this.mostrarForm.set(true);
  }

  // Al elegir el cliente, se sugiere su teléfono (se puede cambiar)
  alElegirCliente(id: number | null) {
    if (this.editandoId() !== null) {
      return;
    }
    const cliente = this.clientes().find((c) => c.id === id);
    this.telefono = cliente?.telefono ?? '';
  }

  editar(item: Solicitud) {
    this.mensaje.set('');
    this.error.set('');
    this.editandoId.set(item.id);
    this.clienteId = item.cliente.id;
    this.descripcion = item.descripcionServicio ?? '';
    this.direccion = item.direccionServicio ?? '';
    this.latitud = item.latitud ?? null;
    this.longitud = item.longitud ?? null;
    this.telefono = item.telefonoContacto ?? '';
    this.estado = item.estado ?? 'PENDIENTE';
    this.observaciones = item.observacionesArea ?? '';
    this.mostrarForm.set(true);
  }

  cancelar() {
    this.mostrarForm.set(false);
    this.limpiar();
  }

  guardar() {
    this.mensaje.set('');
    this.error.set('');
    if (this.rol === 'CLIENTE') {
      this.clienteId = this.sesionId;
    }
    if (this.clienteId === null) {
      this.error.set('Completa el campo: Cliente');
      return;
    }
    if (!this.descripcion.trim()) {
      this.error.set('Completa el campo: Descripción del servicio');
      return;
    }
    if (!this.direccion.trim()) {
      this.error.set('Completa el campo: Dirección del servicio');
      return;
    }
    // Al crear una solicitud, la ubicación debe quedar fijada en el mapa (si el mapa está activado)
    if (this.editandoId() === null && mapaActivo() && (this.latitud === null || this.longitud === null)) {
      this.error.set('Fija la ubicación exacta en el mapa: pulsa "Buscar en el mapa" o haz clic sobre el mapa');
      return;
    }
    if (!/^[+0-9\s-]{7,20}$/.test(this.telefono.trim())) {
      this.error.set('Ingresa un teléfono de contacto válido (solo números, mínimo 7 dígitos)');
      return;
    }

    const datos = {
      cliente: { id: this.clienteId },
      descripcionServicio: this.descripcion.trim() || null,
      direccionServicio: this.direccion.trim() || null,
      latitud: this.latitud,
      longitud: this.longitud,
      telefonoContacto: this.telefono.trim(),
      estado: this.estado || null,
      observacionesArea: this.observaciones.trim() || null
    };
    const id = this.editandoId();
    const peticion = id === null ? this.servicio.guardar(datos) : this.servicio.actualizar(id, datos);

    peticion.subscribe({
      next: () => {
        this.mensaje.set(id === null ? 'Solicitud creada correctamente' : 'Solicitud actualizada correctamente');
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

  eliminar(item: Solicitud) {
    if (!confirm('¿Eliminar la solicitud? Quedará guardada en el historial.')) {
      return;
    }
    this.mensaje.set('');
    this.error.set('');
    this.servicio.eliminar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Solicitud eliminada. Quedó guardada en el historial.');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo eliminar. Intenta de nuevo.');
      },
    });
  }

  restaurar(item: Solicitud) {
    this.mensaje.set('');
    this.error.set('');
    this.servicio.restaurar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Solicitud restaurada correctamente');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo restaurar. Intenta de nuevo.');
      },
    });
  }

  private limpiar() {
    this.editandoId.set(null);
    this.clienteId = null;
    this.descripcion = '';
    this.direccion = '';
    this.latitud = null;
    this.longitud = null;
    this.telefono = '';
    this.estado = 'PENDIENTE';
    this.observaciones = '';
  }
}
