import { AfterViewInit, Component, ElementRef, OnDestroy, model, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { cargarLeaflet, consultarNominatim, mapaDisponible } from '../../services/mapaservice';

// Leaflet se carga en tiempo de ejecución, por eso se declara sin tipos
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const L: any;

const LIMA = { lat: -12.0464, lng: -77.0428 };

@Component({
  selector: 'app-mapa-direccion',
  imports: [FormsModule],
  templateUrl: './mapa-direccion.html',
  styleUrl: './mapa-direccion.css',
})
export class MapaDireccion implements AfterViewInit, OnDestroy {
  // Valores que comparte con el formulario que lo usa: [(direccion)], [(latitud)], [(longitud)]
  public direccion = model<string>('');
  public latitud = model<number | null>(null);
  public longitud = model<number | null>(null);

  private contenedor = viewChild.required<ElementRef<HTMLDivElement>>('mapa');

  public mapaVisible = signal(true);
  public listo = signal(false);
  public buscando = signal(false);
  public mensaje = signal('');

  /* eslint-disable @typescript-eslint/no-explicit-any */
  private mapa: any = null;
  private marcador: any = null;
  /* eslint-enable @typescript-eslint/no-explicit-any */

  async ngAfterViewInit() {
    try {
      await cargarLeaflet();

      const lat = this.latitud();
      const lng = this.longitud();
      const tieneUbicacion = lat !== null && lng !== null;
      const centro = tieneUbicacion ? [lat, lng] : [LIMA.lat, LIMA.lng];

      this.mapa = L.map(this.contenedor().nativeElement).setView(centro, tieneUbicacion ? 17 : 12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(this.mapa);

      if (tieneUbicacion) {
        this.crearMarcador(lat, lng);
      }

      // Clic en el mapa: fija el punto y busca su dirección
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.mapa.on('click', (evento: any) => this.fijar(evento.latlng.lat, evento.latlng.lng, true));

      setTimeout(() => this.mapa?.invalidateSize(), 0);
      this.listo.set(true);
      mapaDisponible.set(true);
    } catch {
      this.mapaVisible.set(false);
      this.mensaje.set('No se pudo cargar el mapa. Revisa tu conexión a internet. Puedes escribir la dirección a mano.');
    }
  }

  ngOnDestroy() {
    this.mapa?.remove();
    this.mapa = null;
    mapaDisponible.set(false);
  }

  // Busca en el mapa la dirección escrita (solo al pulsar el botón; no hay autocompletado)
  async buscar() {
    const texto = this.direccion().trim();
    if (!this.mapa || !texto) {
      return;
    }
    this.buscando.set(true);
    this.mensaje.set('');
    try {
      const resultados = await consultarNominatim('search', { q: texto, countrycodes: 'pe', limit: '1' });
      if (!resultados || resultados.length === 0) {
        this.mensaje.set('No se encontró esa dirección. Agrega el distrito (ej.: "Av. Arequipa 1234, Lince") o haz clic en el mapa.');
      } else {
        this.fijar(parseFloat(resultados[0].lat), parseFloat(resultados[0].lon), false);
        this.mapa.setZoom(17);
      }
    } catch {
      this.mensaje.set('No se pudo buscar la dirección. Haz clic en el mapa para fijar el punto.');
    } finally {
      this.buscando.set(false);
    }
  }

  usarMiUbicacion() {
    if (!this.mapa || !navigator.geolocation) {
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        this.fijar(posicion.coords.latitude, posicion.coords.longitude, true);
        this.mapa.setZoom(17);
      },
      () => this.mensaje.set('No se pudo obtener tu ubicación. Revisa el permiso del navegador.')
    );
  }

  private crearMarcador(lat: number, lng: number) {
    this.marcador = L.marker([lat, lng], { draggable: true }).addTo(this.mapa);
    // Arrastrar el marcador: ajusta el punto y actualiza la dirección
    this.marcador.on('dragend', () => {
      const punto = this.marcador.getLatLng();
      this.fijar(punto.lat, punto.lng, true);
    });
  }

  private fijar(lat: number, lng: number, consultarDireccion: boolean) {
    this.mensaje.set('');
    this.latitud.set(Number(lat.toFixed(7)));
    this.longitud.set(Number(lng.toFixed(7)));
    if (this.marcador) {
      this.marcador.setLatLng([lat, lng]);
    } else {
      this.crearMarcador(lat, lng);
    }
    this.mapa.panTo([lat, lng]);

    if (consultarDireccion) {
      this.direccionDe(lat, lng);
    }
  }

  // Pide la dirección de un punto del mapa y la escribe en el campo
  private async direccionDe(lat: number, lng: number) {
    try {
      const datos = await consultarNominatim('reverse', {
        lat: lat.toFixed(6),
        lon: lng.toFixed(6),
        zoom: '18',
        addressdetails: '1',
      });
      const a = datos?.address ?? {};
      const calle = [a.road, a.house_number].filter(Boolean).join(' ');
      const zona = a.suburb ?? a.neighbourhood ?? a.city_district ?? a.quarter;
      const ciudad = a.city ?? a.town ?? a.village ?? a.county;
      const partes = [calle, zona, ciudad].filter(Boolean);
      const texto = partes.length > 0 ? partes.join(', ') : datos?.display_name;
      if (texto) {
        this.direccion.set(texto);
      }
    } catch {
      this.mensaje.set('No se pudo obtener la dirección de ese punto. Escríbela a mano.');
    }
  }
}
