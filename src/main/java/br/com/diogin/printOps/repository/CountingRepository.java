package br.com.diogin.printOps.repository;

import br.com.diogin.printOps.entity.CountingEntity;
import br.com.diogin.printOps.entity.PrinterEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

public interface CountingRepository extends JpaRepository<CountingEntity, Long> {

    Optional<CountingEntity> findByPrinterAndReferenceDate(PrinterEntity printer, LocalDate today);
}
