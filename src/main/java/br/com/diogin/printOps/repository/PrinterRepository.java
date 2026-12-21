package br.com.diogin.printOps.repository;

import br.com.diogin.printOps.entity.PrinterEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PrinterRepository extends JpaRepository<PrinterEntity, Long> {

    boolean existsByNameIgnoreCase(String name);
    boolean existsByIp(String ip);
    boolean existsByMac(String mac);
    boolean existsBySerialNumber(String mac);

    List<PrinterEntity> findByNameContainingIgnoreCase(String name);
    List<PrinterEntity> findByIpContainingIgnoreCase(String ip);
    Page<PrinterEntity> findByManufacturerContainingIgnoreCase(String manufacturer, Pageable pageable);
    Optional<PrinterEntity> findByIp(String ip);

    List<PrinterEntity> findAllByActiveTrue();
}
