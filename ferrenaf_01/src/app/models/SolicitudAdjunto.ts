import { Solicitud } from './Solicitud';

export interface SolicitudAdjunto {
  id: number;
  solicitud: Solicitud;
  urlArchivo: string;
  tipoArchivo?: string;
  eliminado?: boolean;
  fechaEliminacion?: string;
}
