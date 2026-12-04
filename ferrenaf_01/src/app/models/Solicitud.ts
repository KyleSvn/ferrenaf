import { Usuario } from './Usuario';

export interface Solicitud {
  id: number;
  cliente: Usuario;
  fechaRegistro?: string;
  fechaPagoPrueba?: string | null;
  descripcionServicio?: string;
  direccionServicio?: string;
  estado?: string;
  observacionesArea?: string;
  telefonoContacto?: string;
  latitud?: number;
  longitud?: number;
  eliminado?: boolean;
  fechaEliminacion?: string;
}
