package br.com.diogin.printOps.dto;

import br.com.diogin.printOps.entity.Manufacturer;

import java.util.List;

public record PrinterResponseDto(
        Long id,
        String name,
        String ip,
        String mac,
        String serialNumber,
        Manufacturer manufacturer,
        String sectorName,
        String factoryName,
        List<CountingSummaryDto> countings,
        List<OccurrenceSummaryDto> occurrences,
        Boolean active
) {
}
