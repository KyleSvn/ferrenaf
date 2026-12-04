export interface CategoriaRecurso {
  id: number;
  nombre: string;
  estado: boolean;
  eliminado?: boolean;
  fechaEliminacion?: string;
}
