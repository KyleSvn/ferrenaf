import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cotizacionservice } from '../../services/cotizacionservice';
import { Usuarioservice } from '../../services/usuarioservice';
import { VisitaTecnicaservice } from '../../services/visitatecnicaservice';
import { Solicitud } from '../../models/Solicitud';
import { Usuario } from '../../models/Usuario';
import { VisitaTecnica } from '../../models/VisitaTecnica';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-principalvisitatecnica',
  imports: [FormsModule],
  templateUrl: './principalvisitatecnica.html',
  styleUrl: './principalvisitatecnica.css',
})
export class Principalvisitatecnica implements OnInit {
  private servicio = inject(VisitaTecnicaservice);
  private svcCotizaciones = inject(Cotizacionservice);
  private svctecnicos = inject(Usuarioservice);
  private auth = inject(Authservice);
  private todos: VisitaTecnica[] = [];
  private sesionId = this.auth.getSesion()?.id ?? 0;

  public rol = this.auth.getRol() ?? '';
  public puedeEditar = this.rol === 'ADMIN' || this.rol === 'TECNICO';
  public listado = signal<VisitaTecnica[]>([]);
  public solicitudesAprobadas = signal<Solicitud[]>([]);
  public tecnicos = signal<Usuario[]>([]);
  public verHistorial = signal(false);
  public mostrarForm = signal(false);
  public editandoId = signal<number | null>(null);
  public mensaje = signal('');
  public error = signal('');

  public solicitudId: number | null = null;
  public tecnicoId: number | null = null;
  public fecha: string = '';
  public hora: string = '';
  public fechaInvalida = signal(false);
  public horaInvalida = signal(false);
  private fechaOriginal = '';
  private horaOriginal = '';
  public horas: number | null = null;
  public resultado: string = '';
  public estado: string = 'PROGRAMADA';

  ngOnInit(): void {
    this.listar();
    if (this.rol === 'ADMIN') {
      this.svctecnicos.listar().subscribe({ next: (data) => this.tecnicos.set(data.filter((o) => o.rol.nombre.toUpperCase() === 'TECNICO')) });
    }
  }

  // Cada rol ve solo lo que le corresponde
  private visible(item: VisitaTecnica): boolean {
    return this.rol !== 'TECNICO' || item.tecnico.id === this.sesionId;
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
    this.listado.set(this.todos.filter((item) => ((item.estado ?? '')).toLowerCase().includes(t)));
  }


  private cargarSolicitudesAprobadas() {
    this.svcCotizaciones.listar().subscribe({
      next: data => this.solicitudesAprobadas.set(
        [...new Map(data.filter(c => c.estado === 'APROBADA' && c.fechaAprobacion && c.clienteAprobador
          && c.pagoPrueba?.estado === 'PAGADO' && c.solicitud.estado === 'EN_PROCESO')
          .map(c => [c.solicitud.id, c.solicitud])).values()]),
      error: () => this.error.set('No se pudieron cargar las solicitudes con cotización aprobada y pago confirmado.'),
    });
  }

  nuevo() {
    this.limpiar();
    this.cargarSolicitudesAprobadas();
    this.mostrarForm.set(true);
  }

  editar(item: VisitaTecnica) {
    this.mensaje.set('');
    this.error.set('');
    this.editandoId.set(item.id);
    this.solicitudId = item.solicitud.id;
    this.tecnicoId = item.tecnico.id;
    this.fecha = item.fechaProgramada ?? '';
    this.hora = (item.horaProgramada ?? '').substring(0, 5);
    this.fechaOriginal = this.fecha;
    this.fechaInvalida.set(false);
    this.horaInvalida.set(false);
    this.horaOriginal = this.hora;
    this.horas = item.tiempoEstimadoHoras ?? null;
    this.resultado = item.resultadoInspeccion ?? '';
    this.estado = item.estado ?? 'PROGRAMADA';
    this.mostrarForm.set(true);
  }

  cancelar() {
    this.mostrarForm.set(false);
    this.limpiar();
  }

