package br.com.diogin.printOps.dto;

import br.com.diogin.printOps.entity.OccurrenceStatus;
import br.com.diogin.printOps.entity.OccurrenceType;

public record OccurrenceSummaryDto(
        Long id,
        OccurrenceType occurrenceType,
        OccurrenceStatus occurrenceStatus,
        String observation
) {
}
