package br.com.diogin.printOps.repository;

import br.com.diogin.printOps.entity.SectorEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SectorRepository extends JpaRepository<SectorEntity, Long> {

    boolean existsByNameIgnoreCaseAndFactoryId(String name, Long factoryId);
    List<SectorEntity> findByNameContainingIgnoreCase(String name);
    Page<SectorEntity> findAllByActiveTrueOrderByNameAsc(Pageable pageable);
    Page<SectorEntity> findAllByActiveFalseOrderByNameAsc(Pageable pageable);
    Page<SectorEntity> findAllByOrderByNameAscFactoryNameAsc(Pageable pageable);
    Page<SectorEntity> findByFactoryNameContainingIgnoreCase(String factory, Pageable pageable);

}
