import { Rol } from './Rol';

export interface Usuario {
  id: number;
  rol: Rol;
  correo: string;
  passwordHash?: string;
  telefono?: string;
  tipoDocumento?: string;
  numeroDocumento?: string;
  nombres?: string;
  apellidos?: string;
  razonSocial?: string;
  estado: boolean;
  eliminado?: boolean;
  fechaEliminacion?: string;
}
