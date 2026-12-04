package pe.edu.upn.sowad.ferrenaf.services;

import java.net.InetAddress;
import java.net.UnknownHostException;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import pe.edu.upn.sowad.ferrenaf.config.AccesoWeb;
import pe.edu.upn.sowad.ferrenaf.models.CotizacionModel;
import pe.edu.upn.sowad.ferrenaf.models.PagoCotizacionModel;
import pe.edu.upn.sowad.ferrenaf.models.PagoCotizacionModel.Estado;
import pe.edu.upn.sowad.ferrenaf.models.PagoCotizacionModel.Proveedor;
import pe.edu.upn.sowad.ferrenaf.models.SolicitudModel;
import pe.edu.upn.sowad.ferrenaf.repositories.IPagoCotizacionRepository;

@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
public class PagoPruebaService {
    private final AccesoRegistros acceso;
    private final IPagoCotizacionRepository pagos;
    private final MercadoPagoPrueba mercadoPago;
    private final HttpServletRequest request;

    public PagoPruebaService(AccesoRegistros acceso, IPagoCotizacionRepository pagos,
            MercadoPagoPrueba mercadoPago, HttpServletRequest request) {
        this.acceso = acceso;
        this.pagos = pagos;
        this.mercadoPago = mercadoPago;
        this.request = request;
    }

    public Intento iniciar(Long id) {
        var cotizacion = bloquearTitular(id);
        exigirLocal();
        Proveedor disponible = mercadoPago.disponible() ? Proveedor.MERCADO_PAGO_API : Proveedor.SIMULADOR;
        var pago = pagos.findById(id).orElseGet(() -> {
            comprobarActivo(cotizacion);
            return pagos.save(new PagoCotizacionModel(cotizacion, disponible));
        });
        if (pago.pagado()) return intento(pago);

        comprobarActivo(cotizacion);
        // Una orden API existente debe consultarse con el mismo proveedor.
        if (pago.proveedor() != Proveedor.MERCADO_PAGO_API) pago.usarProveedor(disponible);
        if (pago.proveedor() == Proveedor.MERCADO_PAGO_API) {
            if (pago.ordenMercadoPago() != null) {
                confirmarEstado(pago, mercadoPago.verificar(pago));
            }
            if (pago.ordenMercadoPago() == null || pago.rechazada()) {
                pago.registrarOrdenMercadoPago(mercadoPago.crearOrden(pago));
            }
        }
        return intento(pago);
    }

    public Intento procesar(Long id, MercadoPagoPrueba.Tarjeta tarjeta) {
        exigirLocal();
        var pago = ordenDelTitular(id);
        if (!pago.pagado() && !pago.rechazada()) confirmarEstado(pago, mercadoPago.procesar(pago, tarjeta));
        return intento(pago);
    }

    public Intento simular(Long id, Estado resultado) {
        exigirLocal();
        var cotizacion = bloquearTitular(id);
        var pago = buscar(id);
        if (pago.proveedor() != Proveedor.SIMULADOR || resultado == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La operación solo está disponible en la demo local.");
        }
        if (!pago.pagado()) {
            comprobarActivo(cotizacion);
            pago.actualizar(resultado, null);
        }
        return intento(pago);
    }

    public Intento verificar(Long id) {
        exigirLocal();
        var pago = ordenDelTitular(id);
        if (!pago.pagado()) confirmarEstado(pago, mercadoPago.verificar(pago));
        return intento(pago);
    }

    private PagoCotizacionModel ordenDelTitular(Long id) {
        var cotizacion = bloquearTitular(id);
        var pago = buscar(id);
        if (pago.ordenMercadoPago() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Abre el formulario de pago primero.");
        }
        if (!pago.pagado()) comprobarActivo(cotizacion);
        return pago;
    }

    private static void confirmarEstado(PagoCotizacionModel pago, Estado estado) {
        pago.actualizar(estado, pago.ordenMercadoPago());
    }

    public PagoCotizacionModel.Resumen comprobante(Long id) {
        exigirLocal();
        bloquearTitular(id);
        var pago = buscar(id);
        if (!pago.pagado()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El comprobante se habilita cuando el pago está confirmado.");
        }
        return pago.resumen();
    }

    @Transactional(readOnly = true)
    public boolean estaPagada(Long id) {
        return pagos.findById(id).filter(PagoCotizacionModel::pagado).isPresent();
    }

    private CotizacionModel bloquearTitular(Long id) {
        if (!acceso.actor().cliente()) throw AccesoWeb.prohibido();
        Long solicitud = acceso.solicitudDeCotizacion(id);
        acceso.exigir(SolicitudModel.class, solicitud, true);
        var cotizacion = acceso.exigir(CotizacionModel.class, id, true);
        if (!"APROBADA".equals(cotizacion.getEstado()) || cotizacion.getClienteAprobador() == null
                || !acceso.actor().id().equals(cotizacion.getClienteAprobador().getId())
                || cotizacion.getFechaAprobacion() == null || Boolean.TRUE.equals(cotizacion.getEliminado())
                || cotizacion.getPrecioFinal() == null || cotizacion.getPrecioFinal().signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Se necesita una cotización aprobada por su titular y con importe mayor a cero.");
        }
        return cotizacion;
    }

    private static void comprobarActivo(CotizacionModel cotizacion) {
        var solicitud = cotizacion.getSolicitud();
        if (!"EN_PROCESO".equals(solicitud.getEstado()) || Boolean.TRUE.equals(solicitud.getEliminado())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La solicitud debe estar en proceso para registrar un pago.");
        }
    }

    private PagoCotizacionModel buscar(Long id) {
        return pagos.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Primero inicia el pago."));
    }

    private void exigirLocal() {
        try {
            if (InetAddress.getByName(request.getRemoteAddr()).isLoopbackAddress()) return;
        } catch (UnknownHostException e) {
            // La simulación solo admite la conexión local.
        }
        throw AccesoWeb.prohibido();
    }

    private Intento intento(PagoCotizacionModel pago) {
        boolean formularioActivo = !pago.pagado() && pago.proveedor() == Proveedor.MERCADO_PAGO_API;
        return new Intento(pago.resumen(), formularioActivo ? mercadoPago.clavePublica() : null,
                formularioActivo ? MercadoPagoPrueba.CORREO_PRUEBA : null);
    }

    public record Intento(PagoCotizacionModel.Resumen pago, String clavePublica, String correoPrueba) {}
}
