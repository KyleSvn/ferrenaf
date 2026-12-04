package pe.edu.upn.sowad.ferrenaf.services;

import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import pe.edu.upn.sowad.ferrenaf.dto.SesionResponse;
import pe.edu.upn.sowad.ferrenaf.models.UsuarioModel;
import pe.edu.upn.sowad.ferrenaf.repositories.IUsuarioRepository;

@Service
public class AuthService {

    @Autowired
    private IUsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public Optional<SesionResponse> login(String correo, String password) {
        if (correo == null || password == null) {
            return Optional.empty();
        }
        return usuarioRepository.findByCorreo(correo.trim())
                .filter(u -> !Boolean.FALSE.equals(u.getEstado()))
                .filter(u -> !Boolean.TRUE.equals(u.getEliminado()))
                .filter(u -> u.getRol() != null && !Boolean.FALSE.equals(u.getRol().getEstado())
                        && !Boolean.TRUE.equals(u.getRol().getEliminado()))
                .filter(u -> passwordEncoder.matches(password, u.getPasswordHash()))
                .map(this::respuesta);
    }

    public Optional<SesionResponse> sesion(Long id) {
        return usuarioRepository.findById(id).map(this::respuesta);
    }

    private SesionResponse respuesta(UsuarioModel usuario) {
        return new SesionResponse(usuario.getId(), nombreVisible(usuario), usuario.getCorreo(),
                usuario.getRol().getNombre().toUpperCase(java.util.Locale.ROOT), usuario.getTelefono());
    }

    private String nombreVisible(UsuarioModel u) {
        if (u.getNombres() != null && !u.getNombres().isBlank()) {
            return (u.getNombres() + " " + (u.getApellidos() == null ? "" : u.getApellidos())).trim();
        }
        if (u.getRazonSocial() != null && !u.getRazonSocial().isBlank()) {
            return u.getRazonSocial();
        }
        return u.getCorreo();
    }

}
