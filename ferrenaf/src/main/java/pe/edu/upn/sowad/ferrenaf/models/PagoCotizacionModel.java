package pe.edu.upn.sowad.ferrenaf.models;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "pagos_cotizacion")
public class PagoCotizacionModel {
    public enum Estado { PENDIENTE, RECHAZADO, PAGADO }
    public enum Proveedor { SIMULADOR, MERCADO_PAGO, MERCADO_PAGO_API }

    @Id
    @Column(name = "id_cotizacion")
    private Long id;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_cotizacion")
    private CotizacionModel cotizacion;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal monto;

    @Column(nullable = false, length = 3)
    private String moneda;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Proveedor proveedor;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Estado estado;

    @Column(nullable = false, unique = true, length = 36)
    private String referencia;

    @Column(name = "id_pago_proveedor", length = 60)
    private String idPagoProveedor;

    @Column(name = "fecha_confirmacion")
    private LocalDateTime fechaConfirmacion;

    protected PagoCotizacionModel() {}

    public PagoCotizacionModel(CotizacionModel cotizacion, Proveedor proveedor) {
        this.cotizacion = cotizacion;
        this.monto = cotizacion.getPrecioFinal();
        this.moneda = "PEN";
        this.proveedor = proveedor;
        this.estado = Estado.PENDIENTE;
        String origen = "ferrenaf-pago-" + cotizacion.getId() + "-" + cotizacion.getFechaGeneracion();
        this.referencia = UUID.nameUUIDFromBytes(origen.getBytes(StandardCharsets.UTF_8)).toString();
    }

    public boolean pagado() { return estado == Estado.PAGADO; }
    public BigDecimal monto() { return monto; }
    public String moneda() { return moneda; }
    public String referencia() { return referencia; }
    public Proveedor proveedor() { return proveedor; }
    public void usarProveedor(Proveedor nuevo) {
        if (!pagado() && proveedor != nuevo) {
            proveedor = nuevo;
            estado = Estado.PENDIENTE;
            idPagoProveedor = null;
        }
    }

    public String ordenMercadoPago() {
        return proveedor == Proveedor.MERCADO_PAGO_API ? idPagoProveedor : null;
    }

    public boolean rechazada() {
        return estado == Estado.RECHAZADO;
    }

    public void registrarOrdenMercadoPago(String orden) {
        idPagoProveedor = orden;
        estado = Estado.PENDIENTE;
    }

    public void actualizar(Estado nuevoEstado, String idProveedor) {
        if (pagado()) return;
        estado = nuevoEstado;
        if (pagado()) {
            fechaConfirmacion = LocalDateTime.now(ZoneId.of("America/Lima")).truncatedTo(java.time.temporal.ChronoUnit.MICROS);
            idPagoProveedor = idProveedor;
            cotizacion.getSolicitud().setFechaPagoPrueba(fechaConfirmacion);
        }
    }

    public Resumen resumen() {
        return new Resumen(estado, proveedor, monto, moneda, fechaConfirmacion);
    }

    public record Resumen(Estado estado, Proveedor proveedor, BigDecimal monto,
                          String moneda, LocalDateTime fechaConfirmacion) {}
}
