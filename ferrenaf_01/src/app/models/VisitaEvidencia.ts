import { VisitaTecnica } from './VisitaTecnica';

export interface VisitaEvidencia {
  id: number;
  visita: VisitaTecnica;
  urlFoto: string;
  eliminado?: boolean;
  fechaEliminacion?: string;
}
