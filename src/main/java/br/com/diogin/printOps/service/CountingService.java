package br.com.diogin.printOps.service;

import br.com.diogin.printOps.component.SnmpComponent;
import br.com.diogin.printOps.dto.CountingResponseDto;
import br.com.diogin.printOps.entity.CountingEntity;
import br.com.diogin.printOps.entity.PrinterEntity;
import br.com.diogin.printOps.exception.CountingNotFoundException;
import br.com.diogin.printOps.exception.PrinterNotFoundException;
import br.com.diogin.printOps.mapper.CountingMapper;
import br.com.diogin.printOps.repository.CountingRepository;
import br.com.diogin.printOps.repository.PrinterRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class CountingService {

    private final CountingRepository countingRepository;
    private final PrinterRepository printerRepository;
    private final CountingMapper countingMapper;
    private final SnmpComponent snmpComponent;

    private static final String PRINTER_NOT_FOUND = "Impressora não encontrada";
    private static final String COUNTING_NOT_FOUND = "Contagem não encontrada";

    @Transactional
    public void create() {
        LocalDate today = LocalDate.now(Clock.systemDefaultZone());

        for (PrinterEntity printer : printerRepository.findAllByActiveTrue()) {

            if (printer == null) {
                throw new PrinterNotFoundException(PRINTER_NOT_FOUND);
            }

            try {
                long total = snmpComponent.readTotalPages(printer.getIp(), printer.getSnmpCommunity());

                CountingEntity counting = countingRepository.findByPrinterAndReferenceDate(printer, today)
                        .orElseGet(() -> CountingEntity.builder()
                                .printer(printer)
                                .referenceDate(today)
                                .build());

                counting.setTotalCounter(total);
                countingRepository.save(counting);

            } catch (Exception e) {
                log.warn("Falha na coleta da impressora {}: {}", printer.getIp(), e.getMessage(), e);
            }
        }
    }

    @Transactional(readOnly = true)
    public Page<CountingResponseDto> findAll(Pageable pageable) {
        return countingRepository.findAll(pageable)
                .map(countingMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<CountingResponseDto> findByPrinterNameIgnoreCase(String printerName, Pageable pageable) {
        return countingRepository.findByPrinterNameContainingIgnoreCase(printerName, pageable)
                .map(countingMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<CountingResponseDto> findByReferenceDate(LocalDate referenceDate, Pageable pageable) {
        return countingRepository.findByReferenceDate(referenceDate, pageable)
                .map(countingMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public CountingResponseDto findByPrinterNameIgnoreCaseAndAndReferenceDate(String printer, LocalDate referenceDate) {
        CountingEntity counting = countingRepository.findByPrinterNameIgnoreCaseAndAndReferenceDate(printer, referenceDate)
                .orElseThrow(() -> new CountingNotFoundException(COUNTING_NOT_FOUND));

        return countingMapper.toResponse(counting);
    }
}
