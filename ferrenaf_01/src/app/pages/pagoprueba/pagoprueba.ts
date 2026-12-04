import { AfterViewInit, Component, ElementRef, inject, OnDestroy, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { IntentoPagoPrueba } from '../../models/Cotizacion';
import { Cotizacionservice } from '../../services/cotizacionservice';

interface DatosBrick {
  token: string;
  payment_method_id: string;
  installments: number;
}

type ControlBrick = { unmount(): void };

interface MercadoPagoSdk {
  bricks(): {
    create(nombre: 'cardPayment', contenedor: string, opciones: {
      initialization: { amount: number; payer: { email: string } };
      callbacks: {
        onReady(): void;
        onError(): void;
        onSubmit(datos: DatosBrick, medio: { paymentTypeId: string }): Promise<void>;
      };
    }): Promise<ControlBrick>;
  };
}

type ConstructorMercadoPago = new (clave: string, opciones: { locale: string }) => MercadoPagoSdk;
let sdk: Promise<ConstructorMercadoPago> | undefined;

function cargarSdk(): Promise<ConstructorMercadoPago> {
  if (sdk) return sdk;
  sdk = new Promise<ConstructorMercadoPago>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://sdk.mercadopago.com/js/v2';
    script.async = true;
    script.onload = () => {
      const MercadoPago = (window as Window & { MercadoPago?: ConstructorMercadoPago }).MercadoPago;
      if (MercadoPago) resolve(MercadoPago);
      else reject(new Error('El formulario de Mercado Pago no está disponible.'));
    };
    script.onerror = () => reject(new Error('No se pudo cargar el formulario de Mercado Pago.'));
    document.head.appendChild(script);
  }).catch(error => {
    sdk = undefined;
    throw error;
  });
  return sdk;
}

@Component({
  selector: 'app-pagoprueba',
  imports: [RouterLink, FormsModule],
  templateUrl: './pagoprueba.html',
  styleUrl: './pagoprueba.css',
})
export class Pagoprueba implements AfterViewInit, OnDestroy {
  private cotizaciones = inject(Cotizacionservice);
  readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  readonly contenedor = viewChild.required<ElementRef<HTMLElement>>('contenedor');
  readonly intento = signal<IntentoPagoPrueba | null>(null);
  readonly cargando = signal(true);
  readonly enviando = signal(false);
  readonly error = signal('');
  readonly estadoCorreo = signal('');
  readonly enviandoCorreo = signal(false);
  deseaComprobante = false;
  correoComprobante = '';
  private control?: ControlBrick;
  private destruido = false;

  ngAfterViewInit(): void {
    void this.abrir();
  }

  ngOnDestroy(): void {
    this.destruido = true;
    this.desmontar();
  }

  async abrir(): Promise<void> {
    if (this.enviando()) return;
    this.desmontar();
    this.error.set('');
    this.cargando.set(true);
    try {
      if (!Number.isSafeInteger(this.id) || this.id < 1) throw new Error('Cotización inválida.');
      const intento = await firstValueFrom(this.cotizaciones.iniciarPagoPrueba(this.id));
      if (this.destruido) return;
      this.intento.set(intento);

      if (intento.pago.estado !== 'PAGADO' && intento.clavePublica && intento.correoPrueba) {
        const MercadoPago = await cargarSdk();
        if (this.destruido) return;
        const control = await new MercadoPago(intento.clavePublica, { locale: 'es-PE' }).bricks()
          .create('cardPayment', this.contenedor().nativeElement.id, {
            initialization: { amount: intento.pago.monto, payer: { email: intento.correoPrueba } },
            callbacks: {
              onReady: () => this.cargando.set(false),
              onError: () => this.error.set('Mercado Pago no pudo mostrar el formulario de pago.'),
              onSubmit: (datos, medio) => this.procesar(datos, medio.paymentTypeId),
            },
          });
        if (this.destruido) control.unmount();
        else if (this.intento()?.pago.estado === 'PENDIENTE') this.control = control;
        else control.unmount();
      }
    } catch (error) {
      this.mostrarError(error, 'No se pudo abrir el formulario de pago.');
    } finally {
      this.cargando.set(false);
    }
  }

  async simular(resultado: 'PAGADO' | 'RECHAZADO'): Promise<void> {
    await this.actualizar(() => firstValueFrom(this.cotizaciones.simularPagoPrueba(this.id, resultado)));
  }

  async verificar(): Promise<void> {
    await this.actualizar(() => firstValueFrom(this.cotizaciones.verificarPagoPrueba(this.id)));
  }

  async enviarComprobante(): Promise<void> {
    if (this.enviandoCorreo() || this.intento()?.pago.estado !== 'PAGADO') return;
    const correo = this.correoComprobante.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo) || correo.length > 254) {
      this.estadoCorreo.set('Ingresa un correo electrónico válido.');
      return;
    }
    this.enviandoCorreo.set(true);
    this.estadoCorreo.set('');
    try {
      await firstValueFrom(this.cotizaciones.enviarComprobante(this.id, correo));
      this.estadoCorreo.set('El servicio de correo aceptó el comprobante. Revisa tu bandeja.');
    } catch (error) {
      const respuesta = error as { error?: { error?: string; message?: string } };
      this.estadoCorreo.set(respuesta.error?.error ?? respuesta.error?.message ?? 'No se pudo enviar el comprobante.');
    } finally {
      this.enviandoCorreo.set(false);
    }
  }

  private async procesar(datos: DatosBrick, tipo: string): Promise<void> {
    const exito = await this.actualizar(() => firstValueFrom(this.cotizaciones.procesarPagoPrueba(this.id, {
      token: datos.token, metodo: datos.payment_method_id, tipo, cuotas: datos.installments,
    })));
    if (!exito) throw new Error('Mercado Pago no confirmó el intento.');
  }

  private async actualizar(operacion: () => Promise<IntentoPagoPrueba>): Promise<boolean> {
    if (this.enviando() || this.cargando() || this.intento()?.pago.estado === 'PAGADO') return false;
    this.enviando.set(true);
    this.error.set('');
    try {
      const intento = await operacion();
      if (this.destruido) return false;
      this.intento.set(intento);
      if (intento.pago.estado !== 'PENDIENTE') queueMicrotask(() => this.desmontar());
      if (intento.pago.estado === 'PAGADO' && this.deseaComprobante) await this.enviarComprobante();
      return true;
    } catch (error) {
      this.mostrarError(error, 'No se pudo actualizar el pago. Consulta su estado antes de reintentar.');
      return false;
    } finally {
      this.enviando.set(false);
    }
  }

  private desmontar(): void {
    this.control?.unmount();
    this.control = undefined;
  }

  private mostrarError(error: unknown, mensaje: string): void {
    const respuesta = error as { error?: { error?: string; message?: string } };
    this.error.set(respuesta.error?.error ?? respuesta.error?.message ?? mensaje);
  }
}
