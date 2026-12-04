export interface Sesion {
  id: number;
  nombre: string;
  correo: string;
  telefono?: string | null;
  rol: string;
}
