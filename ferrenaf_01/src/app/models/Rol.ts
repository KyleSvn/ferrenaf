export interface Rol {
  id: number;
  nombre: string;
  estado: boolean;
  eliminado?: boolean;
  fechaEliminacion?: string;
}
