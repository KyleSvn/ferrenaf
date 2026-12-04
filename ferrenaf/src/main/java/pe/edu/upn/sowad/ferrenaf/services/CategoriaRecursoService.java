package pe.edu.upn.sowad.ferrenaf.services;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import pe.edu.upn.sowad.ferrenaf.models.CategoriaRecursoModel;
import pe.edu.upn.sowad.ferrenaf.repositories.ICategoriaRecursoRepository;

@Service
public class CategoriaRecursoService {

    @Autowired
    ICategoriaRecursoRepository repository;

    // Lista solo los registros activos (los eliminados quedan en el historial)
    public List<CategoriaRecursoModel> listar() {
        return repository.findAll().stream()
                .filter(x -> !Boolean.TRUE.equals(x.getEliminado()))
                .toList();
    }

    public List<CategoriaRecursoModel> listarEliminados() {
        return repository.findAll().stream()
                .filter(x -> Boolean.TRUE.equals(x.getEliminado()))
                .toList();
    }

    public Optional<CategoriaRecursoModel> buscarPorId(Long id) {
        return repository.findById(id);
    }

    public CategoriaRecursoModel guardar(CategoriaRecursoModel entity) {
        return repository.save(entity);
    }

    public boolean existe(Long id) {
        return repository.existsById(id);
    }

    // Baja logica: el registro NO se borra de la base de datos, solo se marca como eliminado
    public void eliminar(Long id) {
        repository.findById(id).ifPresent(x -> {
            x.setEliminado(true);
            x.setFechaEliminacion(LocalDateTime.now());
            repository.save(x);
        });
    }

    public Optional<CategoriaRecursoModel> restaurar(Long id) {
        return repository.findById(id).map(x -> {
            x.setEliminado(false);
            x.setFechaEliminacion(null);
            return repository.save(x);
        });
    }

}
