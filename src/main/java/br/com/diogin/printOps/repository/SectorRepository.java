package br.com.diogin.printOps.repository;

import br.com.diogin.printOps.entity.SectorEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SectorRepository extends JpaRepository<SectorEntity, Long> {

    boolean existsByNameIgnoreCaseAndFactoryId(String name, Long factoryId);
    List<SectorEntity> findByNameContainingIgnoreCase(String name);
}
