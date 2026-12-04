package pe.edu.upn.sowad.ferrenaf.controllers;

import java.util.Objects;
import java.util.List;

import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.upn.sowad.ferrenaf.services.AccesoRegistros;
import pe.edu.upn.sowad.ferrenaf.models.UsuarioModel;
import pe.edu.upn.sowad.ferrenaf.models.SolicitudModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import pe.edu.upn.sowad.ferrenaf.config.AccesoWeb;
import pe.edu.upn.sowad.ferrenaf.models.CotizacionModel;
import pe.edu.upn.sowad.ferrenaf.services.CotizacionService;
import pe.edu.upn.sowad.ferrenaf.services.PagoPruebaService;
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

import pe.edu.upn.sowad.ferrenaf.models.VisitaTecnicaModel;
import pe.edu.upn.sowad.ferrenaf.services.VisitaTecnicaService;

@Transactional(isolation = Isolation.READ_COMMITTED)
@RestController
@RequestMapping("/visitas-tecnicas")
@CrossOrigin(origins = "http://localhost:4200")
public class VisitaTecnicaController {

    @Autowired
    private VisitaTecnicaService service;

    @Autowired
    private AccesoRegistros acceso;

    @Autowired
    private CotizacionService cotizaciones;

    @Autowired
    private PagoPruebaService pagos;

    @GetMapping
    public List<VisitaTecnicaModel> listarTodos() {
        return acceso.listar(VisitaTecnicaModel.class, false);
    }

    @GetMapping("/eliminados")
    public List<VisitaTecnicaModel> listarEliminados() {
        return acceso.listar(VisitaTecnicaModel.class, true);
    }

    @GetMapping("/{id}")
    public ResponseEntity<VisitaTecnicaModel> buscarPorId(@PathVariable Long id) {
        return acceso.buscar(VisitaTecnicaModel.class, id, false)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public VisitaTecnicaModel nuevo(@RequestBody VisitaTecnicaModel entity) {
        if (!acceso.actor().admin()) {
            throw AccesoWeb.prohibido();
        }
        entity.setId(null);
        entity.setEstado("PROGRAMADA");
        entity.setEliminado(false);
        entity.setFechaEliminacion(null);
        var cotizacion = preparar(entity, null);
        var visita = service.guardar(entity);
        cotizacion.setVisita(visita);
        return visita;
    }

    @PutMapping("/{id}")
    public ResponseEntity<VisitaTecnicaModel> actualizar(@PathVariable Long id, @RequestBody VisitaTecnicaModel entity) {
        var anterior = acceso.exigirVisitaEditable(id);

        entity.setId(id);
        var cotizacion = preparar(entity, anterior);
        entity.setEliminado(anterior.getEliminado());
        entity.setFechaEliminacion(anterior.getFechaEliminacion());
        var visita = service.guardar(entity);
        if (cotizacion != null) {
            cotizacion.setVisita(visita);
        }
        if ("REALIZADA".equals(visita.getEstado())
                && !service.hayOtraProgramada(visita.getSolicitud().getId(), visita.getId())) {
            visita.getSolicitud().setEstado("FINALIZADA");
        }
        return ResponseEntity.ok(visita);
    }

    @PutMapping("/{id}/restaurar")
    public ResponseEntity<VisitaTecnicaModel> restaurar(@PathVariable Long id) {
        acceso.exigir(VisitaTecnicaModel.class, id, true);
        if (!acceso.actor().admin()) {
            throw AccesoWeb.prohibido();
        }
        return service.restaurar(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Baja logica: no borra de la base de datos, lo manda al historial
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        if (!acceso.actor().admin()) {
            throw AccesoWeb.prohibido();
        }
        acceso.exigirVisitaEditable(id);
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }


    private CotizacionModel preparar(VisitaTecnicaModel entity, VisitaTecnicaModel anterior) {
        Long idSolicitud = entity.getSolicitud() == null ? null : entity.getSolicitud().getId();
        Long idTecnico = entity.getTecnico() == null ? null : entity.getTecnico().getId();
        if (anterior != null && !anterior.getSolicitud().getId().equals(idSolicitud)) {
            throw conflicto("La visita pertenece a otra solicitud.");
        }
        var solicitud = acceso.exigir(SolicitudModel.class, idSolicitud, true);
        entity.setSolicitud(solicitud);
        if (Boolean.TRUE.equals(solicitud.getEliminado()) || "CANCELADA".equals(solicitud.getEstado())) {
            throw conflicto("La solicitud está cancelada o eliminada.");
        }

        boolean reasignada = anterior == null || !Objects.equals(anterior.getTecnico().getId(), idTecnico);
        boolean reprogramada = anterior == null || !Objects.equals(anterior.getFechaProgramada(), entity.getFechaProgramada())
                || !Objects.equals(horaEnMinutos(anterior.getHoraProgramada()), horaEnMinutos(entity.getHoraProgramada()))
                || (!"PROGRAMADA".equals(anterior.getEstado()) && "PROGRAMADA".equals(entity.getEstado()));
        if (acceso.actor().tecnico()) {
            boolean cambioEstadoValido = Objects.equals(anterior.getEstado(), entity.getEstado())
                    || ("PROGRAMADA".equals(anterior.getEstado()) && "REALIZADA".equals(entity.getEstado()));
            if (reasignada || reprogramada || !cambioEstadoValido) {
                throw AccesoWeb.prohibido();
            }
            entity.setHoraProgramada(anterior.getHoraProgramada());
        }

        if (reasignada) {
            var tecnico = acceso.exigir(UsuarioModel.class, idTecnico, false);
            if (!"TECNICO".equals(tecnico.getRol().getNombre()) || Boolean.FALSE.equals(tecnico.getEstado())
                    || Boolean.TRUE.equals(tecnico.getEliminado())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona un técnico activo.");
            }
            entity.setTecnico(tecnico);
        } else {
            entity.setTecnico(anterior.getTecnico());
        }

        entity.setCotizacionId(anterior == null ? null : anterior.getCotizacionId());
        if (!reasignada && !reprogramada) {
            return null;
        }
        if (!"EN_PROCESO".equals(solicitud.getEstado())) {
            throw conflicto("Solo se puede asignar o programar una visita para una solicitud en proceso.");
        }
        var cotizacion = cotizaciones.aprobadaPorCliente(idSolicitud)
                .orElseThrow(() -> conflicto("El cliente debe aprobar su cotización antes de asignar o programar la visita."));
        if (!pagos.estaPagada(cotizacion.getId())) {
            throw conflicto("El cliente debe confirmar el pago antes de asignar o programar la visita.");
        }
        if ("PROGRAMADA".equals(entity.getEstado()) && service.hayOtraProgramada(idSolicitud, entity.getId())) {
            throw conflicto("La solicitud ya tiene una visita programada.");
        }
        entity.setCotizacionId(cotizacion.getId());
        return cotizacion;
    }

    private static java.time.LocalTime horaEnMinutos(java.time.LocalTime hora) {
        return hora == null ? null : hora.truncatedTo(java.time.temporal.ChronoUnit.MINUTES);
    }

    private static ResponseStatusException conflicto(String mensaje) {
        return new ResponseStatusException(HttpStatus.CONFLICT, mensaje);
    }
}
