package br.com.diogin.printOps.dto;

import br.com.diogin.printOps.entity.OccurrenceStatus;
import br.com.diogin.printOps.entity.OccurrenceType;

public record OccurrenceResponseDto(
        Long id,
        String printerName,
        OccurrenceType occurrenceType,
        OccurrenceStatus occurrenceStatus,
        String observation
) {
}
