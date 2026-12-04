import { signal } from '@angular/core';

// Es true cuando el mapa se cargó bien en pantalla; el formulario lo usa para exigir la ubicación
export const mapaDisponible = signal(false);

export function mapaActivo(): boolean {
  return mapaDisponible();
}

const VERSION_LEAFLET = '1.9.4';
let promesa: Promise<void> | null = null;

// Carga Leaflet (el mapa) una sola vez, sin instalar nada
export function cargarLeaflet(): Promise<void> {
  if (promesa) {
    return promesa;
  }
  promesa = new Promise<void>((resolver, rechazar) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((window as any).L?.map) {
      resolver();
      return;
    }
    const base = `https://unpkg.com/leaflet@${VERSION_LEAFLET}/dist/`;
    let pendientes = 2;
    const terminado = () => {
      pendientes--;
      if (pendientes === 0) {
        resolver();
      }
    };
    const fallo = () => {
      promesa = null;
      rechazar(new Error('No se pudo cargar el mapa'));
    };

    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = base + 'leaflet.css';
    css.onload = terminado;
    css.onerror = fallo;
    document.head.appendChild(css);

    const script = document.createElement('script');
    script.src = base + 'leaflet.js';
    script.onload = terminado;
    script.onerror = fallo;
    document.head.appendChild(script);
  });
  return promesa;
}

// ---- Búsqueda de direcciones con Nominatim (OpenStreetMap) ----
// Política de uso: https://operations.osmfoundation.org/policies/nominatim/
// - Máximo 1 consulta por segundo (aquí se espera 1,1 s entre consultas)
// - Se guardan los resultados repetidos para no volver a preguntar
// - Solo se consulta cuando el usuario pulsa un botón o marca un punto (sin autocompletado)
let ultimoTurno = 0;
const cache = new Map<string, unknown>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function consultarNominatim(ruta: string, parametros: Record<string, string>): Promise<any> {
  const url = new URL('https://nominatim.openstreetmap.org/' + ruta);
  const todos: Record<string, string> = { format: 'jsonv2', 'accept-language': 'es', ...parametros };
  Object.entries(todos).forEach(([clave, valor]) => url.searchParams.set(clave, valor));
  const llave = url.toString();

  if (cache.has(llave)) {
    return cache.get(llave);
  }

  const ahora = Date.now();
  const turno = Math.max(ahora, ultimoTurno + 1100);
  ultimoTurno = turno;
  if (turno > ahora) {
    await new Promise((resolver) => setTimeout(resolver, turno - ahora));
  }

  const respuesta = await fetch(llave);
  if (!respuesta.ok) {
    throw new Error('Nominatim respondió ' + respuesta.status);
  }
  const datos = await respuesta.json();
  cache.set(llave, datos);
  return datos;
}
