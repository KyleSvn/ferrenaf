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

import pe.edu.upn.sowad.ferrenaf.models.VisitaRecursoModel;
import pe.edu.upn.sowad.ferrenaf.services.VisitaRecursoService;

@Transactional
@RestController
@RequestMapping("/visitas-recursos")
@CrossOrigin(origins = "http://localhost:4200")
public class VisitaRecursoController {

    @Autowired
    private VisitaRecursoService service;

    @Autowired
    private AccesoRegistros acceso;

    @GetMapping
    public List<VisitaRecursoModel> listarTodos() {
        return acceso.listar(VisitaRecursoModel.class, false);
    }

    @GetMapping("/eliminados")
    public List<VisitaRecursoModel> listarEliminados() {
        return acceso.listar(VisitaRecursoModel.class, true);
    }

    @GetMapping("/{id}")
    public ResponseEntity<VisitaRecursoModel> buscarPorId(@PathVariable Long id) {
        return acceso.buscar(VisitaRecursoModel.class, id, false)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public VisitaRecursoModel nuevo(@RequestBody VisitaRecursoModel entity) {
        preparar(entity, null);
        entity.setId(null);
        entity.setEliminado(false);
        entity.setFechaEliminacion(null);
        return service.guardar(entity);
    }

    @PutMapping("/{id}")
    public ResponseEntity<VisitaRecursoModel> actualizar(@PathVariable Long id, @RequestBody VisitaRecursoModel entity) {
        var anterior = acceso.exigir(VisitaRecursoModel.class, id, true);
        preparar(entity, anterior);
        entity.setId(id);
        entity.setEliminado(anterior.getEliminado());
        entity.setFechaEliminacion(anterior.getFechaEliminacion());
        return ResponseEntity.ok(service.guardar(entity));
    }

    @PutMapping("/{id}/restaurar")
    public ResponseEntity<VisitaRecursoModel> restaurar(@PathVariable Long id) {
        var anterior = acceso.exigir(VisitaRecursoModel.class, id, true);
        acceso.exigirVisitaEditable(anterior.getVisita().getId());
        return service.restaurar(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Baja logica: no borra de la base de datos, lo manda al historial
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        var anterior = acceso.exigir(VisitaRecursoModel.class, id, true);
        acceso.exigirVisitaEditable(anterior.getVisita().getId());
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    private void preparar(VisitaRecursoModel entity, VisitaRecursoModel anterior) {
        Long visita = entity.getVisita() == null ? null : entity.getVisita().getId();
        if (anterior != null && !anterior.getVisita().getId().equals(visita)) {
            acceso.exigirVisitaEditable(anterior.getVisita().getId());
        }
        entity.setVisita(acceso.exigirVisitaEditable(visita));
    }
}
