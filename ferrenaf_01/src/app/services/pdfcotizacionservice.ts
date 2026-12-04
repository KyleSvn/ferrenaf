import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Cotizacion } from '../models/Cotizacion';
import { Usuario } from '../models/Usuario';
import { Cotizacionservice } from './cotizacionservice';

// jsPDF se carga desde internet la primera vez que se genera un PDF (no hay que instalar nada)
const URL_JSPDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
let promesa: Promise<void> | null = null;

function cargarJsPdf(): Promise<void> {
  if (promesa) {
    return promesa;
  }
  promesa = new Promise<void>((resolver, rechazar) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((window as any).jspdf?.jsPDF) {
      resolver();
      return;
    }
    const script = document.createElement('script');
    script.src = URL_JSPDF;
    script.onload = () => resolver();
    script.onerror = () => {
      promesa = null;
      rechazar(new Error('No se pudo cargar la librería de PDF'));
    };
    document.head.appendChild(script);
  });
  return promesa;
}

@Injectable({
  providedIn: 'root',
})
export class Pdfcotizacionservice {
  private cotizaciones = inject(Cotizacionservice);

  // ---------- datos auxiliares (también los usa la pantalla) ----------
  numero(c: Cotizacion): string {
    return 'COT-' + String(c.id).padStart(4, '0');
  }

  nombreCliente(c: Cotizacion): string {
    return this.nombre(c.solicitud.cliente);
  }

  private nombre(u: Usuario): string {
    const personal = [u.nombres, u.apellidos].filter(Boolean).join(' ').trim();
    return personal || u.razonSocial || u.correo;
  }

  private fecha(iso?: string): string {
    return iso ? iso.substring(0, 10).split('-').reverse().join('/') : '-';
  }

