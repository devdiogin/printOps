package br.com.diogin.printOps.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record CountingRequestDto(
        @NotNull(message = "Informe o Ip da impressora")
        Long printerId,
        LocalDate referenceDate,
        Long totalCounter,
        Long monoCounter,
        Long colorCounter,
        LocalDateTime collectedAt
) {
}
