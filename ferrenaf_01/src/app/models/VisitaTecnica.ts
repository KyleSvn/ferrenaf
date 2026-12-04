import { Solicitud } from './Solicitud';
import { Usuario } from './Usuario';

export interface VisitaTecnica {
  id: number;
  solicitud: Solicitud;
  tecnico: Usuario;
  fechaProgramada?: string;
  horaProgramada?: string;
  resultadoInspeccion?: string;
  tiempoEstimadoHoras?: number;
  estado?: string;
  eliminado?: boolean;
  fechaEliminacion?: string;
}
