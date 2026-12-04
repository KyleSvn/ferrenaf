package pe.edu.upn.sowad.ferrenaf.services;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import pe.edu.upn.sowad.ferrenaf.models.VisitaTecnicaModel;
import pe.edu.upn.sowad.ferrenaf.repositories.IVisitaTecnicaRepository;

@Service
public class VisitaTecnicaService {

    @Autowired
    IVisitaTecnicaRepository repository;

    // Lista solo los registros activos (los eliminados quedan en el historial)
    public List<VisitaTecnicaModel> listar() {
        return repository.findAll().stream()
                .filter(x -> !Boolean.TRUE.equals(x.getEliminado()))
                .toList();
    }

    public List<VisitaTecnicaModel> listarEliminados() {
        return repository.findAll().stream()
                .filter(x -> Boolean.TRUE.equals(x.getEliminado()))
                .toList();
    }

    public Optional<VisitaTecnicaModel> buscarPorId(Long id) {
        return repository.findById(id);
    }

    public VisitaTecnicaModel guardar(VisitaTecnicaModel entity) {
        validarFechaHora(entity);
        return repository.save(entity);
    }

    // No se puede programar una visita en un dia u hora que ya pasaron (hora de Peru).
    // Al editar, solo se valida si se cambio la fecha o la hora: una visita antigua
    // se puede seguir editando (por ejemplo, para registrar el resultado).
    private void validarFechaHora(VisitaTecnicaModel nueva) {
        LocalDate fecha = nueva.getFechaProgramada();
        LocalTime hora = nueva.getHoraProgramada();
        if ("PROGRAMADA".equalsIgnoreCase(nueva.getEstado()) && (fecha == null || hora == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Completa la fecha y la hora de la visita programada.");
        }
        if (fecha == null) {
            return;
        }

        if (nueva.getId() != null) {
            Optional<VisitaTecnicaModel> actual = repository.findById(nueva.getId());
            if (actual.isPresent()
                    && fecha.equals(actual.get().getFechaProgramada())
                    && Objects.equals(hora, actual.get().getHoraProgramada())) {
                return;
            }
        }

        ZoneId zona = ZoneId.of("America/Lima");
        LocalDate hoy = LocalDate.now(zona);
        if (fecha.isBefore(hoy)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La fecha programada no puede ser anterior a hoy");
        }
        if (fecha.equals(hoy) && hora != null && hora.isBefore(LocalTime.now(zona).truncatedTo(ChronoUnit.MINUTES))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La hora programada ya paso");
        }
    }


    public boolean hayOtraProgramada(Long solicitud, Long excepto) {
        return repository.tieneVisitaProgramada(solicitud, excepto);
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

    public Optional<VisitaTecnicaModel> restaurar(Long id) {
        return repository.findById(id).map(x -> {
            x.setEliminado(false);
            x.setFechaEliminacion(null);
            return repository.save(x);
        });
    }

}
