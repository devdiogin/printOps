package br.com.diogin.printOps.service;

import br.com.diogin.printOps.component.SnmpComponent;
import br.com.diogin.printOps.entity.CountingEntity;
import br.com.diogin.printOps.entity.PrinterEntity;
import br.com.diogin.printOps.mapper.CountingMapper;
import br.com.diogin.printOps.repository.CountingRepository;
import br.com.diogin.printOps.repository.PrinterRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;

@Slf4j
@Service
@RequiredArgsConstructor
public class CountingService {

    private final CountingRepository countingRepository;
    private final PrinterRepository printerRepository;
    private final CountingMapper countingMapper;
    private final SnmpComponent snmpComponent;

    private static final String PRINTER_NOT_FOUND = "Impressora não encontrada";

    @Transactional
    public void create() {
        LocalDate today = LocalDate.now(Clock.systemDefaultZone());

        for (PrinterEntity printer : printerRepository.findAllByActiveTrue()) {
            try {
                long total = snmpComponent.readTotalPages(printer.getIp(), printer.getSnmpCommunity());

                CountingEntity counting = countingRepository
                        .findByPrinterAndReferenceDate(printer, today)
                        .orElseGet(() -> CountingEntity.builder()
                                .printer(printer)
                                .referenceDate(today)
                                .build());

                counting.setTotalCounter(total);
                countingRepository.save(counting);

            } catch (IllegalStateException e) {
                log.warn("Falha na coleta: {}", e.getMessage());
            }
        }
    }
}
