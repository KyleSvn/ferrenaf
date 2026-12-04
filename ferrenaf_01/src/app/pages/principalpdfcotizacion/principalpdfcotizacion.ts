import { actualizarListado } from '../../services/actualizar-listado';
import { Component, DestroyRef, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Cotizacionservice } from '../../services/cotizacionservice';
import { Pdfcotizacionservice } from '../../services/pdfcotizacionservice';
import { Archivoservice } from '../../services/archivoservice';
import { Authservice } from '../../services/authservice';
import { Cotizacion } from '../../models/Cotizacion';

@Component({
  selector: 'app-principalpdfcotizacion',
  imports: [RouterLink],
  templateUrl: './principalpdfcotizacion.html',
  styleUrl: './principalpdfcotizacion.css',
})
export class Principalpdfcotizacion implements OnInit {
  private servicio = inject(Cotizacionservice);
  private pdf = inject(Pdfcotizacionservice);
  private archivos = inject(Archivoservice);
  private auth = inject(Authservice);
  private todos: Cotizacion[] = [];
  private refresco = actualizarListado<Cotizacion[]>();
  private filtro = '';
  private sesionId = this.auth.getSesion()?.id ?? 0;

  public rol = this.auth.getRol() ?? '';
  // Solo el administrador guarda copias en el sistema; el cliente solo ve y descarga
  public puedeGuardar = this.rol === 'ADMIN';
  public listado = signal<Cotizacion[]>([]);
  public ocupadoId = signal<number | null>(null);
  public mensaje = signal('');
  public error = signal('');
  readonly avisoAprobacion = signal('');
  readonly cotizacionPorAprobar = signal<Cotizacion | null>(null);
  private dialogoAprobacion = viewChild.required<ElementRef<HTMLDialogElement>>('dialogoAprobacion');
  private destroyRef = inject(DestroyRef);
  private temporizadorAviso?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => clearTimeout(this.temporizadorAviso));
    this.refresco.conectar(
      () => this.servicio.listar(),
      data => {
        this.todos = data.filter(item => this.visible(item));
        this.buscar(this.filtro);
      },
      () => this.rol === 'ADMIN',
    );
    this.listar();
  }

  private visible(item: Cotizacion): boolean {
    return this.rol !== 'CLIENTE' || (item.solicitud.cliente.id === this.sesionId
      && (item.estado === 'PENDIENTE' || item.estado === 'APROBADA'));
  }

  listar() {
    this.refresco.solicitar();
  }

  numero(item: Cotizacion): string {
    return this.pdf.numero(item);
  }

  cliente(item: Cotizacion): string {
    return this.pdf.nombreCliente(item);
  }

  enlace(url: string): string {
    return this.archivos.urlCompleta(url);
  }

  buscar(texto: string) {
    this.filtro = texto;
    const t = texto.trim().toLowerCase();
    if (t === '') {
      this.listado.set(this.todos);
      return;
    }
    this.listado.set(
      this.todos.filter((item) => [this.numero(item), this.cliente(item), item.estado ?? ''].join(' ').toLowerCase().includes(t))
    );
  }

  // Abre el PDF en una pestaña nueva para revisarlo antes de descargarlo
  async vistaPrevia(item: Cotizacion) {
    this.mensaje.set('');
    this.error.set('');
    this.ocupadoId.set(item.id);
    const ventana = window.open('', '_blank');
    ventana?.document.write('<p style="font-family: sans-serif">Generando PDF...</p>');
    try {
      const url = await this.pdf.urlVistaPrevia(item);
      if (ventana) {
        ventana.location.href = url;
      } else {
        window.open(url, '_blank');
      }
    } catch {
      ventana?.close();
      this.error.set('No se pudo generar el PDF. Revisa tu conexión a internet e intenta de nuevo.');
    } finally {
      this.ocupadoId.set(null);
    }
  }

  async descargar(item: Cotizacion) {
    this.mensaje.set('');
    this.error.set('');
    this.ocupadoId.set(item.id);
    try {
      await this.pdf.descargar(item);
      this.mensaje.set('PDF de la cotización ' + this.numero(item) + ' descargado');
    } catch {
      this.error.set('No se pudo generar el PDF. Revisa tu conexión a internet e intenta de nuevo.');
    } finally {
      this.ocupadoId.set(null);
    }
  }


  solicitarAprobacion(item: Cotizacion): void {
    if (item.precioFinal == null || this.ocupadoId() !== null) return;
    this.cotizacionPorAprobar.set(item);
    this.dialogoAprobacion().nativeElement.showModal();
  }

  async aprobar(): Promise<void> {
    const item = this.cotizacionPorAprobar();
    if (!item || item.precioFinal == null || this.ocupadoId() !== null) return;
    this.dialogoAprobacion().nativeElement.close();

    this.mensaje.set('');
    this.error.set('');
    this.ocupadoId.set(item.id);
    try {
      await firstValueFrom(this.servicio.aprobar(item.id, item.precioFinal));
      this.avisoAprobacion.set('Cotización aprobada. Ya puedes iniciar el pago.');
      clearTimeout(this.temporizadorAviso);
      this.temporizadorAviso = setTimeout(() => this.avisoAprobacion.set(''), 6000);
      this.listar();
    } catch (error) {
      const respuesta = error as { error?: { error?: string } };
      this.error.set(respuesta.error?.error ?? 'No se pudo aprobar la cotización. Intenta de nuevo.');
      this.listar();
    } finally {
      this.ocupadoId.set(null);
    }
  }

  // Guarda el PDF en el sistema (carpeta uploads) y registra su enlace en la cotización
  async guardarCopia(item: Cotizacion) {
    this.mensaje.set('');
    this.error.set('');
    this.ocupadoId.set(item.id);
    try {
      const archivo = await this.pdf.crearArchivo(item);
      const subido = await firstValueFrom(this.archivos.subir(archivo));
      await firstValueFrom(this.servicio.guardarCopiaPdf(item.id, subido.url));
      this.mensaje.set('PDF de la cotización ' + this.numero(item) + ' guardado en el sistema');
      this.listar();
    } catch {
      this.error.set('No se pudo guardar el PDF. Intenta de nuevo.');
    } finally {
      this.ocupadoId.set(null);
    }
  }
}
