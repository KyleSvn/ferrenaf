package pe.edu.upn.sowad.ferrenaf.services;

import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import pe.edu.upn.sowad.ferrenaf.dto.RegistroRequest;
import pe.edu.upn.sowad.ferrenaf.dto.SesionResponse;
import pe.edu.upn.sowad.ferrenaf.models.RolModel;
import pe.edu.upn.sowad.ferrenaf.models.UsuarioModel;
import pe.edu.upn.sowad.ferrenaf.repositories.IRolRepository;
import pe.edu.upn.sowad.ferrenaf.repositories.IUsuarioRepository;

@Service
public class RegistroService {

    private static final Pattern CORREO = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern TELEFONO = Pattern.compile("^[+0-9\\s-]{7,20}$");
    private static final Pattern SOLO_DIGITOS = Pattern.compile("^[0-9]+$");
    private static final Pattern ALFANUMERICO = Pattern.compile("^[A-Za-z0-9]{8,12}$");

    @Autowired
    private IUsuarioRepository usuarioRepository;

    @Autowired
    private IRolRepository rolRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // Crea una cuenta nueva. El rol siempre es CLIENTE: nunca se toma de lo que envia el usuario.
    // IllegalArgumentException = datos invalidos; IllegalStateException = ya existe.
    public SesionResponse registrar(RegistroRequest r) {
        String correo = limpio(r.getCorreo()).toLowerCase();
        String tipo = limpio(r.getTipoDocumento()).toUpperCase();
        String numero = limpio(r.getNumeroDocumento()).toUpperCase();
        String nombres = limpio(r.getNombres());
        String apellidos = limpio(r.getApellidos());
        String razon = limpio(r.getRazonSocial());
        String telefono = limpio(r.getTelefono());
        String clave = r.getPassword() == null ? "" : r.getPassword();

        if (!CORREO.matcher(correo).matches() || correo.length() > 150) {
            throw new IllegalArgumentException("Ingresa un correo válido");
        }
        if (clave.length() < 8 || clave.length() > 100) {
            throw new IllegalArgumentException("La contraseña debe tener entre 8 y 100 caracteres");
        }
        if (!TELEFONO.matcher(telefono).matches()) {
            throw new IllegalArgumentException("Ingresa un teléfono válido (solo números, mínimo 7 dígitos)");
        }

        switch (tipo) {
            case "DNI" -> {
                if (numero.length() != 8 || !SOLO_DIGITOS.matcher(numero).matches()) {
                    throw new IllegalArgumentException("El DNI debe tener 8 dígitos");
                }
            }
            case "RUC" -> {
                if (numero.length() != 11 || !SOLO_DIGITOS.matcher(numero).matches()) {
                    throw new IllegalArgumentException("El RUC debe tener 11 dígitos");
                }
            }
            case "CE" -> {
                if (!ALFANUMERICO.matcher(numero).matches()) {
                    throw new IllegalArgumentException("El carné de extranjería debe tener entre 8 y 12 letras o números");
                }
            }
            default -> throw new IllegalArgumentException("Elige un tipo de documento válido");
        }

        if (tipo.equals("RUC")) {
            if (razon.isEmpty() || razon.length() > 150) {
                throw new IllegalArgumentException("Ingresa la razón social de la empresa");
            }
        } else {
            if (nombres.isEmpty() || apellidos.isEmpty() || nombres.length() > 100 || apellidos.length() > 100) {
                throw new IllegalArgumentException("Ingresa tus nombres y apellidos");
            }
        }

        if (usuarioRepository.existsByCorreo(correo)) {
            throw new IllegalStateException("Ese correo ya está registrado");
        }
        if (usuarioRepository.existsByTipoDocumentoAndNumeroDocumento(tipo, numero)) {
            throw new IllegalStateException("Ese documento ya está registrado");
        }

        RolModel rol = rolRepository.findByNombre("CLIENTE")
                .orElseThrow(() -> new IllegalStateException("No se pudo crear la cuenta: falta el rol CLIENTE"));

        UsuarioModel u = new UsuarioModel();
        u.setRol(rol);
        u.setCorreo(correo);
        u.setPasswordHash(passwordEncoder.encode(clave));
        u.setTelefono(telefono);
        u.setTipoDocumento(tipo);
        u.setNumeroDocumento(numero);
        u.setNombres(nombres.isEmpty() ? null : nombres);
        u.setApellidos(apellidos.isEmpty() ? null : apellidos);
        u.setRazonSocial(razon.isEmpty() ? null : razon);
        u.setEstado(true);
        UsuarioModel guardado = usuarioRepository.save(u);

        String nombreVisible = tipo.equals("RUC") ? razon : (nombres + " " + apellidos).trim();
        return new SesionResponse(guardado.getId(), nombreVisible, correo, "CLIENTE", telefono);
    }

    private String limpio(String texto) {
        return texto == null ? "" : texto.trim();
    }

}
