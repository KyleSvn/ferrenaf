package pe.edu.upn.sowad.ferrenaf.repositories;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import pe.edu.upn.sowad.ferrenaf.models.VisitaTecnicaModel;

@Repository
public interface IVisitaTecnicaRepository extends JpaRepository<VisitaTecnicaModel, Long> {

    @Query("""
            select count(v) > 0 from VisitaTecnicaModel v
            where v.solicitud.id = :solicitud
              and (:excepto is null or v.id <> :excepto)
              and v.estado = 'PROGRAMADA'
              and coalesce(v.eliminado, false) = false
            """)
    boolean tieneVisitaProgramada(Long solicitud, Long excepto);

}
