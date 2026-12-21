package br.com.diogin.printOps.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record CountingResponseDto(
        Long id,
        PrinterResponseDto printer,
        LocalDate referenceDate,
        Long totalCounter, 
        Long monoCounter, 
        Long colorCounter,
        LocalDateTime collectedAt
) {
}
