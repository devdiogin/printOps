package br.com.diogin.printOps.service;

import br.com.diogin.printOps.dto.MonthlyReportResponseDto;
import br.com.diogin.printOps.entity.CountingEntity;
import br.com.diogin.printOps.exception.CountingNotFoundException;
import br.com.diogin.printOps.repository.CountingRepository;
import br.com.diogin.printOps.repository.FactoryRepository;
import br.com.diogin.printOps.repository.PrinterRepository;
import br.com.diogin.printOps.repository.SectorRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.NonNull;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReportService {

    private final FactoryRepository factoryRepository;
    private final SectorRepository sectorRepository;
    private final PrinterRepository printerRepository;
    private final CountingRepository countingRepository;

    private static final String FACTORY_NOT_FOUND = "Fábrica não encontrada";
    private static final String PRINTER_NOT_FOUND = "Impressora não encontrada";
    private static final String COUNTING_NOT_FOUND = "Contagem não encontrada";

    public List<MonthlyReportResponseDto> findByMonth(YearMonth of, YearMonth until) {
        LocalDate dateOf = of.minusMonths(1).atDay(1);
        LocalDate dateUntil = until.atEndOfMonth();

        List<CountingEntity> countingList = countingRepository.findByReferenceDateBetween(dateOf, dateUntil);

        if (countingList.isEmpty()) {
            throw new CountingNotFoundException(COUNTING_NOT_FOUND);
        }

        List<MonthlyReportResponseDto> listDto = new ArrayList<>();

        Map<Long, List<CountingEntity>> mapCounting = countingList.stream()
                .collect(Collectors.groupingBy(c -> c.getPrinter().getId()));

        for (List<CountingEntity> counting : mapCounting.values()) {

            MonthlyReportResponseDto dto = toDto(of, until, counting);

            listDto.add(dto);
        }
        return listDto;
    }

    private static @NonNull MonthlyReportResponseDto toDto(YearMonth of, YearMonth until, List<CountingEntity> counting) {

        LocalDate dateOfEnd = of.atEndOfMonth();
        LocalDate dateUntilEnd = until.atEndOfMonth();

        String factoryName = counting.getFirst().getPrinter().getSector().getFactory().getName();
        String sectorName = counting.getFirst().getPrinter().getSector().getName();
        String printerName = counting.getFirst().getPrinter().getName();

        Optional<CountingEntity> previousReading = counting.stream()
                .filter(c -> !c.getReferenceDate().isAfter(dateOfEnd))
                .max(Comparator.comparing(CountingEntity::getReferenceDate));

        Optional<CountingEntity> currentReading = counting.stream()
                .filter(c -> !c.getReferenceDate().isAfter(dateUntilEnd))
                .max(Comparator.comparing(CountingEntity::getReferenceDate));

        Long consumption = currentReading.get().getTotalCounter() - previousReading.get().getTotalCounter();

        return new MonthlyReportResponseDto
                (factoryName, sectorName, printerName, previousReading.get().getTotalCounter(), currentReading.get().getTotalCounter(), consumption);
    }
}
