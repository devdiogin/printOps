package br.com.diogin.printOps.dto;

import java.util.List;

public record SectorResponseDto(
        Long id,
        String name,
        String factoryName,
        List<PrinterSummaryDto> printers,
        Boolean active
) {
}
