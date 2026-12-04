package pe.edu.upn.sowad.ferrenaf.config;

import java.util.Locale;
import java.util.Set;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import pe.edu.upn.sowad.ferrenaf.repositories.IUsuarioRepository;

@Configuration
public class AccesoWeb implements WebMvcConfigurer {
    private static final String USUARIO = AccesoWeb.class.getName() + ".usuario";
    private static final String ACTOR = AccesoWeb.class.getName() + ".actor";
    private static final Set<String> PUBLICAS = Set.of(
            "/auth/login", "/auth/registro", "/auth/consulta-dni", "/auth/consulta-ruc");
    private static final Set<String> ROLES = Set.of("ADMIN", "CLIENTE", "TECNICO");
    private static final Set<String> TECNICO = Set.of("visitas-tecnicas", "visitas-recursos", "visitas-evidencias");
    private static final String ORIGEN = "http://localhost:4200";

    private final IUsuarioRepository usuarios;

    public AccesoWeb(IUsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**").allowedOrigins(ORIGEN)
                .allowedMethods("GET", "HEAD", "POST", "PUT", "DELETE", "OPTIONS")
                .allowCredentials(true);
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
                return autorizar(request);
            }
        });
    }

    private boolean autorizar(HttpServletRequest request) {
        String metodo = request.getMethod();
        String ruta = request.getServletPath();
        if (request.getDispatcherType() == DispatcherType.ERROR || "OPTIONS".equals(metodo)) {
            return true;
        }

        boolean lectura = "GET".equals(metodo) || "HEAD".equals(metodo);
        String origen = request.getHeader("Origin");
        if (!lectura && origen != null && !ORIGEN.equals(origen)
                && !("http://" + request.getServerName() + ":" + request.getServerPort()).equals(origen)) {
            throw prohibido();
        }
        if ("POST".equals(metodo) && (PUBLICAS.contains(ruta) || "/auth/logout".equals(ruta))) {
            return true;
        }

        var sesion = request.getSession(false);
        if (sesion == null || !(sesion.getAttribute(USUARIO) instanceof Long id)) {
            throw sinSesion();
        }
        Actor actor = usuarios.findById(id)
                .filter(u -> !Boolean.FALSE.equals(u.getEstado()) && !Boolean.TRUE.equals(u.getEliminado()))
                .filter(u -> u.getRol() != null && !Boolean.FALSE.equals(u.getRol().getEstado())
                        && !Boolean.TRUE.equals(u.getRol().getEliminado()))
                .map(u -> new Actor(u.getId(), u.getRol().getNombre().toUpperCase(Locale.ROOT)))
                .filter(a -> ROLES.contains(a.rol()))
                .orElseThrow(AccesoWeb::sinSesion);
        request.setAttribute(ACTOR, actor);

        String[] segmentos = ruta.split("/", 3);
        String recurso = segmentos.length >= 2 ? segmentos[1] : "";
        if (!(actor.admin() || "/auth/sesion".equals(ruta) || "archivos".equals(recurso)
                || (actor.tecnico() && (TECNICO.contains(recurso)
                    || (lectura && Set.of("solicitudes", "recursos", "categorias-recurso").contains(recurso))))
                || (actor.cliente() && (Set.of("solicitudes", "solicitudes-adjuntos").contains(recurso)
                    || (lectura && "cotizaciones".equals(recurso))
                    || ("PUT".equals(metodo) && ruta.matches("/cotizaciones/[0-9]+/aprobar"))
                    || ("POST".equals(metodo) && ruta.matches("/cotizaciones/[0-9]+/pago-prueba/(iniciar|simular|verificar|procesar|comprobante)")))))) {
            throw prohibido();
        }
        return true;
    }

    public static void iniciarSesion(HttpServletRequest request, Long usuarioId) {
        cerrarSesion(request);
        request.getSession(true).setAttribute(USUARIO, usuarioId);
    }

    public static void cerrarSesion(HttpServletRequest request) {
        var sesion = request.getSession(false);
        if (sesion != null) {
            sesion.invalidate();
        }
    }

    public static Actor actor(HttpServletRequest request) {
        if (request.getAttribute(ACTOR) instanceof Actor actor) {
            return actor;
        }
        throw sinSesion();
    }

    private static ResponseStatusException sinSesion() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Inicia sesión para continuar.");
    }

    public static ResponseStatusException prohibido() {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, "Tu perfil no tiene permiso para esta operación.");
    }

    public record Actor(Long id, String rol) {
        public boolean admin() { return "ADMIN".equals(rol); }
        public boolean tecnico() { return "TECNICO".equals(rol); }
        public boolean cliente() { return "CLIENTE".equals(rol); }
    }
}
