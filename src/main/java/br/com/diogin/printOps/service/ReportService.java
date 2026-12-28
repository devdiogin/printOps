package br.com.diogin.printOps.service;

import br.com.diogin.printOps.dto.MonthlyReportResponseDto;
import br.com.diogin.printOps.entity.CountingEntity;
import br.com.diogin.printOps.exception.CountingNotFoundException;
import br.com.diogin.printOps.exception.InvalidPeriodException;
import br.com.diogin.printOps.repository.CountingRepository;
import br.com.diogin.printOps.repository.FactoryRepository;
import br.com.diogin.printOps.repository.PrinterRepository;
import br.com.diogin.printOps.repository.SectorRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.NonNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final CountingRepository countingRepository;

    @Transactional(readOnly = true)
    public List<MonthlyReportResponseDto> findByMonth(YearMonth of, YearMonth until) {
        LocalDate dateOf = of.minusMonths(1).atDay(1);
        LocalDate dateUntil = until.atEndOfMonth();

        if (dateOf.isAfter(dateUntil)) {
            throw new InvalidPeriodException("O mês final não pode ser anterior ao inicial");
        }

        List<CountingEntity> countingList = countingRepository.findByReferenceDateBetween(dateOf, dateUntil);

        if (countingList.isEmpty()) {
            return List.of();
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

        Long previousReading = counting.stream()
                .filter(c -> !c.getReferenceDate().isAfter(dateOfEnd))
                .max(Comparator.comparing(CountingEntity::getReferenceDate))
                .map(CountingEntity::getTotalCounter)
                .orElse(null);

        Long currentReading = counting.stream()
                .filter(c -> !c.getReferenceDate().isAfter(dateUntilEnd))
                .max(Comparator.comparing(CountingEntity::getReferenceDate))
                .map(CountingEntity::getTotalCounter)
                .orElse(null);

        Long consumption = (currentReading != null && previousReading != null) ? currentReading - previousReading : null;

        return new MonthlyReportResponseDto (factoryName, sectorName, printerName, previousReading, currentReading, consumption);
    }
}
