package pe.edu.upn.sowad.ferrenaf.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import pe.edu.upn.sowad.ferrenaf.models.RolModel;

@Repository
public interface IRolRepository extends JpaRepository<RolModel, Long> {

    Optional<RolModel> findByNombre(String nombre);

}
