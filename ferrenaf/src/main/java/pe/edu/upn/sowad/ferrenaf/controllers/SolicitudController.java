package pe.edu.upn.sowad.ferrenaf.controllers;

import java.util.List;

import org.springframework.transaction.annotation.Transactional;
import pe.edu.upn.sowad.ferrenaf.services.AccesoRegistros;
import pe.edu.upn.sowad.ferrenaf.models.UsuarioModel;
import org.springframework.beans.factory.annotation.Autowired;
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

import pe.edu.upn.sowad.ferrenaf.models.SolicitudModel;
import pe.edu.upn.sowad.ferrenaf.services.CotizacionService;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import pe.edu.upn.sowad.ferrenaf.services.SolicitudService;

@Transactional
@RestController
@RequestMapping("/solicitudes")
@CrossOrigin(origins = "http://localhost:4200")
public class SolicitudController {

    @Autowired
    private SolicitudService service;

    @Autowired
    private AccesoRegistros acceso;

    @Autowired
    private CotizacionService cotizaciones;

    @GetMapping
    public List<SolicitudModel> listarTodos() {
        return acceso.listar(SolicitudModel.class, false);
    }

    @GetMapping("/eliminados")
    public List<SolicitudModel> listarEliminados() {
        return acceso.listar(SolicitudModel.class, true);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SolicitudModel> buscarPorId(@PathVariable Long id) {
        return acceso.buscar(SolicitudModel.class, id, false)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public SolicitudModel nuevo(@RequestBody SolicitudModel entity) {
        preparar(entity, null);
        entity.setId(null);
        entity.setEliminado(false);
        entity.setFechaEliminacion(null);
        return service.guardar(entity);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SolicitudModel> actualizar(@PathVariable Long id, @RequestBody SolicitudModel entity) {
        var anterior = acceso.exigirSolicitudEditable(id);
        preparar(entity, anterior);
        entity.setId(id);
        entity.setEliminado(anterior.getEliminado());
        entity.setFechaEliminacion(anterior.getFechaEliminacion());
        entity.setFechaPagoPrueba(anterior.getFechaPagoPrueba());
        return ResponseEntity.ok(service.guardar(entity));
    }

    @PutMapping("/{id}/restaurar")
    public ResponseEntity<SolicitudModel> restaurar(@PathVariable Long id) {
        acceso.exigir(SolicitudModel.class, id, true);
        return service.restaurar(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Baja logica: no borra de la base de datos, lo manda al historial
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        acceso.exigirSolicitudEditable(id);
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    private void preparar(SolicitudModel entity, SolicitudModel anterior) {

        if (anterior != null && acceso.actor().admin()
                && (entity.getCliente() == null || !anterior.getCliente().getId().equals(entity.getCliente().getId()))
                && cotizaciones.tieneCotizaciones(anterior.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La solicitud tiene cotizaciones y conserva a su cliente.");
        }
        if (acceso.actor().cliente()) {
            entity.setCliente(new UsuarioModel());
            entity.getCliente().setId(acceso.actor().id());
            entity.setEstado(anterior == null ? "PENDIENTE" : anterior.getEstado());
            entity.setObservacionesArea(anterior == null ? null : anterior.getObservacionesArea());
        }
    }
}
