package pe.edu.upn.sowad.ferrenaf.controllers;

import java.util.List;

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

import pe.edu.upn.sowad.ferrenaf.models.CategoriaRecursoModel;
import pe.edu.upn.sowad.ferrenaf.services.CategoriaRecursoService;

@RestController
@RequestMapping("/categorias-recurso")
@CrossOrigin(origins = "http://localhost:4200")
public class CategoriaRecursoController {

    @Autowired
    private CategoriaRecursoService service;

    @GetMapping
    public List<CategoriaRecursoModel> listarTodos() {
        return service.listar();
    }

    @GetMapping("/eliminados")
    public List<CategoriaRecursoModel> listarEliminados() {
        return service.listarEliminados();
    }

    @GetMapping("/{id}")
    public ResponseEntity<CategoriaRecursoModel> buscarPorId(@PathVariable Long id) {
        return service.buscarPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public CategoriaRecursoModel nuevo(@RequestBody CategoriaRecursoModel entity) {
        entity.setId(null);
        entity.setEliminado(false);
        entity.setFechaEliminacion(null);
        return service.guardar(entity);
    }

    @PutMapping("/{id}")
    public ResponseEntity<CategoriaRecursoModel> actualizar(@PathVariable Long id, @RequestBody CategoriaRecursoModel entity) {
        if (!service.existe(id)) {
            return ResponseEntity.notFound().build();
        }
        entity.setId(id);
        return ResponseEntity.ok(service.guardar(entity));
    }

    @PutMapping("/{id}/restaurar")
    public ResponseEntity<CategoriaRecursoModel> restaurar(@PathVariable Long id) {
        return service.restaurar(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Baja logica: no borra de la base de datos, lo manda al historial
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        if (!service.existe(id)) {
            return ResponseEntity.notFound().build();
        }
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }

}
