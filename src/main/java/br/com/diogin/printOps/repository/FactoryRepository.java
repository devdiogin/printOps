package br.com.diogin.printOps.repository;

import br.com.diogin.printOps.entity.FactoryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface FactoryRepository extends JpaRepository<FactoryEntity, Long> {

    Boolean existsByName(String name);
    Optional<FactoryEntity> findByNameContainingIgnoreCase(String name);
    Optional<FactoryEntity> findByName(String name);


}
