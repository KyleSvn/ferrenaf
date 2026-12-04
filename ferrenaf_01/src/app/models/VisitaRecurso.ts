import { VisitaTecnica } from './VisitaTecnica';
import { Recurso } from './Recurso';

export interface VisitaRecurso {
  id: number;
  visita: VisitaTecnica;
  recurso: Recurso;
  cantidad: number;
  costoUnitarioAplicado?: number;
  eliminado?: boolean;
  fechaEliminacion?: string;
}
