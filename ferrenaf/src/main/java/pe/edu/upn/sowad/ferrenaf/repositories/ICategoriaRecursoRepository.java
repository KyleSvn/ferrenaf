package pe.edu.upn.sowad.ferrenaf.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import pe.edu.upn.sowad.ferrenaf.models.CategoriaRecursoModel;

@Repository
public interface ICategoriaRecursoRepository extends JpaRepository<CategoriaRecursoModel, Long> {

}