  private soles(valor: number): string {
    return 'S/ ' + valor.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  private nombreArchivo(c: Cotizacion): string {
    return 'Cotizacion-' + this.numero(c) + '.pdf';
  }

  // ---------- acciones ----------
  async descargar(c: Cotizacion): Promise<void> {
    const doc = await this.crearDocumento(c);
    doc.save(this.nombreArchivo(c));
  }

  async urlVistaPrevia(c: Cotizacion): Promise<string> {
    const doc = await this.crearDocumento(c);
    return doc.output('bloburl') as string;
  }

  async crearArchivo(c: Cotizacion): Promise<File> {
    const doc = await this.crearDocumento(c);
    const blob = doc.output('blob') as Blob;
    return new File([blob], this.nombreArchivo(c), { type: 'application/pdf' });
  }

  // ---------- armado del documento ----------
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async crearDocumento(c: Cotizacion): Promise<any> {
    await cargarJsPdf();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { jsPDF } = (window as any).jspdf;

    const lineas = await firstValueFrom(this.cotizaciones.recursosParaPdf(c.id));

    const solicitud = c.solicitud;
    const cliente = solicitud.cliente;

    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const ANCHO = 210;
    const MARGEN = 15;
    const UTIL = ANCHO - 2 * MARGEN;
    let y = 0;

    const nuevaPaginaSiHaceFalta = (alto: number) => {
      if (y + alto > 275) {
        doc.addPage();
        y = 20;
      }
    };

    // Encabezado
    doc.setFillColor(27, 42, 65);
    doc.rect(0, 0, ANCHO, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('FERREÑAF', MARGEN, 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Cotización de servicio', MARGEN, 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('N.º ' + this.numero(c), ANCHO - MARGEN, 14, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    if (c.fechaGeneracion) doc.text('Fecha: ' + this.fecha(c.fechaGeneracion), ANCHO - MARGEN, 21, { align: 'right' });
    y = 42;

    const seccion = (titulo: string) => {
      nuevaPaginaSiHaceFalta(16);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(27, 42, 65);
      doc.text(titulo, MARGEN, y);
      doc.setDrawColor(214, 40, 57);
      doc.setLineWidth(0.6);
      doc.line(MARGEN, y + 1.8, MARGEN + 22, y + 1.8);
      y += 8;
    };

    const fila = (etiqueta: string, valor: string) => {
      if (!valor?.trim()) return;
      const texto = doc.splitTextToSize(valor.trim(), UTIL - 45);
      nuevaPaginaSiHaceFalta(5.5 * texto.length);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(90, 90, 90);
      doc.text(etiqueta, MARGEN, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(25, 25, 25);
      doc.text(texto, MARGEN + 45, y);
      y += 5.5 * texto.length;
    };

    // Datos del cliente
    seccion('Datos del cliente');
    fila('Cliente', this.nombre(cliente));
    fila('Documento', [cliente.tipoDocumento, cliente.numeroDocumento].filter(Boolean).join(' '));
    fila('Teléfono de contacto', solicitud.telefonoContacto?.trim() || cliente.telefono || '');
    fila('Correo', cliente.correo);
    y += 5;

    // Servicio
    const descripcion = solicitud.descripcionServicio?.trim();
    const direccion = solicitud.direccionServicio?.trim();
    if (descripcion || direccion) {
      seccion('Servicio solicitado');
      fila('Descripción', descripcion ?? '');
      fila('Dirección', direccion ?? '');
      y += 5;
    }

    // Recursos (solo cantidades: el detalle de costos internos no se muestra al cliente)
    if (lineas.length > 0) {
      seccion('Recursos considerados');
      const anchos = [110, 35, 35];
      const dibujar = (celdas: string[], cabecera: boolean) => {
        nuevaPaginaSiHaceFalta(7);
        if (cabecera) {
          doc.setFillColor(27, 42, 65);
          doc.rect(MARGEN, y, UTIL, 7, 'F');
          doc.setTextColor(255, 255, 255);
          doc.setFont('helvetica', 'bold');
        } else {
          doc.setDrawColor(200, 200, 200);
          doc.setLineWidth(0.2);
          doc.line(MARGEN, y + 7, MARGEN + UTIL, y + 7);
          doc.setTextColor(30, 30, 30);
          doc.setFont('helvetica', 'normal');
        }
        doc.setFontSize(10);
        let x = MARGEN;
        celdas.forEach((texto, i) => {
          const corto = doc.splitTextToSize(texto, anchos[i] - 4)[0] ?? '';
          if (i === 2) {
            doc.text(corto, x + anchos[i] - 2, y + 5, { align: 'right' });
          } else {
            doc.text(corto, x + 2, y + 5);
          }
          x += anchos[i];
        });
        y += 7;
      };
      dibujar(['Recurso', 'Unidad', 'Cantidad'], true);
      lineas.forEach((l) => dibujar([l.nombre, l.unidadMedida ?? '-', String(l.cantidad)], false));
      y += 8;
    }

    // Resumen económico
    const subtotal = (c.costoBaseTotal ?? 0) + (c.montoMargen ?? 0);
    const igv = c.montoIgv ?? 0;
    const total = c.precioFinal ?? subtotal + igv;

    seccion('Resumen económico');
    const linea = (etiqueta: string, valor: string, resaltar: boolean) => {
      nuevaPaginaSiHaceFalta(10);
      if (resaltar) {
        doc.setDrawColor(27, 42, 65);
        doc.setLineWidth(0.4);
        doc.line(ANCHO - MARGEN - 80, y - 5, ANCHO - MARGEN, y - 5);
      }
      doc.setFont('helvetica', resaltar ? 'bold' : 'normal');
      doc.setFontSize(resaltar ? 13 : 11);
      doc.setTextColor(resaltar ? 214 : 30, resaltar ? 40 : 30, resaltar ? 57 : 30);
      doc.text(etiqueta, ANCHO - MARGEN - 80, y);
      doc.text(valor, ANCHO - MARGEN, y, { align: 'right' });
      y += resaltar ? 9 : 7;
    };
    linea('Subtotal', this.soles(subtotal), false);
    linea('IGV (' + (c.porcentajeIgv ?? 18) + ' %)', this.soles(igv), false);
    y += 2;
    linea('TOTAL', this.soles(total), true);
    y += 4;

    if (c.estado) {
      seccion('Estado de la cotización');
      const nombresEstado: Record<string, string> = {
        PENDIENTE: 'Pendiente de aprobación',
        APROBADA: 'Aprobada',
        RECHAZADA: 'Rechazada',
      };
      fila('Estado', nombresEstado[c.estado] ?? c.estado);
    }
    if (c.clienteAprobador && c.fechaAprobacion) {
      fila('Aprobada por', this.nombre(c.clienteAprobador));
      fila('Fecha de aprobación', this.fecha(c.fechaAprobacion));
    } else if (c.adminAprobador && c.estado === 'APROBADA') {
      fila('Aprobación histórica', this.nombre(c.adminAprobador));
    }

    // Pie de página en todas las hojas
    const paginas = doc.getNumberOfPages();
    for (let i = 1; i <= paginas; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(130, 130, 130);
      doc.text('Documento generado por el sistema Ferreñaf. Montos expresados en soles (S/).', MARGEN, 288);
      doc.text('Página ' + i + ' de ' + paginas, ANCHO - MARGEN, 288, { align: 'right' });
    }
    return doc;
  }
}
