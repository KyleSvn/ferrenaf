package pe.edu.upn.sowad.ferrenaf.controllers;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.upn.sowad.ferrenaf.services.AccesoRegistros;
import pe.edu.upn.sowad.ferrenaf.config.AccesoWeb;
import pe.edu.upn.sowad.ferrenaf.models.SolicitudModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import pe.edu.upn.sowad.ferrenaf.dto.RecursoPdfResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pe.edu.upn.sowad.ferrenaf.models.CotizacionModel;
import pe.edu.upn.sowad.ferrenaf.services.CotizacionService;

@Transactional(isolation = Isolation.READ_COMMITTED)
@RestController
@RequestMapping("/cotizaciones")
@CrossOrigin(origins = "http://localhost:4200")
public class CotizacionController {

    @Autowired
    private CotizacionService service;

    @Autowired
    private AccesoRegistros acceso;

    @GetMapping
    public List<CotizacionModel> listarTodos() {
        return acceso.listar(CotizacionModel.class, false);
    }

    @GetMapping("/eliminados")
    public List<CotizacionModel> listarEliminados() {
        return acceso.listar(CotizacionModel.class, true);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CotizacionModel> buscarPorId(@PathVariable Long id) {
        return acceso.buscar(CotizacionModel.class, id, false)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/recursos-pdf")
    public ResponseEntity<List<RecursoPdfResponse>> recursosParaPdf(@PathVariable Long id) {
        var cotizacion = acceso.exigir(CotizacionModel.class, id, false);
        if (Boolean.TRUE.equals(cotizacion.getEliminado())
                || (acceso.actor().cliente() && (Boolean.TRUE.equals(cotizacion.getSolicitud().getEliminado())
                        || !("PENDIENTE".equals(cotizacion.getEstado()) || "APROBADA".equals(cotizacion.getEstado()))))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "La cotización no está disponible para generar el PDF.");
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(cotizacion.getVisita() == null ? List.of() : service.recursosParaPdf(cotizacion.getVisita().getId()));
    }

    @PostMapping
    public CotizacionModel nuevo(@RequestBody CotizacionModel entity) {
        Long idSolicitud = entity.getSolicitud() == null ? null : entity.getSolicitud().getId();
        var solicitud = acceso.exigir(SolicitudModel.class, idSolicitud, true);
        exigirEnProceso(solicitud);
        entity.setSolicitud(solicitud);
        entity.setEstado("PENDIENTE");
        entity.setVisita(null);
        entity.setClienteAprobador(null);
        entity.setFechaAprobacion(null);
        entity.setAdminAprobador(null);
        entity.setFechaGeneracion(null);
        entity.setId(null);
        entity.setEliminado(false);
        entity.setFechaEliminacion(null);
        return service.guardar(entity);
    }

    @PutMapping("/{id}")
    public ResponseEntity<CotizacionModel> actualizar(@PathVariable Long id, @RequestBody CotizacionModel entity) {
        var anterior = bloquearCotizacion(id);
        if (Boolean.TRUE.equals(anterior.getEliminado()) || "APROBADA".equals(anterior.getEstado())) {
            throw conflicto("La cotización aprobada o eliminada no se puede editar.");
        }
        exigirEnProceso(anterior.getSolicitud());
        entity.setSolicitud(anterior.getSolicitud());
        entity.setVisita(anterior.getVisita());
        entity.setClienteAprobador(null);
        entity.setFechaAprobacion(null);
        entity.setAdminAprobador(anterior.getAdminAprobador());
        entity.setFechaGeneracion(anterior.getFechaGeneracion());
        entity.setEstado("RECHAZADA".equals(entity.getEstado()) ? "RECHAZADA" : "PENDIENTE");
        entity.setId(id);
        entity.setEliminado(anterior.getEliminado());
        entity.setFechaEliminacion(anterior.getFechaEliminacion());
        return ResponseEntity.ok(service.guardar(entity));
    }


    @PutMapping("/{id}/aprobar")
    public ResponseEntity<CotizacionModel> aprobar(@PathVariable Long id, @RequestBody Aprobacion datos) {
        if (!acceso.actor().cliente()) {
            throw AccesoWeb.prohibido();
        }
        var cotizacion = bloquearCotizacion(id);
        var solicitud = cotizacion.getSolicitud();
        exigirEnProceso(solicitud);
        if (Boolean.TRUE.equals(cotizacion.getEliminado()) || !"PENDIENTE".equals(cotizacion.getEstado())) {
            throw conflicto("Solo se puede aprobar una cotización pendiente.");
        }
        if (datos.precioFinal() == null || cotizacion.getPrecioFinal() == null
                || datos.precioFinal().compareTo(cotizacion.getPrecioFinal()) != 0) {
            throw conflicto("El importe cambió. Actualiza la cotización antes de confirmarla.");
        }
        if (service.aprobadaPorCliente(solicitud.getId()).isPresent()) {
            throw conflicto("Esta solicitud ya tiene una cotización aprobada por el cliente.");
        }
        cotizacion.setClienteAprobador(solicitud.getCliente());
        cotizacion.setFechaAprobacion(LocalDateTime.now(ZoneId.of("America/Lima")));
        cotizacion.setEstado("APROBADA");
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(cotizacion);
    }

    @PutMapping("/{id}/pdf")
    public ResponseEntity<Void> guardarCopiaPdf(@PathVariable Long id, @RequestBody CopiaPdf datos) {
        var cotizacion = bloquearCotizacion(id);
        if (Boolean.TRUE.equals(cotizacion.getEliminado())) {
            throw conflicto("La cotización está eliminada.");
        }
        String url = datos.url() == null ? "" : datos.url().trim();
        if (url.isEmpty() || url.length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El enlace del PDF no es válido.");
        }
        cotizacion.setUrlPdfGenerado(url);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/restaurar")
    public ResponseEntity<CotizacionModel> restaurar(@PathVariable Long id) {
        bloquearCotizacion(id);
        return service.restaurar(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Baja logica: no borra de la base de datos, lo manda al historial
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        var cotizacion = bloquearCotizacion(id);
        if ("APROBADA".equals(cotizacion.getEstado()) || cotizacion.getClienteAprobador() != null) {
            throw conflicto("La cotización ya fue aprobada por el cliente.");
        }
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }


    private CotizacionModel bloquearCotizacion(Long id) {
        Long solicitud = acceso.solicitudDeCotizacion(id);
        acceso.exigir(SolicitudModel.class, solicitud, true);
        return acceso.exigir(CotizacionModel.class, id, true);
    }

    private static void exigirEnProceso(SolicitudModel solicitud) {
        if (Boolean.TRUE.equals(solicitud.getEliminado()) || !"EN_PROCESO".equals(solicitud.getEstado())) {
            throw conflicto("La solicitud debe estar en proceso.");
        }
    }

    private static ResponseStatusException conflicto(String mensaje) {
        return new ResponseStatusException(HttpStatus.CONFLICT, mensaje);
    }

    public record Aprobacion(BigDecimal precioFinal) {}
    public record CopiaPdf(String url) {}
}
