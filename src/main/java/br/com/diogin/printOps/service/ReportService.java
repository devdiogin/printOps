package br.com.diogin.printOps.service;

import br.com.diogin.printOps.dto.EvolutionReportResponseDto;
import br.com.diogin.printOps.dto.MonthlyReportResponseDto;
import br.com.diogin.printOps.entity.CountingEntity;
import br.com.diogin.printOps.exception.InvalidPeriodException;
import br.com.diogin.printOps.repository.CountingRepository;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.NonNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.MonthDay;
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
            listDto.add(toMonthlyDto(of, until, counting));
        }
        return listDto;
    }

    private static @NonNull MonthlyReportResponseDto toMonthlyDto(YearMonth of, YearMonth until, List<CountingEntity> counting) {

        LocalDate dateOfEnd = of.atEndOfMonth();
        LocalDate dateUntilEnd = until.atEndOfMonth();

        String factoryName = counting.getFirst().getPrinter().getSector().getFactory().getName();
        String sectorName = counting.getFirst().getPrinter().getSector().getName();
        String printerName = counting.getFirst().getPrinter().getName();

        Long previousReading = counting.stream()
                .filter(c -> !c.getReferenceDate().isAfter(dateOfEnd)) // Mantém as leituras com data até dateOfEnd
                .max(Comparator.comparing(CountingEntity::getReferenceDate)) // Compraro pela data e pego mais recente
                .map(CountingEntity::getTotalCounter) // Pego apenas a contagem total
                .orElse(null);

        Long currentReading = counting.stream()
                .filter(c -> !c.getReferenceDate().isAfter(dateUntilEnd))
                .max(Comparator.comparing(CountingEntity::getReferenceDate))
                .map(CountingEntity::getTotalCounter)
                .orElse(null);

        Long consumption = (currentReading != null && previousReading != null) ? currentReading - previousReading : null;

        return new MonthlyReportResponseDto(factoryName, sectorName, printerName, previousReading, currentReading, consumption);
    }

    @Transactional(readOnly = true)
    public List<EvolutionReportResponseDto> findByEvolution(YearMonth until, Integer month) {

        LocalDate dateUntil = until.atEndOfMonth();
        LocalDate dateOf = until.minusMonths(month - 1).atDay(1);

        List<CountingEntity> countingList = countingRepository.findByReferenceDateBetween(dateOf, dateUntil);

        if (countingList.isEmpty()) {
            return List.of();
        }

        List<EvolutionReportResponseDto> dtoList = new ArrayList<>();

        Map<YearMonth, List<CountingEntity>> mapCounting = countingList.stream()
                .collect(Collectors.groupingBy(
                        c -> YearMonth.from(c.getReferenceDate()),
                        TreeMap::new,
                        Collectors.toList()));

        for (List<CountingEntity> countings : mapCounting.values()) {
            dtoList.add(toEvolutionDto(countings));
        }

        return dtoList;
    }

    private static @NonNull EvolutionReportResponseDto toEvolutionDto(List<CountingEntity> countings) {

        LocalDate lastDate = countings.stream()
                .map(CountingEntity::getReferenceDate)
                .max(LocalDate::compareTo)
                .orElseThrow();

        Long totalCounter = countings.stream()
                .filter(c -> c.getReferenceDate().equals(lastDate))
                .mapToLong(CountingEntity::getTotalCounter)
                .sum();

        YearMonth referenceYearMonth = YearMonth.from(lastDate);

        Integer day = lastDate.getDayOfMonth();
        BigDecimal dailyAverage = BigDecimal.valueOf(totalCounter / day);

        return new EvolutionReportResponseDto(totalCounter, referenceYearMonth, dailyAverage);
    }
}
