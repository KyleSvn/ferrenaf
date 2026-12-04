package pe.edu.upn.sowad.ferrenaf.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Value;

import pe.edu.upn.sowad.ferrenaf.models.RolModel;
import pe.edu.upn.sowad.ferrenaf.models.UsuarioModel;
import pe.edu.upn.sowad.ferrenaf.repositories.IRolRepository;
import pe.edu.upn.sowad.ferrenaf.repositories.IUsuarioRepository;

/**
 * Crea los roles base y, solo si no hay usuarios, tres usuarios de prueba
 * (uno por rol) para poder entrar al sistema la primera vez.
 * Además, cifra con BCrypt cualquier contraseña que siga guardada en texto plano.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private IRolRepository rolRepository;

    @Autowired
    private IUsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Value("${ferrenaf.demo.password:}")
    private String claveDemo;

    @Override
    public void run(String... args) {
        RolModel admin = crearRol("ADMIN");
        RolModel tecnico = crearRol("TECNICO");
        RolModel cliente = crearRol("CLIENTE");

        if (!claveDemo.isBlank() && usuarioRepository.count() == 0) {
            crearUsuario(admin, "admin@ferrenaf.test", claveDemo, "Administrador", "Demo", "00000001");
            crearUsuario(tecnico, "tecnico@ferrenaf.test", claveDemo, "Técnico", "Demo", "00000002");
            crearUsuario(cliente, "cliente@ferrenaf.test", claveDemo, "Cliente", "Demo", "00000003");
        }

        cifrarClavesPlanas();
    }

    private RolModel crearRol(String nombre) {
        return rolRepository.findByNombre(nombre).orElseGet(() -> {
            RolModel rol = new RolModel();
            rol.setNombre(nombre);
            rol.setEstado(true);
            return rolRepository.save(rol);
        });
    }

    private void crearUsuario(RolModel rol, String correo, String clave, String nombres, String apellidos, String dni) {
        UsuarioModel u = new UsuarioModel();
        u.setRol(rol);
        u.setCorreo(correo);
        u.setPasswordHash(passwordEncoder.encode(clave));
        u.setNombres(nombres);
        u.setApellidos(apellidos);
        u.setTipoDocumento("DNI");
        u.setNumeroDocumento(dni);
        u.setEstado(true);
        usuarioRepository.save(u);
    }

    // Las claves cifradas con BCrypt empiezan con "$2"; las que no, estan en texto plano y se cifran
    private void cifrarClavesPlanas() {
        usuarioRepository.findAll().forEach(u -> {
            String clave = u.getPasswordHash();
            if (clave != null && !clave.isBlank() && !clave.startsWith("$2")) {
                u.setPasswordHash(passwordEncoder.encode(clave));
                usuarioRepository.save(u);
            }
        });
    }

}
