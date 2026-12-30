package br.com.diogin.printOps.dto;

public record MonthlyReportResponseDto(
        String factoryName,
        String sectorName,
        String printerName,
        Long previousReading,
        Long currentReading,
        Long consumption
) {
}
