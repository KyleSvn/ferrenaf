package pe.edu.upn.sowad.ferrenaf.services;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import pe.edu.upn.sowad.ferrenaf.models.UsuarioModel;
import pe.edu.upn.sowad.ferrenaf.repositories.IUsuarioRepository;

@Service
public class UsuarioService {

    @Autowired
    IUsuarioRepository repository;

    @Autowired
    PasswordEncoder passwordEncoder;

    // Lista solo los registros activos (los eliminados quedan en el historial)
    public List<UsuarioModel> listar() {
        return repository.findAll().stream()
                .filter(x -> !Boolean.TRUE.equals(x.getEliminado()))
                .toList();
    }

    public List<UsuarioModel> listarEliminados() {
        return repository.findAll().stream()
                .filter(x -> Boolean.TRUE.equals(x.getEliminado()))
                .toList();
    }

    public Optional<UsuarioModel> buscarPorId(Long id) {
        return repository.findById(id);
    }

    public UsuarioModel guardar(UsuarioModel entity) {
        String clave = entity.getPasswordHash();
        if (clave == null || clave.isBlank()) {
            // Al editar sin enviar contraseña, se conserva la que ya tenia (ya cifrada)
            if (entity.getId() != null) {
                repository.findById(entity.getId())
                        .ifPresent(actual -> entity.setPasswordHash(actual.getPasswordHash()));
            }
        } else {
            // La contraseña siempre llega en texto plano desde el front: se guarda cifrada
            entity.setPasswordHash(passwordEncoder.encode(clave));
        }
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

    public Optional<UsuarioModel> restaurar(Long id) {
        return repository.findById(id).map(x -> {
            x.setEliminado(false);
            x.setFechaEliminacion(null);
            return repository.save(x);
        });
    }

}
