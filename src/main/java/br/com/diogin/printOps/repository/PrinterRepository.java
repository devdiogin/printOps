package br.com.diogin.printOps.repository;

import br.com.diogin.printOps.entity.PrinterEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PrinterRepository extends JpaRepository<PrinterEntity, Long> {

    boolean existsByNameIgnoreCase(String name);
    boolean existsByIp(String ip);
    boolean existsByMac(String mac);
    boolean existsBySerialNumber(String mac);
}
