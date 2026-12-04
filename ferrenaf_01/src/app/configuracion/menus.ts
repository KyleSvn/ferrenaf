export interface ItemMenu {
  path: string;
  label: string;
}


export const MENUS: Record<string, ItemMenu[]> = {
  ADMIN: [
    { path: 'roles', label: 'Roles' },
    { path: 'usuarios', label: 'Usuarios' },
    { path: 'categorias-recurso', label: 'Categorías de recurso' },
    { path: 'recursos', label: 'Recursos' },
    { path: 'visitas-recursos', label: 'Recursos por visita' },
    { path: 'solicitudes', label: 'Solicitudes' },
    { path: 'cotizaciones', label: 'Cotizaciones' },
    { path: 'visitas-tecnicas', label: 'Visitas técnicas' },
    { path: 'visitas-evidencias', label: 'Evidencias de visita' },
    { path: 'pdf-cotizaciones', label: 'PDF de cotizaciones' },
  ],
  TECNICO: [
    { path: 'visitas-tecnicas', label: 'Visitas técnicas' },
    { path: 'visitas-recursos', label: 'Recursos por visita' },
    { path: 'visitas-evidencias', label: 'Evidencias de visita' },
    { path: 'recursos', label: 'Recursos' },
  ],
  CLIENTE: [
    { path: 'solicitudes', label: 'Solicitudes' },
    { path: 'pdf-cotizaciones', label: 'PDF de cotizaciones' },
  ],
};

export const TITULOS: Record<string, string> = {
  ADMIN: 'Administrador',
  TECNICO: 'Técnico',
  CLIENTE: 'Cliente',
};
