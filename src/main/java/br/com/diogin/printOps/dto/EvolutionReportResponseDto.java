package br.com.diogin.printOps.dto;

public record EvolutionReportResponseDto(
        Long totalCounter,
        Long dailyAverage,
        Long monthAverage
) {
}
