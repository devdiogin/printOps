package br.com.diogin.printOps.repository;

import br.com.diogin.printOps.entity.OccurrenceEntity;
import br.com.diogin.printOps.entity.OccurrenceStatus;
import br.com.diogin.printOps.entity.OccurrenceType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface OccurrenceRepository extends JpaRepository<OccurrenceEntity, Long> {

    Page<OccurrenceEntity> findByPrinter(String printer, Pageable pageable);
    Page<OccurrenceEntity> findByOccurrenceType(OccurrenceType occurrenceType, Pageable pageable);
    Page<OccurrenceEntity> findByOccurrenceStatus(OccurrenceStatus occurrenceStatus, Pageable pageable);
    List<OccurrenceEntity> findByCreatedAt(LocalDate createdAt);
}