  guardar() {
    this.mensaje.set('');
    this.error.set('');
    if (this.rol === 'TECNICO') {
      this.tecnicoId = this.sesionId;
    }
    if (this.solicitudId === null) {
      this.error.set('Completa el campo: Solicitud');
      return;
    }
    if (this.tecnicoId === null) {
      this.error.set('Completa el campo: Técnico');
      return;
    }

    // Si se escribió una fecha o una hora que no existe (30 de febrero, 32 de enero...), el navegador
    // deja el campo vacío sin avisar; aquí se detecta para no guardar la visita sin fecha por error
    if (this.fechaInvalida()) {
      this.error.set('La fecha no es válida: ese día no existe en el calendario. Corrígela o elígela del calendario');
      return;
    }
    if (this.horaInvalida()) {
      this.error.set('La hora no es válida. Corrígela o elígela del reloj');
      return;
    }
    if (this.estado === 'PROGRAMADA' && (!this.fecha || !this.hora)) {
      this.error.set('Completa la fecha y la hora de la visita programada.');
      return;
    }

    // No se permite programar en un día u hora que ya pasaron.
    // Al editar solo se revisa si se cambió la fecha o la hora (una visita antigua se puede seguir editando).
    if (this.fecha) {
      const cambio = this.editandoId() === null || this.fecha !== this.fechaOriginal || this.hora !== this.horaOriginal;
      if (cambio) {
        if (this.fecha < this.hoy()) {
          this.error.set('La fecha programada no puede ser anterior a hoy');
          return;
        }
        if (this.fecha === this.hoy() && this.hora && this.hora < this.horaActual()) {
          this.error.set('La hora programada ya pasó. Elige una hora posterior');
          return;
        }
      }
    }
    const datos = {
      solicitud: { id: this.solicitudId },
      tecnico: { id: this.tecnicoId },
      fechaProgramada: this.fecha || null,
      horaProgramada: this.hora || null,
      tiempoEstimadoHoras: this.horas,
      resultadoInspeccion: this.resultado.trim() || null,
      estado: this.estado || null
    };
    const id = this.editandoId();
    const peticion = id === null ? this.servicio.guardar(datos) : this.servicio.actualizar(id, datos);

    peticion.subscribe({
      next: () => {
        this.mensaje.set(id === null
          ? 'Visita asignada correctamente.'
          : 'Visita actualizada correctamente.');
        this.cancelar();
        this.listar();
      },
      error: (err) => {
        this.error.set(
          err.error?.error ?? (          err.status === 0
            ? 'No se pudo conectar con el servidor'
            : err.status === 400
              ? 'La fecha u hora programada no puede estar en el pasado'
              : 'No se pudo guardar. Revisa los datos (puede que ya exista un registro igual).')
        );
      },
    });
  }

  eliminar(item: VisitaTecnica) {
    if (!confirm('¿Eliminar la visita? Quedará guardada en el historial.')) {
      return;
    }
    this.mensaje.set('');
    this.error.set('');
    this.servicio.eliminar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Visita eliminada. Quedó guardada en el historial.');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo eliminar. Intenta de nuevo.');
      },
    });
  }

  restaurar(item: VisitaTecnica) {
    this.mensaje.set('');
    this.error.set('');
    this.servicio.restaurar(item.id).subscribe({
      next: () => {
        this.mensaje.set('Visita restaurada correctamente');
        this.listar();
      },
      error: () => {
        this.error.set('No se pudo restaurar. Intenta de nuevo.');
      },
    });
  }

  // Se llama cada vez que cambia el campo: indica si lo escrito no es una fecha real
  revisarFecha(campo: HTMLInputElement) {
    this.fechaInvalida.set(campo.validity.badInput);
  }

  revisarHora(campo: HTMLInputElement) {
    this.horaInvalida.set(campo.validity.badInput);
  }

  // Fecha de hoy (hora local) en formato AAAA-MM-DD; también se usa como mínimo del calendario
  hoy(): string {
    const fecha = new Intl.DateTimeFormat('es-PE', {
      timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());
    const parte = (tipo: string) => fecha.find(p => p.type === tipo)?.value;
    return `${parte('year')}-${parte('month')}-${parte('day')}`;
  }

  private horaActual(): string {
    return new Intl.DateTimeFormat('es-PE', {
      timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).format(new Date());
  }

  private limpiar() {
    this.editandoId.set(null);
    this.solicitudId = null;
    this.tecnicoId = null;
    this.fecha = '';
    this.hora = '';
    this.fechaOriginal = '';
    this.fechaInvalida.set(false);
    this.horaInvalida.set(false);
    this.horaOriginal = '';
    this.horas = null;
    this.resultado = '';
    this.estado = 'PROGRAMADA';
  }
}
