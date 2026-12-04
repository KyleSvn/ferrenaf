package pe.edu.upn.sowad.ferrenaf.models;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "Cotizaciones")
public class CotizacionModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_cotizacion")
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_visita")
    private VisitaTecnicaModel visita;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_admin_aprobador", nullable = true)
    @JsonIgnoreProperties({"correo", "telefono", "tipoDocumento", "numeroDocumento", "rol", "estado", "eliminado", "fechaEliminacion"})
    private UsuarioModel adminAprobador;


    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_solicitud", nullable = false)
    private SolicitudModel solicitud;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_cliente_aprobador")
    @JsonIgnoreProperties({"correo", "telefono", "tipoDocumento", "numeroDocumento", "rol", "estado", "eliminado", "fechaEliminacion"})
    private UsuarioModel clienteAprobador;

    @Column(name = "fecha_aprobacion")
    private LocalDateTime fechaAprobacion;

    @OneToOne(mappedBy = "cotizacion", fetch = FetchType.LAZY)
    @JsonIgnore
    private PagoCotizacionModel pago;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public PagoCotizacionModel.Resumen getPagoPrueba() {
        return pago == null ? null : pago.resumen();
    }

    @Column(name = "fecha_generacion")
    private LocalDateTime fechaGeneracion;

    @Column(name = "costo_base_total", precision = 12, scale = 2)
    private BigDecimal costoBaseTotal;

    @Column(name = "porcentaje_margen", precision = 5, scale = 2)
    private BigDecimal porcentajeMargen;

    @Column(name = "monto_margen", precision = 12, scale = 2)
    private BigDecimal montoMargen;

    @Column(name = "porcentaje_igv", precision = 5, scale = 2)
    private BigDecimal porcentajeIgv;

    @Column(name = "monto_igv", precision = 12, scale = 2)
    private BigDecimal montoIgv;

    @Column(name = "precio_final", precision = 12, scale = 2)
    private BigDecimal precioFinal;

    @Column(name = "estado", length = 30)
    private String estado;

    @Column(name = "url_pdf_generado", length = 500)
    private String urlPdfGenerado;

    @PrePersist
    public void prePersist() {
        if (this.fechaGeneracion == null) {
            this.fechaGeneracion = LocalDateTime.now();
        }
    }

    @Column(name = "eliminado")
    private Boolean eliminado = false;

    @Column(name = "fecha_eliminacion")
    private LocalDateTime fechaEliminacion;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public VisitaTecnicaModel getVisita() {
        return visita;
    }

    public void setVisita(VisitaTecnicaModel visita) {
        this.visita = visita;
    }

    public UsuarioModel getAdminAprobador() {
        return adminAprobador;
    }

    public void setAdminAprobador(UsuarioModel adminAprobador) {
        this.adminAprobador = adminAprobador;
    }


    public SolicitudModel getSolicitud() {
        return solicitud;
    }

    public void setSolicitud(SolicitudModel solicitud) {
        this.solicitud = solicitud;
    }

    public UsuarioModel getClienteAprobador() {
        return clienteAprobador;
    }

    public void setClienteAprobador(UsuarioModel clienteAprobador) {
        this.clienteAprobador = clienteAprobador;
    }

    public LocalDateTime getFechaAprobacion() {
        return fechaAprobacion;
    }

    public void setFechaAprobacion(LocalDateTime fechaAprobacion) {
        this.fechaAprobacion = fechaAprobacion;
    }

    public LocalDateTime getFechaGeneracion() {
        return fechaGeneracion;
    }

    public void setFechaGeneracion(LocalDateTime fechaGeneracion) {
        this.fechaGeneracion = fechaGeneracion;
    }

    public BigDecimal getCostoBaseTotal() {
        return costoBaseTotal;
    }

    public void setCostoBaseTotal(BigDecimal costoBaseTotal) {
        this.costoBaseTotal = costoBaseTotal;
    }

    public BigDecimal getPorcentajeMargen() {
        return porcentajeMargen;
    }

    public void setPorcentajeMargen(BigDecimal porcentajeMargen) {
        this.porcentajeMargen = porcentajeMargen;
    }

    public BigDecimal getMontoMargen() {
        return montoMargen;
    }

    public void setMontoMargen(BigDecimal montoMargen) {
        this.montoMargen = montoMargen;
    }

    public BigDecimal getPorcentajeIgv() {
        return porcentajeIgv;
    }

    public void setPorcentajeIgv(BigDecimal porcentajeIgv) {
        this.porcentajeIgv = porcentajeIgv;
    }

    public BigDecimal getMontoIgv() {
        return montoIgv;
    }

    public void setMontoIgv(BigDecimal montoIgv) {
        this.montoIgv = montoIgv;
    }

    public BigDecimal getPrecioFinal() {
        return precioFinal;
    }

    public void setPrecioFinal(BigDecimal precioFinal) {
        this.precioFinal = precioFinal;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public String getUrlPdfGenerado() {
        return urlPdfGenerado;
    }

    public void setUrlPdfGenerado(String urlPdfGenerado) {
        this.urlPdfGenerado = urlPdfGenerado;
    }

    public Boolean getEliminado() {
        return eliminado;
    }

    public void setEliminado(Boolean eliminado) {
        this.eliminado = eliminado;
    }

    public LocalDateTime getFechaEliminacion() {
        return fechaEliminacion;
    }

    public void setFechaEliminacion(LocalDateTime fechaEliminacion) {
        this.fechaEliminacion = fechaEliminacion;
    }

}
