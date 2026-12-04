import { VisitaTecnica } from './VisitaTecnica';
import { Solicitud } from './Solicitud';
import { Usuario } from './Usuario';

export interface PagoPrueba {
  monto: number;
  moneda: 'PEN';
  proveedor: 'SIMULADOR' | 'MERCADO_PAGO' | 'MERCADO_PAGO_API';
  estado: 'PENDIENTE' | 'RECHAZADO' | 'PAGADO';
  fechaConfirmacion?: string | null;
}

export interface IntentoPagoPrueba {
  pago: PagoPrueba;
  clavePublica?: string | null;
  correoPrueba?: string | null;
}

export interface Cotizacion {
  pagoPrueba?: PagoPrueba | null;
  id: number;
  solicitud: Solicitud;
  visita?: VisitaTecnica | null;
  clienteAprobador?: Usuario | null;
  fechaAprobacion?: string | null;
  adminAprobador?: Usuario | null;
  fechaGeneracion?: string;
  costoBaseTotal?: number;
  porcentajeMargen?: number;
  montoMargen?: number;
  porcentajeIgv?: number;
  montoIgv?: number;
  precioFinal?: number;
  estado?: string;
  urlPdfGenerado?: string;
  eliminado?: boolean;
  fechaEliminacion?: string;
}
