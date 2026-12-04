package pe.edu.upn.sowad.ferrenaf.controllers;

import java.util.List;

import org.springframework.transaction.annotation.Transactional;
import pe.edu.upn.sowad.ferrenaf.services.AccesoRegistros;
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

import pe.edu.upn.sowad.ferrenaf.models.SolicitudAdjuntoModel;
import pe.edu.upn.sowad.ferrenaf.services.SolicitudAdjuntoService;

@Transactional
@RestController
@RequestMapping("/solicitudes-adjuntos")
@CrossOrigin(origins = "http://localhost:4200")
public class SolicitudAdjuntoController {

    @Autowired
    private SolicitudAdjuntoService service;

    @Autowired
    private AccesoRegistros acceso;

    @GetMapping
    public List<SolicitudAdjuntoModel> listarTodos() {
        return acceso.listar(SolicitudAdjuntoModel.class, false);
    }

    @GetMapping("/eliminados")
    public List<SolicitudAdjuntoModel> listarEliminados() {
        return acceso.listar(SolicitudAdjuntoModel.class, true);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SolicitudAdjuntoModel> buscarPorId(@PathVariable Long id) {
        return acceso.buscar(SolicitudAdjuntoModel.class, id, false)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public SolicitudAdjuntoModel nuevo(@RequestBody SolicitudAdjuntoModel entity) {
        preparar(entity, null);
        entity.setId(null);
        entity.setEliminado(false);
        entity.setFechaEliminacion(null);
        return service.guardar(entity);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SolicitudAdjuntoModel> actualizar(@PathVariable Long id, @RequestBody SolicitudAdjuntoModel entity) {
        var anterior = acceso.exigir(SolicitudAdjuntoModel.class, id, true);
        preparar(entity, anterior);
        entity.setId(id);
        entity.setEliminado(anterior.getEliminado());
        entity.setFechaEliminacion(anterior.getFechaEliminacion());
        return ResponseEntity.ok(service.guardar(entity));
    }

    @PutMapping("/{id}/restaurar")
    public ResponseEntity<SolicitudAdjuntoModel> restaurar(@PathVariable Long id) {
        var anterior = acceso.exigir(SolicitudAdjuntoModel.class, id, true);
        acceso.exigirSolicitudEditable(anterior.getSolicitud().getId());
        return service.restaurar(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Baja logica: no borra de la base de datos, lo manda al historial
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        var anterior = acceso.exigir(SolicitudAdjuntoModel.class, id, true);
        acceso.exigirSolicitudEditable(anterior.getSolicitud().getId());
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    private void preparar(SolicitudAdjuntoModel entity, SolicitudAdjuntoModel anterior) {
        Long solicitud = entity.getSolicitud() == null ? null : entity.getSolicitud().getId();
        if (anterior != null && !anterior.getSolicitud().getId().equals(solicitud)) {
            acceso.exigirSolicitudEditable(anterior.getSolicitud().getId());
        }
        entity.setSolicitud(acceso.exigirSolicitudEditable(solicitud));
        acceso.validarVinculoArchivo(entity.getUrlArchivo(), anterior == null ? null : anterior.getUrlArchivo());
    }
}
