package pe.edu.upn.sowad.ferrenaf.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import pe.edu.upn.sowad.ferrenaf.dto.RecursoPdfResponse;
import pe.edu.upn.sowad.ferrenaf.models.VisitaRecursoModel;

@Repository
public interface IVisitaRecursoRepository extends JpaRepository<VisitaRecursoModel, Long> {

    @Query("""
            select new pe.edu.upn.sowad.ferrenaf.dto.RecursoPdfResponse(
                linea.recurso.nombre, linea.recurso.unidadMedida, linea.cantidad)
            from VisitaRecursoModel linea
            where linea.visita.id = :visitaId and coalesce(linea.eliminado, false) = false
            order by linea.id
            """)
    List<RecursoPdfResponse> listarParaPdf(Long visitaId);

}
