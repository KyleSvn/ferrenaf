package pe.edu.upn.sowad.ferrenaf.services;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.stereotype.Service;

import pe.edu.upn.sowad.ferrenaf.dto.RecursoPdfResponse;
import pe.edu.upn.sowad.ferrenaf.repositories.IVisitaRecursoRepository;
import pe.edu.upn.sowad.ferrenaf.models.CotizacionModel;
import pe.edu.upn.sowad.ferrenaf.repositories.ICotizacionRepository;

@Service
public class CotizacionService {

    @Autowired
    ICotizacionRepository repository;

    @Autowired
    private IVisitaRecursoRepository visitasRecursos;


    public Optional<CotizacionModel> aprobadaPorCliente(Long solicitudId) {
        return repository.findFirstBySolicitudIdAndEstadoAndClienteAprobadorIdIsNotNullAndFechaAprobacionIsNotNullAndEliminadoFalseOrderByIdDesc(
                solicitudId, "APROBADA");
    }

    public boolean tieneCotizaciones(Long solicitudId) {
        return repository.existsBySolicitudId(solicitudId);
    }

    public List<RecursoPdfResponse> recursosParaPdf(Long visitaId) {
        return visitasRecursos.listarParaPdf(visitaId);
    }

    // Lista solo los registros activos (los eliminados quedan en el historial)
    public List<CotizacionModel> listar() {
        return repository.findAll().stream()
                .filter(x -> !Boolean.TRUE.equals(x.getEliminado()))
                .toList();
    }

    public List<CotizacionModel> listarEliminados() {
        return repository.findAll().stream()
                .filter(x -> Boolean.TRUE.equals(x.getEliminado()))
                .toList();
    }

    public Optional<CotizacionModel> buscarPorId(Long id) {
        return repository.findById(id);
    }

    public CotizacionModel guardar(CotizacionModel entity) {
        BigDecimal costo = importe(entity.getCostoBaseTotal(), "El costo base", false);
        BigDecimal margen = porcentaje(entity.getPorcentajeMargen(), "El margen", "999.99");
        BigDecimal igv = porcentaje(entity.getPorcentajeIgv(), "El IGV", "100");
        BigDecimal montoMargen = costo.multiply(margen).movePointLeft(2).setScale(2, RoundingMode.HALF_UP);
        BigDecimal subtotal = costo.add(montoMargen);
        BigDecimal montoIgv = subtotal.multiply(igv).movePointLeft(2).setScale(2, RoundingMode.HALF_UP);
        entity.setCostoBaseTotal(costo);
        entity.setPorcentajeMargen(margen);
        entity.setPorcentajeIgv(igv);
        entity.setMontoMargen(montoMargen);
        entity.setMontoIgv(montoIgv);
        entity.setPrecioFinal(importe(subtotal.add(montoIgv), "El precio final", false));
        // Al editar, el front no envia la fecha automatica: se conserva la original
        if (entity.getId() != null && entity.getFechaGeneracion() == null) {
            repository.findById(entity.getId())
                    .ifPresent(actual -> entity.setFechaGeneracion(actual.getFechaGeneracion()));
        }
        return repository.save(entity);
    }

    private static BigDecimal porcentaje(BigDecimal valor, String campo, String maximo) {
        BigDecimal normalizado = importe(valor, campo, true);
        if (normalizado.compareTo(new BigDecimal(maximo)) > 0) {
            throw invalido(campo + " debe estar entre 0 y " + maximo + ".");
        }
        return normalizado;
    }

    private static BigDecimal importe(BigDecimal valor, String campo, boolean permitirNulo) {
        if (valor == null && permitirNulo) {
            return BigDecimal.ZERO.setScale(2);
        }
        if (valor == null || valor.signum() < 0 || valor.compareTo(new BigDecimal("9999999999.99")) > 0) {
            throw invalido(campo + " debe ser un número válido mayor o igual a cero.");
        }
        if (valor.stripTrailingZeros().scale() > 2) {
            throw invalido(campo + " admite hasta dos decimales.");
        }
        return valor.setScale(2);
    }

    private static ResponseStatusException invalido(String mensaje) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, mensaje);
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

    public Optional<CotizacionModel> restaurar(Long id) {
        return repository.findById(id).map(x -> {
            x.setEliminado(false);
            x.setFechaEliminacion(null);
            return repository.save(x);
        });
    }

}
