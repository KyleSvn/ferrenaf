import { CategoriaRecurso } from './CategoriaRecurso';

export interface Recurso {
  id: number;
  categoria: CategoriaRecurso;
  nombre: string;
  unidadMedida?: string;
  costoUnitarioRef?: number;
  estado: boolean;
  eliminado?: boolean;
  fechaEliminacion?: string;
}
