package br.com.diogin.printOps.repository;

import br.com.diogin.printOps.entity.CountingEntity;
import br.com.diogin.printOps.entity.PrinterEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface CountingRepository extends JpaRepository<CountingEntity, Long> {

    Optional<CountingEntity> findByPrinterAndReferenceDate(PrinterEntity printer, LocalDate today);
    Optional<CountingEntity> findByPrinterNameIgnoreCaseAndAndReferenceDate(String printer, LocalDate referenceDate);
    Page<CountingEntity> findByReferenceDate(LocalDate referenceDate, Pageable pageable);

    @EntityGraph(attributePaths = {"printer", "printer.sector", "printer.sector.factory"})
    List<CountingEntity> findByReferenceDateBetween(LocalDate of, LocalDate until);
    Page<CountingEntity> findByPrinterNameContainingIgnoreCase(String printerName, Pageable pageable);
}
