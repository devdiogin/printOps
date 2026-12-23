package br.com.diogin.printOps.dto;

public record MonthlyReportResponseDto(
        String printerName,
        String factoryName,
        String sectorName,
        Long previousReading,
        Long currentReading,
        Long consumption,
        Long average
) {
}
