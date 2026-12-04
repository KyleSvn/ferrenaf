package pe.edu.upn.sowad.ferrenaf.repositories;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import pe.edu.upn.sowad.ferrenaf.models.CotizacionModel;

@Repository
public interface ICotizacionRepository extends JpaRepository<CotizacionModel, Long> {

    Optional<CotizacionModel> findFirstBySolicitudIdAndEstadoAndClienteAprobadorIdIsNotNullAndFechaAprobacionIsNotNullAndEliminadoFalseOrderByIdDesc(
            Long solicitudId, String estado);

    boolean existsBySolicitudId(Long solicitudId);

}
