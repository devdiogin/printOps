package br.com.diogin.printOps.repository;

import br.com.diogin.printOps.entity.Manufacturer;
import br.com.diogin.printOps.entity.PrinterEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PrinterRepository extends JpaRepository<PrinterEntity, Long> {

    boolean existsByNameIgnoreCase(String name);
    boolean existsByIp(String ip);
    boolean existsByMac(String mac);
    boolean existsBySerialNumber(String mac);

    List<PrinterEntity> findByNameContainingIgnoreCase(String name);
    List<PrinterEntity> findByIpContainingIgnoreCase(String ip);
    Page<PrinterEntity> findByManufacturer(Manufacturer manufacturer, Pageable pageable);
    List<PrinterEntity> findBySectorContainingIgnoreCase(String sector);

    List<PrinterEntity> findAllByActiveTrue();

    Page<PrinterEntity> findAllByOrderByNameAsc(Pageable pageable);
    Page<PrinterEntity> findAllByActiveTrue(Pageable pageable);
    Page<PrinterEntity> findAllByActiveFalse(Pageable pageable);
    Page<PrinterEntity> findBySectorFactoryNameContainingIgnoreCase(String factoryName, Pageable pageable);
}
