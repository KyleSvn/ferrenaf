package pe.edu.upn.sowad.ferrenaf.services;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import pe.edu.upn.sowad.ferrenaf.config.AccesoWeb;
import pe.edu.upn.sowad.ferrenaf.config.AccesoWeb.Actor;
import pe.edu.upn.sowad.ferrenaf.models.*;

@Service
public class AccesoRegistros {
    private final EntityManager em;
    private final HttpServletRequest request;

    public AccesoRegistros(EntityManager em, HttpServletRequest request) {
        this.em = em;
        this.request = request;
    }

    public Actor actor() {
        return AccesoWeb.actor(request);
    }

    public <T> List<T> listar(Class<T> tipo, boolean eliminados) {
        String estado = eliminados ? "r.eliminado = true" : "coalesce(r.eliminado, false) = false";
        return consulta(tipo, estado).getResultList();
    }

    public <T> Optional<T> buscar(Class<T> tipo, Long id, boolean bloquear) {
        var query = consulta(tipo, "r.id = :id").setParameter("id", id);
        if (bloquear) {
            query.setLockMode(LockModeType.PESSIMISTIC_WRITE);
        }
        return query.getResultList().stream().findFirst();
    }

    public <T> T exigir(Class<T> tipo, Long id, boolean bloquear) {
        return buscar(tipo, id, bloquear)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "El registro no está disponible."));
    }

    public SolicitudModel exigirSolicitudEditable(Long id) {
        var solicitud = exigir(SolicitudModel.class, id, true);
        em.refresh(solicitud, LockModeType.PESSIMISTIC_WRITE);
        if (solicitud.getFechaPagoPrueba() != null || "FINALIZADA".equals(solicitud.getEstado())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La solicitud tiene el pago confirmado o está finalizada.");
        }
        return solicitud;
    }

    public VisitaTecnicaModel exigirVisitaEditable(Long id) {
        var visita = exigir(VisitaTecnicaModel.class, id, true);
        em.refresh(visita, LockModeType.PESSIMISTIC_WRITE);
        if ("REALIZADA".equals(visita.getEstado()) || Boolean.TRUE.equals(visita.getEliminado())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La visita está realizada o en el historial.");
        }
        return visita;
    }

    public Long solicitudDeCotizacion(Long id) {
        Actor actor = actor();
        String alcance = actor.admin() ? "" : " and c.solicitud.cliente.id = :actor";
        var query = em.createQuery("select c.solicitud.id from CotizacionModel c where c.id = :id" + alcance, Long.class)
                .setParameter("id", id);
        if (!actor.admin()) {
            query.setParameter("actor", actor.id());
        }
        return query.getResultList().stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "La cotización no está disponible."));
    }

    private <T> jakarta.persistence.TypedQuery<T> consulta(Class<T> tipo, String condicion) {
        Actor actor = actor();
        String alcance = actor.admin() ? "" : alcance(tipo, actor);
        var query = em.createQuery("select r from " + tipo.getSimpleName()
                + " r where " + condicion + alcance, tipo);
        return alcance.isEmpty() ? query : query.setParameter("actor", actor.id());
    }

    private static String alcance(Class<?> tipo, Actor actor) {
        if (tipo == SolicitudModel.class) {
            return actor.cliente() ? " and r.cliente.id = :actor"
                    : " and exists (select v.id from VisitaTecnicaModel v where v.solicitud.id = r.id"
                        + " and v.tecnico.id = :actor and coalesce(v.eliminado, false) = false)";
        }
        if (tipo == SolicitudAdjuntoModel.class && actor.cliente()) {
            return " and r.solicitud.cliente.id = :actor";
        }
        if (tipo == CotizacionModel.class && actor.cliente()) {
            return " and r.solicitud.cliente.id = :actor";
        }
        if (tipo == VisitaTecnicaModel.class && actor.tecnico()) {
            return " and r.tecnico.id = :actor";
        }
        if ((tipo == VisitaRecursoModel.class || tipo == VisitaEvidenciaModel.class) && actor.tecnico()) {
            return " and r.visita.tecnico.id = :actor";
        }
        throw AccesoWeb.prohibido();
    }

    public boolean puedeAbrirArchivo(String nombre) {
        Actor actor = actor();
        if (actor.admin() || (fueSubidoEnSesion(nombre) && !estaVinculado(nombre))) {
            return true;
        }

        if (actor.cliente()) {
            return existeArchivo("SolicitudAdjuntoModel a", "a.urlArchivo",
                    "a.solicitud.cliente.id = :actor and coalesce(a.solicitud.eliminado, false) = false", nombre)
                    || existeArchivo("CotizacionModel a", "a.urlPdfGenerado",
                    "a.solicitud.cliente.id = :actor and a.estado in ('PENDIENTE', 'APROBADA')"
                            + " and coalesce(a.solicitud.eliminado, false) = false", nombre);
        }
        return actor.tecnico() && existeArchivo("VisitaEvidenciaModel a", "a.urlFoto",
                "a.visita.tecnico.id = :actor and coalesce(a.visita.eliminado, false) = false", nombre);
    }

    private boolean existeArchivo(String entidad, String campo, String alcance, String nombre) {
        return !em.createQuery("select a.id from " + entidad + " where " + alcance
                + " and coalesce(a.eliminado, false) = false and "
                + campo + " in (:relativa, :absoluta, :absolutaIp)", Long.class)
                .setParameter("actor", actor().id())
                .setParameter("relativa", "/archivos/" + nombre)
                .setParameter("absoluta", "http://localhost:8083/archivos/" + nombre)
                .setParameter("absolutaIp", "http://127.0.0.1:8083/archivos/" + nombre)
                .setMaxResults(1).getResultList().isEmpty();
    }

    private boolean estaVinculado(String nombre) {
        return apareceEn("SolicitudAdjuntoModel", "urlArchivo", nombre)
                || apareceEn("VisitaEvidenciaModel", "urlFoto", nombre)
                || apareceEn("CotizacionModel", "urlPdfGenerado", nombre);
    }

    private boolean apareceEn(String entidad, String campo, String nombre) {
        return !em.createQuery("select a.id from " + entidad + " a where a." + campo
                + " in (:relativa, :absoluta, :absolutaIp)", Long.class)
                .setParameter("relativa", "/archivos/" + nombre)
                .setParameter("absoluta", "http://localhost:8083/archivos/" + nombre)
                .setParameter("absolutaIp", "http://127.0.0.1:8083/archivos/" + nombre)
                .setMaxResults(1).getResultList().isEmpty();
    }

    public void registrarArchivo(String nombre) {
        request.getSession(false).setAttribute("archivo:" + nombre, Boolean.TRUE);
    }

    private boolean fueSubidoEnSesion(String nombre) {
        return Boolean.TRUE.equals(request.getSession(false).getAttribute("archivo:" + nombre));
    }

    public void validarVinculoArchivo(String nuevo, String anterior) {
        if (nuevo == null || nuevo.equals(anterior) || actor().admin()) {
            return;
        }
        try {
            // Solo se pueden vincular nuevos archivos subidos por el usuario actual.
            var uri = java.net.URI.create(nuevo);
            String ruta = uri.getPath();
            boolean servidorLocal = !uri.isAbsolute() && uri.getRawAuthority() == null
                    || "http".equals(uri.getScheme()) && uri.getPort() == 8083
                        && ("localhost".equals(uri.getHost()) || "127.0.0.1".equals(uri.getHost()));
            if (servidorLocal && uri.getRawQuery() == null && uri.getRawFragment() == null
                    && ruta != null && ruta.matches("/archivos/[A-Za-z0-9._-]+")
                    && fueSubidoEnSesion(ruta.substring("/archivos/".length()))
                    && !estaVinculado(ruta.substring("/archivos/".length()))) {
                return;
            }
        } catch (IllegalArgumentException e) {
            // El mensaje de abajo cubre también las direcciones mal formadas.
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona y sube el archivo desde el formulario.");
    }
}
