package br.com.diogin.printOps.dto;

import java.math.BigDecimal;
import java.time.YearMonth;

public record EvolutionReportResponseDto(
        Long totalCounter,
        YearMonth referenceYearMonth,
        BigDecimal dailyAverage
) {
}
